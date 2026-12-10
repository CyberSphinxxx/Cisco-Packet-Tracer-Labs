import type { QuizExhibit, TopologyLink, TopologyNode } from '../../lib/practice/types';

export function appBase(): string {
  const raw = document.documentElement.dataset.base ?? '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function appUrl(path: string): string {
  const b = appBase();
  const clean = path.startsWith('/') ? path.slice(1) : path;
  return `${b}${clean}`;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** Create an element rendering inline backtick code spans safely via DOM nodes (zero innerHTML). */
export function elRich<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string | undefined,
  text: string,
): HTMLElementTagNameMap[K] {
  const node = el(tag, className);
  const parts = text.split(/`([^`]+)`/g);
  parts.forEach((part, idx) => {
    if (!part) return;
    if (idx % 2 === 1) {
      node.append(el('code', 'prac-inline-code', part));
    } else {
      node.append(document.createTextNode(part));
    }
  });
  return node;
}

export function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

export type StatusKind = 'ok' | 'err' | 'warn' | 'neutral' | 'info';
export type StatusIconName = 'check' | 'x' | 'partial' | 'minus' | 'flag';

export function createStatusIcon(kind: StatusIconName): SVGSVGElement {
  const svg = svgEl('svg', {
    width: 14,
    height: 14,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  });
  if (kind === 'check') {
    svg.append(svgEl('path', { d: 'M3.2 8.4 6.5 11.7 12.8 4.6' }));
  } else if (kind === 'x') {
    svg.append(svgEl('path', { d: 'M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8' }));
  } else if (kind === 'partial') {
    svg.append(svgEl('circle', { cx: 8, cy: 8, r: 5.5 }), svgEl('path', { d: 'M8 5v3l2 1.5' }));
  } else if (kind === 'minus') {
    svg.append(svgEl('path', { d: 'M3.5 8h9' }));
  } else {
    svg.append(svgEl('path', { d: 'M3.5 14V2.5M3.5 3h8l-1.5 2.5L11.5 8h-8' }));
  }
  return svg;
}

export function createStatusBadge(
  kind: StatusKind,
  icon: StatusIconName,
  label: string,
): HTMLSpanElement {
  const badge = el('span', `status-badge status-${kind}`);
  badge.append(createStatusIcon(icon), el('span', undefined, label));
  return badge;
}

export function formatDurationMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatShortDate(ts: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return new Date(ts).toISOString().slice(0, 16);
  }
}

export function newAttemptId(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `att-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function newSeed(): number {
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] || 1;
  }
  return (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0 || 1;
}

const NODE_KIND_GLYPH: Record<TopologyNode['kind'], string> = {
  router: 'RTR',
  switch: 'SW',
  pc: 'PC',
  server: 'SRV',
  firewall: 'FW',
  ap: 'AP',
  cloud: 'WAN',
  other: 'DEV',
};

function layoutTopologyNodes(
  nodes: TopologyNode[],
  links: TopologyLink[],
  width: number,
): { pos: Map<string, { x: number; y: number }>; height: number } {
  const pos = new Map<string, { x: number; y: number }>();
  const n = nodes.length;
  if (n === 0) return { pos, height: 190 };

  // Build undirected adjacency and run BFS depth layering from first node
  const adj = new Map<string, string[]>();
  for (const node of nodes) adj.set(node.id, []);
  for (const link of links) {
    adj.get(link.from)?.push(link.to);
    adj.get(link.to)?.push(link.from);
  }

  const depth = new Map<string, number>();
  const queue: string[] = [nodes[0].id];
  depth.set(nodes[0].id, 0);
  while (queue.length > 0) {
    const cur = queue.shift()!;
    const d = depth.get(cur) ?? 0;
    for (const nxt of adj.get(cur) ?? []) {
      if (!depth.has(nxt)) {
        depth.set(nxt, d + 1);
        queue.push(nxt);
      }
    }
  }
  let maxDepth = Math.max(0, ...depth.values());
  for (const node of nodes) {
    if (!depth.has(node.id)) {
      maxDepth += 1;
      depth.set(node.id, maxDepth);
    }
  }

  const columns = new Map<number, TopologyNode[]>();
  for (const node of nodes) {
    const col = depth.get(node.id) ?? 0;
    const list = columns.get(col) ?? [];
    list.push(node);
    columns.set(col, list);
  }

  const colCount = Math.max(1, columns.size);
  const maxRows = Math.max(1, ...[...columns.values()].map((c) => c.length));
  const height = maxRows > 1 ? Math.max(230, 82 * maxRows + 44) : 190;
  const padX = 74;
  const padY = 52;
  const spanX = width - padX * 2;
  const spanY = height - padY * 2;

  const sortedCols = [...columns.keys()].sort((a, b) => a - b);
  sortedCols.forEach((colKey, ci) => {
    const group = columns.get(colKey) ?? [];
    const x = colCount === 1 ? width / 2 : padX + (spanX * ci) / (colCount - 1);
    group.forEach((node, ri) => {
      const y = group.length === 1 ? height / 2 : padY + (spanY * ri) / (group.length - 1);
      pos.set(node.id, { x, y });
    });
  });

  return { pos, height };
}

export function renderExhibit(
  exhibit: QuizExhibit,
  opts: { allowCopy?: boolean; highlightPaths?: boolean; idSuffix?: string } = {},
): HTMLElement {
  const box = el('aside', 'prac-exhibit');
  box.setAttribute('aria-label', exhibit.title);

  const head = el('div', 'prac-exhibit-head');
  const titleSpan = el('span', undefined, exhibit.title);
  head.append(titleSpan);

  if (exhibit.kind === 'code' && opts.allowCopy && exhibit.text) {
    const copyBtn = el('button', 'btn prac-btn-sm', 'Copy output');
    copyBtn.type = 'button';
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(exhibit.text ?? '');
        copyBtn.textContent = 'Copied';
        setTimeout(() => {
          copyBtn.textContent = 'Copy output';
        }, 1600);
      } catch {
        copyBtn.textContent = 'Copy unavailable';
      }
    });
    head.append(copyBtn);
  } else if (exhibit.kind === 'code') {
    head.append(el('span', 'tag', 'Illustrative CLI'));
  }

  box.append(head);

  if (exhibit.kind === 'code') {
    const pre = el('pre', 'prac-code');
    const code = document.createElement('code');
    code.textContent = exhibit.text ?? '';
    pre.append(code);
    box.append(pre);
  } else if (exhibit.kind === 'text') {
    const body = el('div');
    body.style.padding = 'var(--sp-3)';
    for (const para of (exhibit.text ?? '').split(/\n\n+/)) {
      const p = el('p', undefined, para);
      p.style.margin = '0 0 var(--sp-2)';
      body.append(p);
    }
    box.append(body);
  } else if (exhibit.kind === 'table' && exhibit.columns && exhibit.rows) {
    const wrap = el('div', 'prac-table-wrap');
    const table = el('table', 'prac-table');
    const thead = document.createElement('thead');
    const htr = document.createElement('tr');
    for (const col of exhibit.columns) {
      htr.append(el('th', undefined, col));
    }
    thead.append(htr);
    table.append(thead);

    const tbody = document.createElement('tbody');
    for (const row of exhibit.rows) {
      const tr = document.createElement('tr');
      for (const cell of row) {
        tr.append(el('td', undefined, cell));
      }
      tbody.append(tr);
    }
    table.append(tbody);
    wrap.append(table);
    box.append(wrap);
  } else if (exhibit.kind === 'topology' && exhibit.nodes && exhibit.links) {
    const w = 680;
    const { pos: positions, height: h } = layoutTopologyNodes(exhibit.nodes, exhibit.links, w);
    const wrap = el('div', 'prac-topo-wrap');
    const titleId = `topo-title-${opts.idSuffix ?? '1'}`;
    const descId = `topo-desc-${opts.idSuffix ?? '1'}`;
    const svg = svgEl('svg', {
      viewBox: `0 0 ${w} ${h}`,
      class: 'prac-topo-svg',
      role: 'img',
      'aria-labelledby': `${titleId} ${descId}`,
    });
    const tEl = svgEl('title', { id: titleId });
    tEl.textContent = exhibit.title;
    const dEl = svgEl('desc', { id: descId });
    dEl.textContent = exhibit.alt ?? exhibit.title;
    svg.append(tEl, dEl);

    // Draw links first
    for (const link of exhibit.links) {
      const p1 = positions.get(link.from);
      const p2 = positions.get(link.to);
      if (!p1 || !p2) continue;
      const line = svgEl('line', {
        x1: p1.x,
        y1: p1.y,
        x2: p2.x,
        y2: p2.y,
        stroke: opts.highlightPaths ? 'var(--tag-green)' : 'var(--line-strong)',
        'stroke-width': opts.highlightPaths ? 3 : 2,
      });
      svg.append(line);

      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2;
      const labelLen = Math.min(28, link.label.length);
      const pillW = Math.max(48, labelLen * 6.5 + 12);
      const rect = svgEl('rect', {
        x: mx - pillW / 2,
        y: my - 10,
        width: pillW,
        height: 20,
        rx: 5,
        fill: 'var(--bg)',
        stroke: 'var(--line)',
      });
      const txt = svgEl('text', {
        x: mx,
        y: my + 4,
        'text-anchor': 'middle',
        fill: 'var(--ink-2)',
        'font-size': 10.5,
        'font-family': 'var(--font-mono)',
      });
      txt.textContent = link.label.length > 28 ? `${link.label.slice(0, 26)}…` : link.label;
      svg.append(rect, txt);
    }

    // Draw device nodes
    for (const node of exhibit.nodes) {
      const p = positions.get(node.id);
      if (!p) continue;
      const g = svgEl('g');
      const boxRect = svgEl('rect', {
        x: p.x - 54,
        y: p.y - 26,
        width: 108,
        height: 52,
        rx: 10,
        fill: 'var(--surface)',
        stroke: opts.highlightPaths ? 'var(--tag-blue)' : 'var(--ink)',
        'stroke-width': 1.75,
      });
      const badge = svgEl('text', {
        x: p.x,
        y: p.y - 5,
        'text-anchor': 'middle',
        fill: 'var(--tag-blue)',
        'font-size': 10,
        'font-weight': 700,
        'font-family': 'var(--font-mono)',
      });
      badge.textContent = NODE_KIND_GLYPH[node.kind] ?? 'DEV';

      const name = svgEl('text', {
        x: p.x,
        y: p.y + 14,
        'text-anchor': 'middle',
        fill: 'var(--ink)',
        'font-size': 12,
        'font-weight': 650,
        'font-family': 'var(--font-sans)',
      });
      name.textContent = node.label;
      g.append(boxRect, badge, name);
      svg.append(g);
    }

    wrap.append(svg);
    box.append(wrap);
    if (exhibit.alt) {
      box.append(el('p', 'prac-topo-alt', exhibit.alt));
    }
  }

  return box;
}
