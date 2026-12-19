/**
 * Markdown rendering safety and fidelity: AST-only link rewriting, sanitized
 * HTML, GitHub-compatible anchors, CRLF tolerance.
 */
import { describe, expect, it } from 'vitest';
import { ContentError } from '../../src/lib/content/errors';
import { collectHeadings, extractTitleAndLead, renderMarkdown, type HrefResolver } from '../../src/lib/content/markdown';

/** Resolver that tags every local link so rewrites are visible. */
const tagging: HrefResolver = (href) => {
  if (/^https?:/.test(href)) return { url: href, kind: 'external' };
  if (href.startsWith('#')) return { url: href, kind: 'fragment' };
  return { url: `/RESOLVED/${href}`, kind: 'route' };
};

const render = (md: string, resolve: HrefResolver = tagging) => renderMarkdown(md, { resolve });

describe('link rewriting is AST-based', () => {
  it('rewrites links, images and reference definitions', () => {
    const { html } = render('See [a](x.md) and ![i](img.png) and [ref][r].\n\n[r]: other.md\n');
    expect(html).toContain('href="/RESOLVED/x.md"');
    expect(html).toContain('src="/RESOLVED/img.png"');
    expect(html).toContain('href="/RESOLVED/other.md"');
  });

  it('never rewrites link-like text inside fenced code or inline code', () => {
    const md = 'Use `[x](../../../etc/passwd)` here.\n\n```text\nR1(config)# banner motd #[x](evil.md)#\n![img](a.png)\n```\n';
    const { html } = render(md, () => {
      throw new Error('resolver must not be called for code');
    });
    expect(html).toContain('[x](../../../etc/passwd)');
    expect(html).toContain('banner motd #[x](evil.md)#');
    expect(html).toContain('![img](a.png)');
  });

  it('marks external links and pkt downloads', () => {
    const { html } = renderMarkdown('[ext](https://www.cisco.com/) [pkt](assets/starter.pkt)', {
      resolve: (h) => (h.startsWith('http') ? { url: h, kind: 'external' } : { url: `/files/${h}`, kind: 'file' }),
    });
    expect(html).toMatch(/<a href="https:\/\/www\.cisco\.com\/" data-link-kind="external" rel="noopener noreferrer external">/);
    expect(html).toMatch(/<a href="\/files\/assets\/starter\.pkt" data-link-kind="file" download>/);
  });

  it('propagates resolver errors (build must fail on bad links)', () => {
    expect(() =>
      render('[bad](javascript:alert(1))', () => {
        throw new ContentError('unsafe', 'x.md');
      }),
    ).toThrow(ContentError);
  });
});

describe('untrusted HTML is neutralized', () => {
  it('escapes script tags and event handlers instead of rendering them', () => {
    const md = '<script>alert(1)</script>\n\nText <img src=x onerror=alert(2)> and <iframe src="//evil"></iframe>\n';
    const { html } = render(md);
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/<img[^>]*onerror/i);
    expect(html).not.toMatch(/<iframe/i);
    expect(html).toContain('&#x3C;script>alert(1)&#x3C;/script>');
  });

  it('keeps <br> inside table cells as a real line break', () => {
    const { html } = render('| a | b |\n|---|---|\n| one<br>two | x |\n');
    expect(html).toMatch(/one<br>\s*two/);
    expect(html).toContain('class="table-scroll"');
    expect(html).toMatch(/role="region" tabindex="0" aria-label="Table 1: /);
  });
});

describe('headings and anchors', () => {
  it('uses GitHub-compatible ids, including duplicates and inline code', () => {
    const md = '# Title\n\n## Files and Validation Status\n\n## Verification\n\n### 1. Verify `show ip route` Output\n\n## Verification\n';
    const ids = collectHeadings(md).map((h) => h.id);
    expect(ids).toEqual(['title', 'files-and-validation-status', 'verification', '1-verify-show-ip-route-output', 'verification-1']);
    const { html, headings } = renderMarkdown(md, { resolve: tagging, dropFirstH1: true });
    expect(html).not.toContain('<h1');
    expect(headings.map((h) => h.id)).toEqual(ids.slice(1));
    expect(html).toContain('<h2 id="files-and-validation-status">');
    expect(html).toContain('href="#files-and-validation-status"');
  });

  it('renders identically from CRLF and LF sources', () => {
    const lf = '# T\n\nLead.\n\n## A\n\n| x | y |\n|---|---|\n| 1 | 2 |\n\n```text\nshow run\n```\n';
    expect(render(lf.replace(/\n/g, '\r\n')).html).toBe(render(lf).html);
  });
});

describe('presentation transforms', () => {
  it('wraps code blocks with a progressive-enhancement copy button', () => {
    const { html } = render('```text\nenable\n```\n');
    expect(html).toMatch(/<div class="code-block"><button type="button" class="copy-code" hidden data-pagefind-ignore="">Copy<\/button><pre tabindex="0"><code class="language-text">/);
  });

  it('turns a lone image paragraph into a captioned figure', () => {
    const { html } = render('![PTL-0008 Topology Diagram](assets/topology.png)\n');
    expect(html).toContain('<figure class="md-figure"><a href="/RESOLVED/assets/topology.png" class="figure-link"');
    expect(html).toContain('<figcaption>PTL-0008 Topology Diagram</figcaption>');
  });

  it('renders GitHub alert blockquotes as labeled callouts', () => {
    const { html } = render('> [!IMPORTANT]\n> **Disclaimer:** not affiliated.\n');
    expect(html).toContain('<div class="callout callout-important" role="note"><p class="callout-title">Important</p>');
    expect(html).not.toContain('[!IMPORTANT]');
  });
});

describe('titles and leads', () => {
  it('uses the first top-level paragraph before the first h2', () => {
    expect(extractTitleAndLead('# T\n\n> **Category:** x\n\nIntro text here.\n\n## A\n\nLater.\n')).toEqual({ title: 'T', lead: 'Intro text here.' });
  });
  it('falls back to the first sentence of an intro callout without its bold label', () => {
    const md = '# Path\n\n> [!IMPORTANT]\n> **Independent Disclaimer:**\n> This path organizes labs by domain. Not affiliated.\n\n## Domain 1\n\nUnderstanding cabling.\n';
    expect(extractTitleAndLead(md).lead).toBe('This path organizes labs by domain.');
  });
  it('ignores plain blockquotes and falls back to the first paragraph of the document', () => {
    const md = '# Capstone\n\n> **Project Level:** Capstone · **Status:** Tested\n\n## 1. Summary\n\nModern networks need isolation.\n';
    expect(extractTitleAndLead(md).lead).toBe('Modern networks need isolation.');
  });
  it('prefers an alert callout over a later section paragraph', () => {
    const md = '# P\n\n> [!NOTE]\n> Read this first. Then more.\n\n## A\n\nSection text.\n';
    expect(extractTitleAndLead(md).lead).toBe('Read this first.');
  });
});

describe('task lists', () => {
  it('gives GFM task-list checkboxes an accessible name from the item text', () => {
    const { html } = render('- [ ] Ping from **PC-Guest** fails\n- [x] VLANs created\n');
    expect(html).toMatch(/<input type="checkbox" disabled aria-label="Ping from PC-Guest fails">/);
    expect(html).toMatch(/<input type="checkbox" checked disabled aria-label="VLANs created">/);
  });
});

describe('native status labels and responsive tables', () => {
  it('renders badge alternatives as escaped text without external image requests', () => {
    const { html } = render('![Build status: Ready](https://img.shields.io/badge/Build_Status-Ready-success) ![Track: Foundation](https://img.shields.io/badge/Track-Foundation-blue)');
    expect(html).toContain('class="metadata-badges"');
    expect(html).toContain('<span class="content-badge">Build status: Ready</span>');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('https://img.shields.io');
  });
  it('preserves ordinary images and linked badge destinations', () => {
    const { html } = render('[![Status](https://img.shields.io/badge/a-b-blue)](https://example.org/)\n\n![Topology](assets/topology.png)');
    expect(html).toContain('href="https://example.org/"');
    expect(html).toContain('<span class="content-badge">Status</span>');
    expect(html).toContain('src="/RESOLVED/assets/topology.png"');
  });
  it('adds unique table hints, column counts and a wide-data marker', () => {
    const { html } = render('| A | B | C | D | E | F |\n|---|---|---|---|---|---|\n|1|2|3|4|5|6|\n\n| A | B |\n|---|---|\n|x|y|');
    expect(html).toContain('id="table-hint-1" hidden');
    expect(html).toContain('id="table-hint-2" hidden');
    expect(html).toContain('data-columns="6" data-wide');
    expect(html).toContain('data-columns="2"');
  });
});

describe('Cisco IOS prompts in console blocks', () => {
  const md = [
    '# Lab',
    '',
    '## Configure R1',
    '',
    '```text',
    'Router> enable',
    'Router# configure terminal',
    '! name the router',
    'Router(config)# hostname R1',
    ' interface Gi0/0/0',
    'R1(config-if)#no shutdown',
    '```',
    '',
    '## Notes',
    '',
    '```text',
    '#!/bin/sh',
    'e.g# not a prompt',
    'PC1 is connected to S1',
    '```',
  ].join('\n');

  it('wraps each line-leading prompt and mutes comments, keeping the text intact', () => {
    const { html } = render(md);
    expect(html).toMatch(/<span class="ios-prompt">Router(&#x3E;|>)<\/span> enable/);
    expect(html).toContain('<span class="ios-prompt">Router(config)#</span> hostname R1');
    expect(html).toContain('<span class="ios-prompt">R1(config-if)#</span>no shutdown');
    expect(html).toContain('<span class="ios-comment">! name the router</span>');
    expect(html).toContain(' interface Gi0/0/0');
    expect(html).toContain('data-prompts');
  });

  it('records the first prompt of each section for the table of contents', () => {
    const { headings } = render(md);
    expect(headings.find((h) => h.id === 'configure-r1')?.prompt).toBe('Router>');
    expect(headings.find((h) => h.id === 'notes')?.prompt).toBeUndefined();
  });

  it('leaves non-IOS code untouched', () => {
    const { html } = render(md);
    const notes = html.slice(html.indexOf('id="notes"'));
    expect(notes).not.toContain('ios-prompt');
    expect(notes).toContain('#!/bin/sh');
    expect(notes).toContain('PC1 is connected to S1');
  });
});

describe('responsive project tables', () => {
  it('reuses sanitized headers for compact rows and keeps the table accessible', () => {
    const md = '| Desk | Lab A | Lab B |\n|---|---|---|\n| DNS | `host.test` | [reference](guide.md) |';
    const { html } = renderMarkdown(md, { resolve: tagging, projectTables: true });
    expect(html).toContain('data-project-rows');
    expect(html).toContain('role="rowheader"');
    expect(html.match(/role="columnheader"/g)).toHaveLength(3);
    expect(html.match(/class="project-field"/g)).toHaveLength(2);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('<code>host.test</code>');
    expect(html).toContain('href="/RESOLVED/guide.md"');
    expect(render(md).html).not.toContain('project-field');
  });
});
