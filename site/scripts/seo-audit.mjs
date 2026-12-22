#!/usr/bin/env node
/**
 * Independent post-build SEO & discoverability audit for site/dist/.
 * Parses emitted HTML files, sitemap.xml, robots.txt, and _headers without
 * importing Astro runtime modules, enforcing fixtures/audit-cases.json rules.
 *
 * Usage:
 *   node scripts/seo-audit.mjs [--dist dist] [--base /] [--origin https://netwaypoint.com] [--mode production|preview|local|maintenance] [--report path.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? dflt : args[i + 1];
};

const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const distDir = path.resolve(siteRoot, opt('dist', 'dist'));
const base = (opt('base', process.env.PTL_BASE ?? '/') || '/').replace(/\/?$/, '/');
const rawOrigin = opt('origin', process.env.PTL_SITE_URL ?? '');
const origin = rawOrigin ? new URL(rawOrigin).origin : null;

function inferMode() {
  const explicit = opt('mode', '');
  if (explicit) return explicit;
  if (!origin) return 'local';
  if (process.env.PTL_INDEXING === 'false') return 'maintenance';
  const prodBranch = process.env.PTL_PRODUCTION_BRANCH ?? 'main';
  if (process.env.CF_PAGES_BRANCH && process.env.CF_PAGES_BRANCH !== prodBranch) return 'preview';
  return 'production';
}

const mode = inferMode();
const expectIndexable = mode === 'production';

const walk = (d) =>
  fs.existsSync(d)
    ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
    : [];

const decodeEntities = (s) =>
  s
    .replace(/&#x26;|&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'");

/**
 * Quote- and comment-aware HTML scanner that extracts <head> metadata,
 * headings, anchors, and <script type="application/ld+json"> blocks cleanly.
 */
function parseHtmlDocument(html) {
  const titles = [];
  const descriptions = [];
  const robots = [];
  const canonicals = [];
  const ogImages = [];
  const twitterImages = [];
  const h1s = [];
  const hrefs = [];
  const jsonLdBlocks = [];

  let i = 0;
  let inTitle = false;
  let titleBuf = '';
  let inH1 = false;
  let h1Buf = '';

  const parseAttrs = (attrStr) => {
    const out = {};
    const re = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    let m;
    while ((m = re.exec(attrStr)) !== null) {
      const k = m[1].toLowerCase();
      const v = m[2] ?? m[3] ?? m[4] ?? '';
      out[k] = decodeEntities(v);
    }
    return out;
  };

  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      const tail = html.slice(i);
      if (inTitle) titleBuf += tail;
      if (inH1) h1Buf += tail;
      break;
    }
    if (lt > i) {
      const text = html.slice(i, lt);
      if (inTitle) titleBuf += text;
      if (inH1) h1Buf += text;
    }
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    if (html.startsWith('<!', lt)) {
      const end = html.indexOf('>', lt + 2);
      i = end === -1 ? html.length : end + 1;
      continue;
    }

    const m = /^<\/?([a-zA-Z][a-zA-Z0-9-]*)/.exec(html.slice(lt, lt + 40));
    if (!m) {
      i = lt + 1;
      continue;
    }
    const isClose = m[0][1] === '/';
    const tag = m[1].toLowerCase();

    let j = lt + m[0].length;
    let quote = null;
    for (; j < html.length; j++) {
      const c = html[j];
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") {
        quote = c;
      } else if (c === '>') {
        break;
      }
    }
    const attrStr = html.slice(lt + m[0].length, j);
    i = j + 1;

    if (tag === 'script' && !isClose) {
      const attrs = parseAttrs(attrStr);
      const close = html.toLowerCase().indexOf('</script', i);
      const body = html.slice(i, close === -1 ? html.length : close);
      if (attrs.type === 'application/ld+json') {
        jsonLdBlocks.push(body);
      }
      i = close === -1 ? html.length : html.indexOf('>', close) + 1 || html.length;
      continue;
    }

    if (tag === 'title') {
      if (!isClose) {
        inTitle = true;
        titleBuf = '';
      } else if (inTitle) {
        titles.push(decodeEntities(titleBuf).replace(/\s+/g, ' ').trim());
        inTitle = false;
      }
      continue;
    }

    if (tag === 'h1') {
      if (!isClose) {
        inH1 = true;
        h1Buf = '';
      } else if (inH1) {
        h1s.push(decodeEntities(h1Buf).replace(/\s+/g, ' ').trim());
        inH1 = false;
      }
      continue;
    }

    if (isClose) continue;
    const attrs = parseAttrs(attrStr);

    if (tag === 'meta') {
      const name = attrs.name?.toLowerCase();
      const prop = attrs.property?.toLowerCase();
      if (name === 'description' && attrs.content !== undefined) descriptions.push(attrs.content.trim());
      if (name === 'robots' && attrs.content !== undefined) robots.push(attrs.content.trim().toLowerCase());
      if (prop === 'og:image' && attrs.content) ogImages.push(attrs.content.trim());
      if (name === 'twitter:image' && attrs.content) twitterImages.push(attrs.content.trim());
    } else if (tag === 'link') {
      const rel = attrs.rel?.toLowerCase().split(/\s+/) ?? [];
      if (rel.includes('canonical') && attrs.href !== undefined) canonicals.push(attrs.href.trim());
    } else if (tag === 'a' && attrs.href !== undefined) {
      hrefs.push(attrs.href.trim());
    }
  }

  return { titles, descriptions, robots, canonicals, ogImages, twitterImages, h1s, hrefs, jsonLdBlocks };
}

if (!fs.existsSync(distDir)) {
  console.error(`seo-audit: dist directory not found: ${distDir}`);
  process.exit(1);
}

const errors = [];
const warnings = [];
const err = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);

const allFiles = walk(distDir);
const rel = (p) => path.relative(distDir, p).split(path.sep).join('/');
const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));

// 1. Check robots.txt & _headers
const robotsPath = path.join(distDir, 'robots.txt');
if (!fs.existsSync(robotsPath)) {
  err('missing dist/robots.txt');
} else {
  const robotsTxt = fs.readFileSync(robotsPath, 'utf8');
  if (expectIndexable) {
    if (!robotsTxt.includes('Allow: /')) err('production robots.txt missing Allow: /');
    const expectedSitemap = `${origin}${base}sitemap.xml`;
    if (!robotsTxt.includes(`Sitemap: ${expectedSitemap}`)) {
      err(`production robots.txt missing Sitemap: ${expectedSitemap}`);
    }
    if (/Disallow:\s*\/_astro/i.test(robotsTxt)) err('robots.txt must not block /_astro/ assets');
  } else {
    if (!robotsTxt.includes('Disallow: /')) err(`${mode} robots.txt must Disallow: /`);
    if (robotsTxt.includes('Sitemap:')) err(`${mode} robots.txt must not advertise Sitemap`);
  }
}

const headersPath = path.join(distDir, '_headers');
if (!fs.existsSync(headersPath)) {
  err('missing dist/_headers');
} else {
  const headersTxt = fs.readFileSync(headersPath, 'utf8');
  if (!headersTxt.includes('Content-Security-Policy:')) err('_headers missing Content-Security-Policy');
  if (expectIndexable) {
    if (!headersTxt.includes(`${base}practice/data/*\n  X-Robots-Tag: noindex`)) {
      err('_headers missing X-Robots-Tag: noindex on practice/data/*');
    }
    if (!headersTxt.includes(`${base}practice/catalog.json\n  X-Robots-Tag: noindex`)) {
      err('_headers missing X-Robots-Tag: noindex on practice/catalog.json');
    }
  } else {
    if (!headersTxt.includes('X-Robots-Tag: noindex, nofollow')) {
      err(`${mode} _headers missing global X-Robots-Tag: noindex, nofollow`);
    }
  }
}

// 2. Parse all HTML pages
const NON_INDEXABLE_ROUTES = new Set([
  `${base}sandbox/`,
  `${base}design-studio/`,
  `${base}404/`,
  `${base}search/`,
  `${base}practice/session/`,
  `${base}practice/results/`,
  `${base}practice/progress/`,
]);

const seenTitles = new Map();
const seenDescriptions = new Map();
const seenCanonicals = new Map();
const indexableUrls = new Set();
const graphEdges = new Map();
const byKindCounts = { indexable: 0, noindex: 0 };

const routeForFile = (fileRel) => {
  if (fileRel === 'index.html') return base;
  if (fileRel === '404.html') return `${base}404/`;
  return `${base}${fileRel.replace(/\/index\.html$/, '/')}`;
};

const expectedAssetFile = (urlStr) => {
  let pathname = urlStr;
  if (origin && urlStr.startsWith(origin)) pathname = urlStr.slice(origin.length);
  if (!pathname.startsWith(base)) return null;
  const sub = pathname.slice(base.length);
  return path.join(distDir, ...sub.split('/').filter(Boolean));
};

for (const file of htmlFiles) {
  const r = rel(file);
  const route = routeForFile(r);
  const html = fs.readFileSync(file, 'utf8');
  const parsed = parseHtmlDocument(html);
  const isPrivateOrUtility = NON_INDEXABLE_ROUTES.has(route) || r === '404.html';

  if (parsed.titles.length !== 1 || !parsed.titles[0]) {
    err(`${r}: expected exactly 1 non-empty <title>, found ${parsed.titles.length}`);
  }
  if (parsed.descriptions.length !== 1 || !parsed.descriptions[0]) {
    err(`${r}: expected exactly 1 non-empty meta description, found ${parsed.descriptions.length}`);
  }
  if (parsed.h1s.length !== 1 || !parsed.h1s[0]) {
    if (route !== `${base}practice/session/` && route !== `${base}practice/results/`) {
      warn(`${r}: expected 1 H1, found ${parsed.h1s.length}`);
    }
  }
  if (parsed.robots.length !== 1) {
    err(`${r}: expected exactly 1 robots meta tag, found ${parsed.robots.length}`);
  }

  const robotsVal = parsed.robots[0] ?? '';
  const pageIndexable = !robotsVal.includes('noindex');

  if (expectIndexable && !isPrivateOrUtility) {
    if (!pageIndexable) err(`${r}: expected indexable page in production, got robots="${robotsVal}"`);
  } else {
    if (pageIndexable) err(`${r}: expected noindex (${mode} / private route), got robots="${robotsVal}"`);
  }

  if (pageIndexable) {
    byKindCounts.indexable += 1;
    if (parsed.canonicals.length !== 1) {
      err(`${r}: indexable page must have exactly 1 canonical link, found ${parsed.canonicals.length}`);
    } else {
      const can = parsed.canonicals[0];
      const expectedCanonical = origin ? `${origin}${route}` : null;
      if (expectedCanonical && can !== expectedCanonical) {
        err(`${r}: canonical mismatch (got "${can}", expected "${expectedCanonical}")`);
      }
      if (can.includes('?') || can.includes('#')) err(`${r}: canonical contains query/hash: ${can}`);
      if (seenCanonicals.has(can)) err(`${r}: duplicate canonical "${can}" (also on ${seenCanonicals.get(can)})`);
      seenCanonicals.set(can, r);
      indexableUrls.add(can);
    }

    const title = parsed.titles[0];
    if (title) {
      if (seenTitles.has(title)) err(`${r}: duplicate title "${title}" (also on ${seenTitles.get(title)})`);
      seenTitles.set(title, r);
    }
    const desc = parsed.descriptions[0];
    if (desc) {
      if (seenDescriptions.has(desc)) warn(`${r}: duplicate meta description (also on ${seenDescriptions.get(desc)})`);
      seenDescriptions.set(desc, r);
    }
  } else {
    byKindCounts.noindex += 1;
    if (parsed.canonicals.length > 0) err(`${r}: noindex page should not emit a canonical link`);
  }

  // Validate OG / Twitter images resolve on disk
  for (const imgUrl of [...parsed.ogImages, ...parsed.twitterImages]) {
    if (origin && !imgUrl.startsWith(origin)) {
      err(`${r}: social image points outside origin: ${imgUrl}`);
      continue;
    }
    const assetPath = expectedAssetFile(imgUrl);
    if (!assetPath || !fs.existsSync(assetPath)) {
      err(`${r}: missing social preview file for ${imgUrl}`);
    }
  }

  // Validate JSON-LD blocks (syntax, no fake ratings, no answer-key leakage)
  for (const rawJson of parsed.jsonLdBlocks) {
    if (rawJson.includes('</script')) err(`${r}: unescaped </script in JSON-LD`);
    let obj;
    try {
      obj = JSON.parse(rawJson);
    } catch (e) {
      err(`${r}: invalid JSON-LD (${String(e)})`);
      continue;
    }
    const s = JSON.stringify(obj);
    const types = Array.isArray(obj?.['@type']) ? obj['@type'] : [obj?.['@type']];
    const isFaqPage = types.includes('FAQPage');
    if (s.includes('aggregateRating') || s.includes('correctOption') || (s.includes('acceptedAnswer') && !isFaqPage)) {
      err(`${r}: disallowed schema property (fake rating or answer key) in JSON-LD`);
    }
  }

  // Record crawl graph edges
  const out = new Set();
  for (const h of parsed.hrefs) {
    if (!h.startsWith(base)) continue;
    const clean = h.split('#')[0].split('?')[0];
    if (clean.endsWith('/') && !/\.[a-z0-9]+$/i.test(clean)) out.add(clean);
  }
  graphEdges.set(route, [...out]);
}

// 3. Validate sitemap.xml parity
const sitemapPath = path.join(distDir, 'sitemap.xml');
let sitemapUrls = [];
if (expectIndexable) {
  if (!fs.existsSync(sitemapPath)) {
    err('production build missing dist/sitemap.xml');
  } else {
    const xml = fs.readFileSync(sitemapPath, 'utf8');
    if (!xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')) err('sitemap.xml missing UTF-8 XML declaration');
    const urlBlocks = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => m[1]);
    sitemapUrls = urlBlocks.map((b) => decodeEntities(/<loc>([^<]+)<\/loc>/.exec(b)?.[1] ?? ''));
    const sitemapSet = new Set(sitemapUrls);
    if (sitemapSet.size !== sitemapUrls.length) err('sitemap.xml contains duplicate <loc> URLs');

    for (const u of sitemapUrls) {
      if (!indexableUrls.has(u)) err(`sitemap.xml contains non-indexable or unknown URL: ${u}`);
    }
    for (const u of indexableUrls) {
      if (!sitemapSet.has(u)) err(`sitemap.xml omits indexable page: ${u}`);
    }
    for (const b of urlBlocks) {
      const lm = /<lastmod>([^<]+)<\/lastmod>/.exec(b)?.[1];
      if (lm && !/^\d{4}-\d{2}-\d{2}$/.test(lm)) err(`invalid <lastmod> format in sitemap.xml: ${lm}`);
    }
  }
} else if (fs.existsSync(sitemapPath)) {
  err(`${mode} build must not emit dist/sitemap.xml`);
}

// 4. Reachability / Orphan check from home (/)
const visited = new Map([[base, 0]]);
const queue = [base];
while (queue.length) {
  const cur = queue.shift();
  const depth = visited.get(cur);
  for (const next of graphEdges.get(cur) ?? []) {
    if (!visited.has(next)) {
      visited.set(next, depth + 1);
      queue.push(next);
    }
  }
}
const orphans = [];
for (const file of htmlFiles) {
  const route = routeForFile(rel(file));
  if (NON_INDEXABLE_ROUTES.has(route) || route === `${base}404/`) continue;
  if (!visited.has(route)) orphans.push(route);
}
if (orphans.length > 0) {
  err(`orphan indexable route(s) unreachable from ${base}: ${orphans.slice(0, 10).join(', ')}`);
}

// 5. Ensure no SEO pack, reports, or private files leaked into dist
const forbiddenPatterns = [
  /(^|\/)(SEO_PROGRESS|SEO_IMPLEMENTATION_REPORT|OWNER_RELEASE_CHECKLIST|ADSENSE_FINAL_AUDIT_REPORT|ADSENSE_OWNER_CHECKLIST|AD_SENSE_READINESS_REPORT)\.md$/i,
  /(^|\/)(SEO_ROUTE_INVENTORY|advertising-inventory|seo-audit-report|seo-manifest)\.json$/i,
  /(^|\/)(maintenance|\.local-state|AI_AGENT_GUIDE|AUTONOMOUS_LAB_FACTORY|itnetworking-seo-pack)(\/|$)/i,
];
for (const f of allFiles) {
  const r = rel(f);
  for (const re of forbiddenPatterns) {
    if (re.test(r)) err(`forbidden SEO/agent file leaked into dist: ${r}`);
  }
}

const summary = {
  auditedAt: new Date().toISOString(),
  mode,
  base,
  origin,
  htmlPages: htmlFiles.length,
  indexablePages: byKindCounts.indexable,
  noindexPages: byKindCounts.noindex,
  sitemapUrlCount: sitemapUrls.length,
  reachableRoutesFromHome: visited.size,
  orphanCount: orphans.length,
  maxClickDepth: Math.max(...visited.values()),
  errorsCount: errors.length,
  warningsCount: warnings.length,
  errors,
  warnings,
};

const reportArg = opt('report', '');
if (reportArg) {
  const reportPath = path.resolve(siteRoot, reportArg);
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(summary, null, 2));
}

console.log(
  JSON.stringify(
    {
      mode: summary.mode,
      htmlPages: summary.htmlPages,
      indexablePages: summary.indexablePages,
      noindexPages: summary.noindexPages,
      sitemapUrlCount: summary.sitemapUrlCount,
      orphanCount: summary.orphanCount,
      maxClickDepth: summary.maxClickDepth,
      errorsCount: summary.errorsCount,
      warningsCount: summary.warningsCount,
    },
    null,
    2,
  ),
);

if (warnings.length) {
  for (const w of warnings.slice(0, 20)) console.warn(`WARN ${w}`);
}
if (errors.length) {
  for (const e of errors.slice(0, 50)) console.error(`ERR  ${e}`);
  process.exit(1);
}
console.log('seo-audit: PASS');
