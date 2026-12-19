#!/usr/bin/env node
/**
 * Post-build: writes dist/_headers (Cloudflare Pages header rules) with a
 * strict Content-Security-Policy. Only inline <script> blocks marked
 * `data-csp-allow` (the pre-paint theme script) are allowed, by SHA-256 hash
 * computed from the built HTML; any other executable inline script fails the
 * build. JSON data blocks
 * (application/json, application/ld+json) are not executed and need no hash.
 * With PTL_REDIRECT_TO set it also writes dist/_redirects (moved address).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertAdConfig } from '../src/lib/ads/config-core.mjs';
import { PROTECTED_HEADER_PATHS, buildSpeculationRules } from '../src/lib/navigation/headers-policy.mjs';
import { resolveNavMode } from '../src/lib/navigation/mode-core.mjs';
import { normalizeBase } from '../src/lib/navigation/policy-core.mjs';

const dist = path.resolve(fileURLToPath(new URL('..', import.meta.url)), process.argv[2] ?? 'dist');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
/**
 * Yield every <script> element (attributes + body) in an HTML string using a
 * small tag scanner that respects quoted attribute values and comments, so
 * text such as content="...</script><script>..." inside an attribute is not
 * mistaken for markup.
 */
function* scripts(html) {
  let i = 0;
  while ((i = html.indexOf('<', i)) !== -1) {
    if (html.startsWith('<!--', i)) {
      const end = html.indexOf('-->', i + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }
    const m = /^<\/?([a-zA-Z][a-zA-Z0-9-]*)/.exec(html.slice(i, i + 40));
    if (!m) {
      i += 1;
      continue;
    }
    // read to the end of the tag, honouring quotes
    let j = i + m[0].length;
    let quote = null;
    for (; j < html.length; j++) {
      const c = html[j];
      if (quote) {
        if (c === quote) quote = null;
      } else if (c === '"' || c === "'") quote = c;
      else if (c === '>') break;
    }
    const isOpenScript = m[0][1] !== '/' && m[1].toLowerCase() === 'script';
    const attrs = html.slice(i + m[0].length, j);
    i = j + 1;
    if (!isOpenScript) continue;
    const close = html.toLowerCase().indexOf('</script', i);
    const body = html.slice(i, close === -1 ? html.length : close);
    yield { attrs, body };
    i = close === -1 ? html.length : close + 8;
  }
}

const hashes = new Set();
const unexpected = [];
for (const file of walk(dist).filter((f) => f.endsWith('.html'))) {
  const html = fs.readFileSync(file, 'utf8');
  for (const { attrs, body } of scripts(html)) {
    if (/\bsrc=/.test(attrs)) continue;
    if (/type="application\/(ld\+)?json"/.test(attrs)) continue;
    if (!body.trim()) continue;
    // Only inline scripts the site explicitly marks are trusted. Anything else
    // (e.g. markup that escaped from content) fails the build instead of being
    // silently allow-listed by hash.
    if (!/\bdata-csp-allow\b/.test(attrs)) {
      unexpected.push(`${path.relative(dist, file)}: <script${attrs}>${body.slice(0, 60)}`);
      continue;
    }
    hashes.add(`'sha256-${crypto.createHash('sha256').update(body).digest('base64')}'`);
  }
}
if (unexpected.length) {
  console.error(`write-headers: ${unexpected.length} unexpected inline executable script(s); refusing to trust them:`);
  for (const u of unexpected.slice(0, 20)) console.error(`  ${u}`);
  process.exit(1);
}
const csp = [
  "default-src 'self'",
  `script-src 'self' 'wasm-unsafe-eval' ${[...hashes].sort().join(' ')}`.trim(),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ');
// Instant navigation: the browser prerenders/prefetches eligible public pages
// when the reader hovers (or presses) a link. Delivered as a response header
// pointing at a JSON rule set, so no inline script is needed and the CSP stays
// hash-only. Protected, search, download, and query routes are excluded via
// shared policy and explicit `! Speculation-Rules` header detachments.
const base = normalizeBase(process.env.PTL_BASE || '/');
const navMode = resolveNavMode(process.env);
const speculationFile = path.join(dist, 'speculation-rules.json');
if (navMode === 'native') {
  const speculationRules = buildSpeculationRules(base);
  fs.writeFileSync(speculationFile, `${JSON.stringify(speculationRules, null, 2)}\n`);
} else if (fs.existsSync(speculationFile)) {
  fs.rmSync(speculationFile);
}

// HTML pages get their own rules (one per directory depth) so their caching
// never combines with the immutable rule for hashed assets: Cloudflare joins
// repeated headers with a comma. Revalidate HTML so an older cached document
// cannot keep requesting script hashes removed by a newer deployment. Hashed
// assets remain immutable, and Pages can answer unchanged HTML with an ETag 304.
const depths = new Set(
  walk(dist)
    .filter((f) => f.endsWith(`${path.sep}index.html`))
    .map((f) => path.relative(dist, path.dirname(f)).split(path.sep).filter(Boolean).length),
);
// Opt HTML out of edge rewrites, including the Cloudflare analytics beacon.
// Keep revalidation and the strict script policy even when analytics is off.
const htmlCache = 'public, max-age=0, must-revalidate, no-transform';
// Pages forces Cache-Control: no-store on missing URLs, overriding no-transform.
// Only for the static error document, omit HTML's optional terminal tags so
// the edge has no closing body tag at which to insert its analytics script.
// https://html.spec.whatwg.org/multipage/syntax.html#optional-tags
const errorFile = path.join(dist, '404.html');
if (fs.existsSync(errorFile)) {
  const html = fs.readFileSync(errorFile, 'utf8');
  const compact = html.replace(/<\/body>\s*<\/html>\s*$/i, '');
  if (compact !== html) fs.writeFileSync(errorFile, compact);
}
const htmlRules = [...depths]
  .sort((a, b) => a - b)
  .map((d) => {
    const pathRule = `${base}${Array.from({ length: d }, (_, i) => `:${String.fromCharCode(97 + i)}/`).join('')}`;
    const speculation = navMode === 'native' ? `\n  Speculation-Rules: "${base}speculation-rules.json"` : '';
    return `${pathRule}\n  Cache-Control: ${htmlCache}${speculation}`;
  })
  .join('\n\n');

const protectedDetachRules =
  navMode === 'native'
    ? PROTECTED_HEADER_PATHS.map(
        (p) => `${base}${p}
  ! Speculation-Rules`,
      ).join('\n\n')
    : '';

const productionBranch = process.env.PTL_PRODUCTION_BRANCH ?? 'main';
const nonIndexableBuild =
  !process.env.PTL_SITE_URL ||
  process.env.PTL_INDEXING === 'false' ||
  (Boolean(process.env.CF_PAGES_BRANCH) && process.env.CF_PAGES_BRANCH !== productionBranch);

const dataNoIndexRules = nonIndexableBuild
  ? ''
  : `
${base}practice/data/*
  X-Robots-Tag: noindex

${base}practice/catalog.json
  X-Robots-Tag: noindex

${base}search-index.json
  X-Robots-Tag: noindex
`;

const adConfig = assertAdConfig(process.env, process.env.PTL_SITE_URL);
const adsTxtFile = path.join(dist, 'ads.txt');
let adsTxtHeaderRule = '';
if (adConfig.mode === 'verify' && adConfig.adsTxtLine && base === '/') {
  fs.writeFileSync(adsTxtFile, `${adConfig.adsTxtLine}\n`, 'utf8');
  adsTxtHeaderRule = `
/ads.txt
  Content-Type: text/plain; charset=utf-8
  Cache-Control: public, max-age=3600
`;
  console.log(`write-headers: ads.txt written for ${adConfig.clientId}`);
} else if (fs.existsSync(adsTxtFile)) {
  fs.rmSync(adsTxtFile);
}

const headers = `# Generated by scripts/write-headers.mjs after astro build. Do not edit by hand.
/*
  Content-Security-Policy: ${csp}
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
  X-Frame-Options: DENY${nonIndexableBuild ? '\n  X-Robots-Tag: noindex, nofollow' : ''}

${htmlRules}
${protectedDetachRules ? `\n${protectedDetachRules}\n` : ''}${
  navMode === 'native'
    ? `\n${base}speculation-rules.json\n  Content-Type: application/speculationrules+json\n  Cache-Control: public, max-age=3600\n`
    : ''
}
${base}practice/sw.js
  Content-Type: application/javascript; charset=utf-8
  Cache-Control: public, max-age=0, must-revalidate

${base}*.pkt
  Content-Type: application/octet-stream
  Content-Disposition: attachment

${base}_astro/*
  Cache-Control: public, max-age=31536000, immutable

${base}pagefind/*
  Cache-Control: public, max-age=3600
${adsTxtHeaderRule}${dataNoIndexRules}`;
fs.writeFileSync(path.join(dist, '_headers'), headers);
console.log(`write-headers: ${hashes.size} inline script hash(es) -> ${path.relative(process.cwd(), path.join(dist, '_headers'))}`);

// Moving address: on the old Pages project, PTL_REDIRECT_TO=https://new.origin
// sends every path to the same path on the new origin with a 301. Cloudflare
// Pages follows _redirects rules before serving any matching file.
const redirectsFile = path.join(dist, '_redirects');
const redirectTo = (process.env.PTL_REDIRECT_TO ?? '').trim();
if (redirectTo) {
  let target;
  try {
    target = new URL(redirectTo);
  } catch {
    target = null;
  }
  if (!target || !/^https?:$/.test(target.protocol) || target.username || target.password || target.search || target.hash || /\s/.test(redirectTo)) {
    console.error(`write-headers: PTL_REDIRECT_TO must be a plain http(s) origin such as https://example.org, got "${redirectTo}"`);
    process.exit(1);
  }
  const destination = `${target.origin}${target.pathname.replace(/\/+$/, '')}`;
  fs.writeFileSync(redirectsFile, `/* ${destination}/:splat 301\n`);
  console.log(`write-headers: every path redirects (301) to ${destination}/`);
} else if (fs.existsSync(redirectsFile)) {
  fs.rmSync(redirectsFile);
}
