#!/usr/bin/env node
/**
 * Inventory built site/dist assets (CSS, JS, fonts, images, JSON, HTML) with
 * raw, gzip-9, and brotli-11 local compressed size estimates, and analyze
 * per-route referenced stylesheets, preloads, and module scripts.
 *
 * Usage:
 *   node scripts/perf-assets.mjs [--dist dist] [--out ../.local-state/performance/raw/assets.json]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? dflt : args[i + 1];
};

const distDir = path.resolve(siteRoot, opt('dist', 'dist'));
const outPath = opt('out', path.resolve(siteRoot, '../.local-state/performance/raw/assets.json'));

if (!fs.existsSync(distDir)) {
  console.error(`perf-assets: dist directory not found: ${distDir}`);
  process.exit(1);
}

const walk = (d) =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)],
  );

const relPath = (p) => path.relative(distDir, p).split(path.sep).join('/');

function categorize(rel) {
  const ext = path.extname(rel).toLowerCase();
  if (ext === '.css') return 'css';
  if (ext === '.js' || ext === '.mjs') return 'js';
  if (ext === '.woff2' || ext === '.woff' || ext === '.ttf') return 'fonts';
  if (ext === '.png' || ext === '.jpg' || ext === '.jpeg' || ext === '.webp' || ext === '.svg') return 'images';
  if (ext === '.json') return 'json';
  if (ext === '.html') return 'html';
  return 'other';
}

function measureFile(absPath, rel) {
  const buf = fs.readFileSync(absPath);
  const rawBytes = buf.length;
  const gzipBytes = zlib.gzipSync(buf, { level: 9 }).length;
  const brotliBytes = zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } }).length;
  return {
    path: `/${rel}`,
    category: categorize(rel),
    rawBytes,
    gzipBytes,
    brotliBytes,
  };
}

const allFiles = walk(distDir);
const measured = allFiles.map((f) => measureFile(f, relPath(f)));
const byPath = new Map(measured.map((m) => [m.path, m]));

const totalsByCategory = {};
for (const m of measured) {
  if (!totalsByCategory[m.category]) {
    totalsByCategory[m.category] = { count: 0, rawBytes: 0, gzipBytes: 0, brotliBytes: 0 };
  }
  totalsByCategory[m.category].count += 1;
  totalsByCategory[m.category].rawBytes += m.rawBytes;
  totalsByCategory[m.category].gzipBytes += m.gzipBytes;
  totalsByCategory[m.category].brotliBytes += m.brotliBytes;
}

const representativeRoutes = [
  '/',
  '/tools/',
  '/tools/ipv4-subnet-calculator/',
  '/tools/vlsm-calculator/',
  '/tools/cisco-acl-generator/',
  '/tools/ipv6-cidr-calculator/',
  '/tools/password-generator/',
  '/labs/',
  '/labs/network-fundamentals/ios-navigation-and-initial-config/',
  '/docs/binary-subnet-math/',
  '/network-explorer/',
  '/practice/',
  '/practice/ccna/',
  '/practice/ccna/v1-1/',
  '/practice/sets/ccna-v1-1-domain-1/',
  '/practice/session/',
  '/practice/progress/',
  '/topics/subnetting/',
  '/privacy/',
];

function extractAttr(tag, attr) {
  const re = new RegExp(`\\b${attr}=["']([^"']+)["']`, 'i');
  return re.exec(tag)?.[1] ?? null;
}

function analyzeRoute(route) {
  const relHtml = route === '/' ? 'index.html' : `${route.replace(/^\/|\/$/g, '')}/index.html`;
  const absHtml = path.join(distDir, relHtml);
  if (!fs.existsSync(absHtml)) return { route, missing: true };

  const html = fs.readFileSync(absHtml, 'utf8');
  const htmlMetrics = byPath.get(`/${relHtml}`);

  const stylesheets = [];
  const fontPreloads = [];
  const modulePreloads = [];
  const scripts = [];

  for (const m of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = m[0];
    const rel = extractAttr(tag, 'rel');
    const href = extractAttr(tag, 'href');
    const asAttr = extractAttr(tag, 'as');
    if (!href || !rel) continue;
    if (rel === 'stylesheet') stylesheets.push(href);
    else if (rel === 'preload' && asAttr === 'font') fontPreloads.push(href);
    else if (rel === 'modulepreload') modulePreloads.push(href);
  }

  for (const m of html.matchAll(/<script\b[^>]*>/gi)) {
    const tag = m[0];
    const src = extractAttr(tag, 'src');
    if (src) scripts.push(src);
  }

  const uniqueAssets = [...new Set([...stylesheets, ...fontPreloads, ...modulePreloads, ...scripts])];
  const assetDetails = uniqueAssets.map((u) => {
    const clean = u.split('?')[0];
    return byPath.get(clean) ?? { path: clean, category: 'missing', rawBytes: 0, gzipBytes: 0, brotliBytes: 0 };
  });

  const sumBy = (list, field) => list.reduce((acc, x) => acc + (x[field] ?? 0), 0);
  const cssAssets = assetDetails.filter((a) => a.category === 'css');
  const jsAssets = assetDetails.filter((a) => a.category === 'js');
  const fontAssets = assetDetails.filter((a) => a.category === 'fonts');

  return {
    route,
    html: {
      rawBytes: htmlMetrics?.rawBytes ?? 0,
      gzipBytes: htmlMetrics?.gzipBytes ?? 0,
      brotliBytes: htmlMetrics?.brotliBytes ?? 0,
    },
    stylesheets,
    fontPreloads,
    modulePreloads,
    scripts,
    cssBytes: { raw: sumBy(cssAssets, 'rawBytes'), gzip: sumBy(cssAssets, 'gzipBytes'), brotli: sumBy(cssAssets, 'brotliBytes') },
    jsEntryBytes: { raw: sumBy(jsAssets, 'rawBytes'), gzip: sumBy(jsAssets, 'gzipBytes'), brotli: sumBy(jsAssets, 'brotliBytes') },
    fontPreloadBytes: { raw: sumBy(fontAssets, 'rawBytes'), gzip: sumBy(fontAssets, 'gzipBytes'), brotli: sumBy(fontAssets, 'brotliBytes') },
    initialCriticalBytes: {
      raw: (htmlMetrics?.rawBytes ?? 0) + sumBy(assetDetails, 'rawBytes'),
      gzip: (htmlMetrics?.gzipBytes ?? 0) + sumBy(assetDetails, 'gzipBytes'),
      brotli: (htmlMetrics?.brotliBytes ?? 0) + sumBy(assetDetails, 'brotliBytes'),
    },
  };
}

const routeBreakdown = representativeRoutes.map(analyzeRoute);
const cssFiles = measured.filter((m) => m.category === 'css').sort((a, b) => b.rawBytes - a.rawBytes);
const jsFiles = measured.filter((m) => m.category === 'js').sort((a, b) => b.rawBytes - a.rawBytes);
const fontFiles = measured.filter((m) => m.category === 'fonts').sort((a, b) => b.rawBytes - a.rawBytes);

const report = {
  generatedAt: new Date().toISOString(),
  distDir: path.relative(siteRoot, distDir) || '.',
  localCompressedEstimate: true,
  note: 'gzip (level 9) and brotli (quality 11) are local static estimates, not Cloudflare edge transfer telemetry.',
  totalFiles: measured.length,
  totalsByCategory,
  cssFiles,
  jsFiles,
  fontFiles,
  routeBreakdown,
};

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(report, null, 2));

console.log(`perf-assets: scanned ${measured.length} files in ${distDir}`);
console.log('Category totals (raw / gzip / brotli):');
for (const [cat, t] of Object.entries(totalsByCategory).sort()) {
  console.log(`  ${cat.padEnd(8)} count=${String(t.count).padStart(4)}  raw=${String(t.rawBytes).padStart(9)}  gz=${String(t.gzipBytes).padStart(8)}  br=${String(t.brotliBytes).padStart(8)}`);
}
console.log('\nLargest CSS files:');
for (const f of cssFiles.slice(0, 10)) console.log(`  ${f.path} raw=${f.rawBytes} gz=${f.gzipBytes} br=${f.brotliBytes}`);
console.log('\nLargest JS files:');
for (const f of jsFiles.slice(0, 15)) console.log(`  ${f.path} raw=${f.rawBytes} gz=${f.gzipBytes} br=${f.brotliBytes}`);
console.log('\nRepresentative routes (HTML + critical CSS/JS/font-preload brotli est):');
for (const r of routeBreakdown) {
  if (r.missing) {
    console.log(`  ${r.route}: MISSING`);
  } else {
    console.log(`  ${r.route.padEnd(56)} htmlBr=${String(r.html.brotliBytes).padStart(6)} cssBr=${String(r.cssBytes.brotli).padStart(6)} jsEntryBr=${String(r.jsEntryBytes.brotli).padStart(6)} totalBr=${String(r.initialCriticalBytes.brotli).padStart(6)}`);
  }
}
console.log(`\nWrote ${outPath}`);
