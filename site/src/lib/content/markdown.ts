/**
 * AST-based Markdown rendering for canonical repository documents.
 *
 * Pipeline: remark-parse -> remark-gfm -> (raw HTML neutralization, heading
 * ids, link/image rewriting on mdast) -> remark-rehype -> rehype-sanitize ->
 * trusted presentation transforms -> rehype-stringify.
 *
 * Links are rewritten only on `link`, `image` and `definition` nodes, so code
 * fences and inline code are never touched. Untrusted HTML is sanitized
 * before any trusted attributes are added.
 */
import GithubSlugger from 'github-slugger';
import type { Element, ElementContent, Root as HastRoot } from 'hast';
import { toString as hastToString } from 'hast-util-to-string';
import type { Blockquote, Heading, Html, Image, Link, Definition, Paragraph, Root as MdastRoot, RootContent } from 'mdast';
import { toString as mdastToString } from 'mdast-util-to-string';
import rehypeSanitize, { defaultSchema, type Options as SanitizeSchema } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';
import { SKIP, visit } from 'unist-util-visit';

export type LinkKind = 'route' | 'file' | 'github' | 'external' | 'mailto' | 'fragment';

export interface ResolvedLink {
  url: string;
  kind: LinkKind;
  /** Pixel size for images when known (prevents layout shift). */
  width?: number;
  height?: number;
}

/** Resolves a raw Markdown href. Must throw a ContentError for invalid links. */
export type HrefResolver = (href: string, as: 'link' | 'image') => ResolvedLink;

export interface HeadingInfo {
  depth: number;
  id: string;
  text: string;
  /** First Cisco IOS prompt shown in this section's console blocks (e.g. `R1(config)#`), if any. */
  prompt?: string;
}

/**
 * A Cisco IOS prompt at the start of a console line: hostname, optional mode
 * in parentheses, then `>` (user EXEC) or `#` (privileged and config modes).
 * Hostnames start with a capital letter (Router, Switch, R1, S1, HQ-RTR), which
 * keeps prose-like lines and comments from matching.
 */
export const IOS_PROMPT = /^([A-Z][\w.-]*(?:\([\w-]+\))?[>#])(?=\s|$|[a-z])/;

export interface RenderResult {
  html: string;
  headings: HeadingInfo[];
  /** Text of the first H1, if any. */
  title: string | null;
  /** Plain text of the first paragraph after the H1 (for descriptions). */
  lead: string | null;
}

export interface RenderOptions {
  resolve: HrefResolver;
  /** Remove the first H1 from the body (the page renders its own H1). */
  dropFirstH1?: boolean;
  projectTables?: boolean;
}

const BR = /^<br\s*\/?>$/i;

function parse(markdown: string): MdastRoot {
  const processor = unified().use(remarkParse).use(remarkGfm);
  return processor.runSync(processor.parse(markdown.replace(/\r\n?/g, '\n'))) as MdastRoot;
}

/**
 * Assign GitHub-compatible heading ids (github-slugger over the heading's
 * text content, duplicates suffixed -1, -2...). Shared by the link-index pass
 * and the render pass so fragment validation and output always agree.
 */
function assignHeadingIds(tree: MdastRoot): HeadingInfo[] {
  const slugger = new GithubSlugger();
  const headings: HeadingInfo[] = [];
  visit(tree, 'heading', (node: Heading) => {
    const text = mdastToString(node).trim();
    const id = slugger.slug(text);
    node.data = { ...(node.data ?? {}), hProperties: { ...((node.data?.hProperties as object) ?? {}), id } };
    headings.push({ depth: node.depth, id, text });
  });
  return headings;
}

/** Heading ids of a document, without rendering it (pass 1 of the build). */
export function collectHeadings(markdown: string): HeadingInfo[] {
  return assignHeadingIds(parse(markdown));
}

/**
 * Plain text of the first H1 and the document's lead (used for titles and
 * descriptions). Preference order:
 *   1. the first top-level paragraph before the first h2;
 *   2. the first sentence of an introductory GitHub alert callout
 *      (`> [!IMPORTANT]`), without a leading bold label such as "Disclaimer:";
 *   3. the first top-level paragraph anywhere in the document.
 * Plain blockquotes (e.g. a lab's "Category: ... | Difficulty: ..." line) are
 * never used.
 */
export function extractTitleAndLead(markdown: string): { title: string | null; lead: string | null } {
  const tree = parse(markdown);
  let title: string | null = null;
  let beforeH2: string | null = null;
  let alert: string | null = null;
  let anyParagraph: string | null = null;
  let seenH2 = false;
  const clean = (t: string) => t.replace(/\s+/g, ' ').trim();
  for (const node of tree.children) {
    if (node.type === 'heading') {
      if (node.depth === 1) title ??= mdastToString(node).trim();
      else seenH2 = true;
      continue;
    }
    if (node.type === 'paragraph') {
      const text = clean(mdastToString(node));
      if (!text) continue;
      anyParagraph ??= text;
      if (!seenH2 && !beforeH2) beforeH2 = text;
      continue;
    }
    if (node.type === 'blockquote' && !seenH2 && !alert) {
      const para = node.children.find((c): c is Paragraph => c.type === 'paragraph');
      const lead0 = para?.children[0];
      if (!para || lead0?.type !== 'text' || !/^\s*\[![A-Za-z]+\]/.test(lead0.value)) continue;
      const kids = [...para.children];
      const rest = lead0.value.replace(/^\s*\[![A-Za-z]+\]\s*/, '');
      if (rest) kids[0] = { ...lead0, value: rest };
      else kids.shift();
      const first = kids[0];
      if (first?.type === 'strong' && /:\s*$/.test(mdastToString(first))) kids.shift();
      const text = clean(kids.map((k) => mdastToString(k)).join(''));
      alert = /^(.+?[.!?])(\s|$)/.exec(text)?.[1] ?? (text || null);
    }
  }
  return { title, lead: beforeH2 ?? alert ?? anyParagraph };
}

/** Replace raw HTML: `<br>` becomes a hard break, anything else literal text. */
function neutralizeHtml(tree: MdastRoot) {
  visit(tree, 'html', (node: Html, index, parent) => {
    if (!parent || index === undefined) return;
    const value = node.value.trim();
    let replacement: RootContent;
    if (BR.test(value)) replacement = { type: 'break' };
    else if (parent.type === 'root' || parent.type === 'blockquote' || parent.type === 'listItem') {
      replacement = { type: 'paragraph', children: [{ type: 'text', value: node.value }] } as Paragraph;
    } else replacement = { type: 'text', value: node.value };
    (parent.children as RootContent[])[index] = replacement;
    return [SKIP, index + 1];
  });
}

const ALERT = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/i;

/** GitHub alert syntax (`> [!IMPORTANT]`) -> blockquote tagged for a styled callout. */
function markAlerts(tree: MdastRoot) {
  visit(tree, 'blockquote', (node: Blockquote) => {
    const first = node.children[0];
    if (first?.type !== 'paragraph') return;
    const lead = first.children[0];
    if (lead?.type !== 'text') return;
    const m = ALERT.exec(lead.value);
    if (!m) return;
    lead.value = lead.value.slice(m[0].length);
    if (!lead.value) first.children.shift();
    if (first.children[0]?.type === 'break') first.children.shift();
    if (first.children.length === 0) node.children.shift();
    node.data = { ...(node.data ?? {}), hProperties: { dataCallout: m[1].toLowerCase() } };
  });
}

function rewriteLinks(tree: MdastRoot, resolve: HrefResolver) {
  visit(tree, (node) => {
    if (node.type === 'link' || node.type === 'definition') {
      const n = node as Link | Definition;
      const r = resolve(n.url, 'link');
      n.url = r.url;
      if (node.type === 'link') {
        const props: Record<string, string | boolean> = { dataLinkKind: r.kind };
        if (r.kind === 'external') props.rel = 'noopener noreferrer external';
        if (r.kind === 'file' && /\.pkt$/i.test(r.url)) props.download = true;
        n.data = { ...(n.data ?? {}), hProperties: props };
      }
    } else if (node.type === 'image') {
      const n = node as Image;
      const r = resolve(n.url, 'image');
      n.url = r.url;
      const props: Record<string, string | number> = { loading: 'lazy', decoding: 'async' };
      if (r.width && r.height) {
        props.width = r.width;
        props.height = r.height;
      }
      n.data = { ...(n.data ?? {}), hProperties: props };
    }
  });
}

/** Sanitizer schema: GitHub-like defaults plus the attributes our own plugins add. */
const sanitizeSchema: SanitizeSchema = {
  ...defaultSchema,
  // Heading ids are generated by us from text via github-slugger; keep them
  // unprefixed so canonical GitHub anchors (#learning-objectives) keep working.
  clobber: [],
  attributes: {
    ...defaultSchema.attributes,
    a: [...(defaultSchema.attributes?.a ?? []), 'rel', 'download', 'dataLinkKind'],
    img: [...(defaultSchema.attributes?.img ?? []), 'loading', 'decoding', 'width', 'height'],
    h1: ['id'],
    h2: ['id'],
    h3: ['id'],
    h4: ['id'],
    h5: ['id'],
    h6: ['id'],
    code: [['className', /^language-[\w-]+$/]],
    blockquote: [['dataCallout', 'note', 'tip', 'important', 'warning', 'caution']],
  },
  protocols: { ...defaultSchema.protocols, href: ['http', 'https', 'mailto'], src: ['http', 'https'] },
};

function el(tagName: string, properties: Element['properties'], children: ElementContent[] = []): Element {
  return { type: 'element', tagName, properties, children };
}

/** Remote badge pixels cannot load under the site's self-only image policy. */
function isStatusBadge(node: Element): boolean {
  if (node.tagName !== 'img' || !node.properties.alt) return false;
  try {
    const url = new URL(String(node.properties.src));
    return url.hostname === 'img.shields.io' && url.pathname.startsWith('/badge/');
  } catch { return false; }
}

/**
 * Wrap IOS prompts at the start of each line of a console block in
 * `<span class="ios-prompt">`. Returns the first prompt found, or null.
 * Only plain-text code is touched (fenced code has no child elements).
 */
function markPrompts(code: Element): string | null {
  if (code.children.length !== 1 || code.children[0].type !== 'text') return null;
  const lines = code.children[0].value.split('\n');
  let first: string | null = null;
  const out: ElementContent[] = [];
  lines.forEach((line, i) => {
    const m = IOS_PROMPT.exec(line);
    if (m) {
      first ??= m[1];
      out.push(el('span', { className: ['ios-prompt'] }, [{ type: 'text', value: m[1] }]));
      out.push({ type: 'text', value: line.slice(m[1].length) + (i < lines.length - 1 ? '\n' : '') });
    } else if (/^\s*!/.test(line)) {
      out.push(el('span', { className: ['ios-comment'] }, [{ type: 'text', value: line }]));
      if (i < lines.length - 1) out.push({ type: 'text', value: '\n' });
    } else {
      out.push({ type: 'text', value: line + (i < lines.length - 1 ? '\n' : '') });
    }
  });
  if (first) code.children = out;
  return first;
}

/** Keep the real column headings available to assistive technology when
 * compact project tables reflow into individual rows on narrow screens. */
function labelProjectRows(table: Element, head: Element, firstRow: Element): void {
  const headers = firstRow.children.filter((cell): cell is Element => cell.type === 'element' && cell.tagName === 'th');
  const body = table.children.find((child): child is Element => child.type === 'element' && child.tagName === 'tbody');
  if (!body || headers.length < 3 || headers.length > 5) return;
  const rows = body.children.filter((item): item is Element => item.type === 'element' && item.tagName === 'tr');
  const cells = rows.map((row) => row.children.filter((item): item is Element => item.type === 'element' && item.tagName === 'td'));
  if (cells.some((row) => row.length !== headers.length)) return;
  table.properties.dataProjectRows = '';
  table.properties.role = 'table';
  head.properties.role = body.properties.role = 'rowgroup';
  firstRow.properties.role = 'row';
  for (const th of headers) {
    th.properties.scope = 'col';
    th.properties.role = 'columnheader';
  }
  rows.forEach((row, index) => {
    row.properties.role = 'row';
    cells[index].forEach((cell, col) => {
      cell.properties.role = col ? 'cell' : 'rowheader';
      if (col === 0) return;
      cell.children = [
        el('span', { className: ['project-field'], ariaHidden: 'true', dataPagefindIgnore: '' },
          [{ type: 'text', value: hastToString(headers[col]).trim() }]),
        el('span', { className: ['project-value'] }, cell.children),
      ];
    });
  });
}

/** Trusted, post-sanitize presentation: anchors, scrollable tables, code blocks, figures. */
function enhance(tree: HastRoot, projectTables = false): Map<string, string> {
  let lastHeading = 'Content';
  let lastTocId: string | null = null;
  const prompts = new Map<string, string>();
  let tableCount = 0;
  visit(tree, 'element', (node: Element, index, parent) => {
    if (isStatusBadge(node)) {
      node.tagName = 'span';
      node.children = [{ type: 'text', value: String(node.properties.alt) }];
      node.properties = { className: ['content-badge'] };
      return SKIP;
    }
    if (/^h[2-4]$/.test(node.tagName) && typeof node.properties?.id === 'string') {
      lastHeading = hastToString(node).trim();
      if (node.tagName !== 'h4') lastTocId = node.properties.id;
      node.children.push(
        el('a', { className: ['heading-anchor'], href: `#${node.properties.id}`, ariaLabel: `Link to section: ${lastHeading}`, dataPagefindIgnore: '' }, [
          { type: 'text', value: '#' },
        ]),
      );
      return SKIP;
    }
    if (node.tagName === 'blockquote' && typeof node.properties?.dataCallout === 'string') {
      const type = node.properties.dataCallout;
      const label = type.charAt(0).toUpperCase() + type.slice(1);
      node.tagName = 'div';
      node.properties = { className: ['callout', `callout-${type}`], role: 'note' };
      node.children.unshift(el('p', { className: ['callout-title'] }, [{ type: 'text', value: label }]));
      return undefined;
    }
    // GFM task-list checkboxes have no accessible name; label them with the item text.
    if (node.tagName === 'li' && Array.isArray(node.properties?.className) && node.properties.className.includes('task-list-item')) {
      const box = node.children.find((c): c is Element => c.type === 'element' && c.tagName === 'input');
      const textOf = (n: Element): string =>
        n.children.map((c) => (c.type === 'text' ? c.value : c.type === 'element' && !['ul', 'ol', 'input'].includes(c.tagName) ? textOf(c) : '')).join('');
      const label = textOf(node).replace(/\s+/g, ' ').trim().slice(0, 160);
      if (box && label) box.properties = { ...box.properties, ariaLabel: label };
      return undefined;
    }
    if (!parent || index === undefined) return;
    if (node.tagName === 'table') {
      tableCount += 1;
      const header = node.children.find((c): c is Element => c.type === 'element' && c.tagName === 'thead');
      const row = header?.children.find((c): c is Element => c.type === 'element' && c.tagName === 'tr');
      const columns = row?.children.filter((c) => c.type === 'element' && c.tagName === 'th').length ?? 0;
      if (projectTables && header && row) labelProjectRows(node, header, row);
      const guideMatrix = columns === 5 && /lab.*(?:location|path)/i.test(hastToString(row!));
      const wrapper = el(
        'div',
        { className: ['table-scroll'], role: 'region', tabIndex: 0, ariaLabel: `Table ${tableCount}: ${lastHeading}`, dataColumns: columns, ...(columns >= 6 ? { dataWide: '' } : {}), ...(guideMatrix ? { dataGuideMatrix: '' } : {}) },
        [node],
      );
      parent.children[index] = el('div', { className: ['table-block'] }, [
        el('p', { className: ['table-hint'], id: `table-hint-${tableCount}`, hidden: true }, [{ type: 'text', value: 'More columns off-screen · swipe, scroll, or focus the table and use the arrow keys.' }]),
        wrapper,
      ]);
      return SKIP;
    }
    if (node.tagName === 'pre') {
      node.properties = { ...node.properties, tabIndex: 0 };
      const code = node.children.find((c): c is Element => c.type === 'element' && c.tagName === 'code');
      const prompt = code ? markPrompts(code) : null;
      if (prompt) {
        node.properties.dataPrompts = '';
        if (lastTocId && !prompts.has(lastTocId)) prompts.set(lastTocId, prompt);
      }
      const wrapper = el('div', { className: ['code-block'] }, [
        el('button', { type: 'button', className: ['copy-code'], hidden: true, dataPagefindIgnore: '' }, [{ type: 'text', value: 'Copy' }]),
        node,
      ]);
      parent.children[index] = wrapper;
      return SKIP;
    }
    // A paragraph that only contains one image becomes a captioned figure.
    if (node.tagName === 'p') {
      const meaningful = node.children.filter((c) => !(c.type === 'text' && !c.value.trim()));
      if (meaningful.length && meaningful.every((c) => c.type === 'element' && isStatusBadge(c))) {
        node.properties.className = ['metadata-badges'];
        return undefined;
      }
      const only = meaningful[0];
      if (meaningful.length === 1 && only.type === 'element' && only.tagName === 'img') {
        const src = String(only.properties?.src ?? '');
        const alt = String(only.properties?.alt ?? '');
        const figure = el('figure', { className: ['md-figure'] }, [
          el('a', { href: src, className: ['figure-link'], title: 'Open full-size image' }, [only]),
          ...(alt ? [el('figcaption', {}, [{ type: 'text', value: alt }])] : []),
        ]);
        parent.children[index] = figure;
        return SKIP;
      }
    }
    return undefined;
  });
  return prompts;
}

/** Ticket authors mark a single hint paragraph and a repair block with bold labels.
 * Keep headings outside the disclosures so deep links and the table of contents work. */
function foldTicketHelp(tree: HastRoot): void {
  const nodes = tree.children;
  for (let index = 0; index < nodes.length; index++) {
    const paragraph = nodes[index];
    if (paragraph.type !== 'element' || paragraph.tagName !== 'p') continue;
    const label = paragraph.children[0];
    if (label?.type !== 'element' || label.tagName !== 'strong') continue;
    const marker = hastToString(label);
    if (marker !== 'First hint.' && marker !== 'Repair sequence') continue;

    const hint = marker === 'First hint.';
    const next = nodes.findIndex((node, i) => i > index && node.type === 'element' && /^h[12]$/.test(node.tagName));
    if (!hint && next < 0) continue;
    const contents = hint
      ? [el('p', {}, paragraph.children.slice(1))]
      : nodes.slice(index + 1, next).filter((node): node is Element => node.type === 'element');
    const summary = el('summary', {}, [{ type: 'text', value: hint ? 'Show a diagnostic hint' : 'Show the repair sequence and commands' }]);
    nodes.splice(index, hint ? 1 : next - index, el('details', { className: ['ticket-help'] }, [summary, ...contents]));
  }
}

export function renderMarkdown(markdown: string, options: RenderOptions): RenderResult {
  const tree = parse(markdown);
  neutralizeHtml(tree);
  markAlerts(tree);
  let headings = assignHeadingIds(tree);
  const { title, lead } = extractTitleAndLead(markdown);

  if (options.dropFirstH1) {
    const i = tree.children.findIndex((n) => n.type === 'heading' && n.depth === 1);
    if (i !== -1) {
      const removed = tree.children.splice(i, 1)[0] as Heading;
      const removedId = (removed.data?.hProperties as { id?: string } | undefined)?.id;
      headings = headings.filter((h) => !(h.depth === 1 && h.id === removedId));
    }
  }

  rewriteLinks(tree, options.resolve);

  const hast = unified().use(remarkRehype).runSync(tree) as HastRoot;
  const sanitized = unified().use(rehypeSanitize, sanitizeSchema).runSync(hast) as HastRoot;
  const prompts = enhance(sanitized, options.projectTables);
  foldTicketHelp(sanitized);
  const html = unified().use(rehypeStringify).stringify(sanitized);
  headings = headings.map((h) => (prompts.has(h.id) ? { ...h, prompt: prompts.get(h.id) } : h));
  return { html, headings, title, lead };
}
