#!/usr/bin/env node
/**
 * Post-build AdSense readiness & publisher-policy compliance audit for site/dist/.
 *
 * Usage:
 *   node scripts/adsense-audit.mjs [--dist dist] [--base /] [--mode off|mock|verify] [--expect-client ca-pub-...] [--expect-ads-txt true|false] [--report path.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatAdsTxtLine, parseAdSenseClient } from '../src/lib/ads/config-core.mjs';

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? dflt : args[i + 1];
};

const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const inventory = JSON.parse(fs.readFileSync(new URL('../../maintenance/policies/advertising-inventory.json', import.meta.url), 'utf8'));
const approvedSlots = new Map(inventory.reviewedRoutes.filter((review) => review.status === 'reviewed')
  .map((review) => [`${review.pathname.slice(1)}index.html`, review.placementId]));
const distDir = path.resolve(siteRoot, opt('dist', 'dist'));
const rawBase = opt('base', process.env.PTL_BASE ?? '/') || '/';
const base = `/${rawBase}`.replace(/\/+/g, '/').replace(/\/?$/, '/');
const mode = opt('mode', process.env.PTL_AD_MODE || 'off');
const expectClient = opt('expect-client', process.env.PTL_ADSENSE_CLIENT || '');
const expectAdsTxt = opt('expect-ads-txt', process.env.PTL_ADSENSE_ADS_TXT_LINE ? 'true' : process.env.PTL_ADSENSE_ADS_TXT || 'false') === 'true';
const reportPath = opt('report', '');

const walk = (d) =>
  fs.existsSync(d)
    ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
    : [];

if (!fs.existsSync(distDir)) {
  console.error(`adsense-audit: dist folder not found: ${distDir}`);
  process.exit(1);
}

const errors = [];
const addError = (msg) => errors.push(msg);
const validClient = parseAdSenseClient(expectClient);
if (!['off', 'mock', 'verify'].includes(mode)) addError(`invalid audit mode: ${mode}`);
if (mode === 'verify' && !validClient) addError('verify audit requires a valid --expect-client');
if (mode === 'verify' && base !== '/') addError('verify mode requires root --base /');

const allFiles = walk(distDir);
const rel = (f) => path.relative(distDir, f).split(path.sep).join('/');
const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));

// 1. Forbidden live ad libraries, domains, and all-zero placeholder IDs across all text assets
const FORBIDDEN_PATTERNS = [
  [/googlesyndication\.com/i, 'live AdSense host googlesyndication.com'],
  [/doubleclick\.net/i, 'live ad host doubleclick.net'],
  [/googleadservices\.com/i, 'live ad host googleadservices.com'],
  [/fundingchoicesmessages\.google\.com/i, 'live CMP script host'],
  [/\badsbygoogle\b/i, 'live adsbygoogle loader/push'],
  [/ca-pub-0000000000000000/i, 'all-zero placeholder client ID'],
  [/pub-0000000000000000/i, 'all-zero placeholder publisher ID'],
];

for (const file of allFiles) {
  if (!/\.(html|js|mjs|css|txt|xml|json)$/i.test(file)) continue;
  const r = rel(file);
  if (r.startsWith('pagefind/')) continue;
  const content = fs.readFileSync(file, 'utf8');
  for (const [re, label] of FORBIDDEN_PATTERNS) {
    if (re.test(content)) {
      addError(`${r}: forbidden ${label} detected`);
    }
  }
}

// 2. Verify strict CSP and headers in dist/_headers
const headersPath = path.join(distDir, '_headers');
if (!fs.existsSync(headersPath)) {
  addError('missing dist/_headers');
} else {
  const headers = fs.readFileSync(headersPath, 'utf8');
  const cspMatch = /Content-Security-Policy:\s*(.+)/.exec(headers);
  if (!cspMatch) {
    addError('dist/_headers missing Content-Security-Policy');
  } else {
    const csp = cspMatch[1];
    if (!csp.includes("default-src 'self'")) addError('CSP missing default-src self');
    if (!csp.includes("connect-src 'self'")) addError('CSP missing connect-src self');
    if (!csp.includes("frame-ancestors 'none'")) addError('CSP missing frame-ancestors none');
    if (/\s\*\s/.test(csp)) addError('CSP contains disallowed wildcard origin');
    if (csp.includes("'unsafe-eval'")) addError('CSP contains disallowed unsafe-eval');
  }
  if (mode === 'verify' && expectAdsTxt) {
    if (!/\/ads\.txt\s*\n\s*Content-Type:\s*text\/plain;\s*charset=utf-8/m.test(headers)) {
      addError('dist/_headers missing /ads.txt Content-Type: text/plain; charset=utf-8 rule');
    }
  }
}

// 3. Verify ads.txt rules
const adsTxtPath = path.join(distDir, 'ads.txt');
if (mode === 'verify' && expectAdsTxt) {
  if (!validClient) {
    addError(`adsense-audit verify mode requires valid --expect-client, got "${expectClient}"`);
  } else if (!fs.existsSync(adsTxtPath)) {
    addError('verify mode with expect-ads-txt=true missing dist/ads.txt');
  } else {
    const body = fs.readFileSync(adsTxtPath, 'utf8').trim();
    const expectedLine = formatAdsTxtLine(validClient);
    if (body !== expectedLine) {
      addError(`dist/ads.txt mismatch: expected "${expectedLine}", got "${body}"`);
    }
  }
} else if (fs.existsSync(adsTxtPath)) {
  addError(`dist/ads.txt must not exist in mode=${mode} (expect-ads-txt=${expectAdsTxt})`);
}

// Ensure ads.txt is never inside sitemap.xml
const sitemapPath = path.join(distDir, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const sitemap = fs.readFileSync(sitemapPath, 'utf8');
  if (sitemap.includes('ads.txt')) addError('dist/sitemap.xml must not contain ads.txt');
}

// 4. Protected routes & allowlisted routes checks
const PROTECTED_ROUTE_RE = [
  /^sandbox\/index\.html$/,
  /^design-studio\/index\.html$/,
  /^practice\/session\/index\.html$/,
  /^practice\/results\/index\.html$/,
  /^practice\/progress\/index\.html$/,
  /^practice\/sets\/[^/]+\/index\.html$/,
  /^practice\/(ccna|courses|topics|skills|troubleshooting)(\/[^/]+)?\/index\.html$/,
  /^tools\/password-generator\/index\.html$/,
  /^tools\/cisco-acl-generator\/index\.html$/,
  /^labs\/network-security\/[^/]+\/index\.html$/,
  /^labs\/[^/]+\/[^/]+\/verification\/index\.html$/,
  /^projects\/[^/]+\/verification\/index\.html$/,
  /^network-explorer\/index\.html$/,
  /^about\/index\.html$/,
  /^privacy\/index\.html$/,
  /^terms\/index\.html$/,
  /^contact\/index\.html$/,
  /^help\/index\.html$/,
  /^search\/index\.html$/,
  /^404\.html$/,
  /^topics\/.*index\.html$/,
  /^references\/.*index\.html$/,
];

const TRUST_PAGES = ['about/index.html', 'privacy/index.html', 'terms/index.html', 'contact/index.html', 'help/index.html'];
for (const tp of TRUST_PAGES) {
  if (!fs.existsSync(path.join(distDir, tp))) {
    addError(`missing required trust page: ${tp}`);
  }
}

let adSlotPages = 0;
let totalAdSlots = 0;
let verifyMetaCount = 0;
let protectedVerifyMetaCount = 0;
const renderedReviews = new Set();

const parseMeta = (html) => {
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]);
  const adsAccount = metas.find((t) => /\bname=(["'])google-adsense-account\1/i.test(t));
  const adsAccountVal = adsAccount ? /\bcontent=(["'])([^"']*)\1/i.exec(adsAccount)?.[2] ?? '' : null;
  const robotsTag = metas.find((t) => /\bname=(["'])robots\1/i.test(t));
  const robotsVal = robotsTag ? /\bcontent=(["'])([^"']*)\1/i.exec(robotsTag)?.[2] ?? '' : '';
  return { adsAccountVal, isNoIndex: /\bnoindex\b/i.test(robotsVal) };
};

for (const file of htmlFiles) {
  const r = rel(file);
  const html = fs.readFileSync(file, 'utf8');
  const { adsAccountVal, isNoIndex } = parseMeta(html);
  const slotMatches = [...html.matchAll(/data-ad-slot=(["'])([^"']+)\1/g)];

  if (slotMatches.length > 0) {
    adSlotPages += 1;
    totalAdSlots += slotMatches.length;
  }

  // Max 1 slot per page
  if (slotMatches.length > 1) {
    addError(`${r}: more than 1 ad slot rendered (${slotMatches.length})`);
  }

  // Mode checks
  if (mode === 'off' || mode === 'verify') {
    if (slotMatches.length > 0) {
      addError(`${r}: unexpected [data-ad-slot] rendered in mode=${mode}`);
    }
  } else if (mode === 'mock') {
    if (!isNoIndex) addError(`${r}: mock build page must be noindex`);
    if (slotMatches.length > 0) {
      if (PROTECTED_ROUTE_RE.some((re) => re.test(r))) {
        addError(`${r}: ad slot rendered on protected/excluded route in mock mode`);
      }
      if (!html.includes('data-ad-mode="mock"') || !html.includes('Advertisement preview (no live ads)')) {
        addError(`${r}: mock ad slot missing explicit non-live label`);
      }
      if (approvedSlots.get(r) !== slotMatches[0][2]) {
        addError(`${r}: mock placement is absent from the completed review inventory`);
      } else {
        renderedReviews.add(r);
      }
    }
  }

  // Verification meta checks
  if (mode === 'verify' && r === 'index.html') {
    if (isNoIndex || !validClient || adsAccountVal !== validClient) {
      addError('verify homepage must be indexable and include the expected ownership tag');
    } else {
      verifyMetaCount += 1;
    }
  } else if (adsAccountVal !== null) {
    if (isNoIndex || PROTECTED_ROUTE_RE.some((re) => re.test(r))) protectedVerifyMetaCount += 1;
    addError(`${r}: google-adsense-account is allowed only on the verify homepage`);
  }

  // Trust footer links check on every standard page (except 404 still has BaseLayout footer)
  for (const href of [`${base}about/`, `${base}privacy/`, `${base}terms/`, `${base}contact/`]) {
    if (!html.includes(`href="${href}"`)) {
      addError(`${r}: missing footer/page trust link to ${href}`);
    }
  }

  // Check trust pages for placeholder text & accurate privacy mode text
  if (TRUST_PAGES.includes(r)) {
    for (const bad of ['example.com', '123 Main St', 'privacy@example', 'TODO', 'TBD']) {
      if (html.includes(bad)) addError(`${r}: contains placeholder text "${bad}"`);
    }
    if (r === 'privacy/index.html') {
      if (mode === 'off' && !html.includes('Advertising is currently disabled')) {
        addError('privacy/index.html does not disclose disabled mode accurately');
      }
      if (mode === 'mock' && !html.includes('Local visual-preview mode only')) {
        addError('privacy/index.html does not disclose mock mode accurately');
      }
      if (mode === 'verify' && !html.includes('Ownership-verification-only build')) {
        addError('privacy/index.html does not disclose verify mode accurately');
      }
    }
  }
}

if (mode === 'verify' && verifyMetaCount !== 1) addError('verify build requires one homepage ownership tag');
if (mode === 'mock') {
  for (const route of approvedSlots.keys()) {
    if (!renderedReviews.has(route)) addError(`${route}: reviewed slot missing; check that the route and its source review are current`);
  }
}

const summary = {
  mode,
  base,
  dist: path.relative(process.cwd(), distDir) || '.',
  htmlPages: htmlFiles.length,
  adSlotPages,
  totalAdSlots,
  verifyMetaCount,
  protectedVerifyMetaCount,
  adsTxtExists: fs.existsSync(adsTxtPath),
  errorsCount: errors.length,
};

if (reportPath) {
  const fullReportPath = path.resolve(siteRoot, reportPath);
  fs.mkdirSync(path.dirname(fullReportPath), { recursive: true });
  fs.writeFileSync(fullReportPath, JSON.stringify({ summary, errors }, null, 2) + '\n');
}

console.log(JSON.stringify(summary, null, 2));
if (errors.length > 0) {
  for (const err of errors.slice(0, 100)) console.error(`FAIL ${err}`);
  process.exit(1);
}
console.log('adsense-audit: PASS');
