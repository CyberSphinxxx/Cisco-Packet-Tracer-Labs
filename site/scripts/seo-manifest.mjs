#!/usr/bin/env node
/**
 * Builds a substantive content hash manifest per indexable canonical URL in dist/
 * (ignoring volatile Vite asset hashes and whitespace differences) and compares
 * against a previous manifest to list added, modified, and deleted public URLs.
 *
 * Usage:
 *   node scripts/seo-manifest.mjs [--dist dist] [--origin https://itnetworking.pages.dev] [--prev ../AI_AGENT_GUIDE/state/seo-manifest.json] [--out ../AI_AGENT_GUIDE/state/seo-manifest.json] [--write]
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function normalizeHtmlForContentHash(html) {
  return html
    .replace(/\/_astro\/[A-Za-z0-9._-]+/g, '/_astro/ASSET')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '<script></script>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function diffManifests(prevEntries, currEntries) {
  const prev = prevEntries ?? {};
  const curr = currEntries ?? {};
  const added = [];
  const modified = [];
  const deleted = [];

  for (const [url, hash] of Object.entries(curr)) {
    if (!(url in prev)) added.push(url);
    else if (prev[url] !== hash) modified.push(url);
  }
  for (const url of Object.keys(prev)) {
    if (!(url in curr)) deleted.push(url);
  }
  added.sort();
  modified.sort();
  deleted.sort();
  return { added, modified, deleted, changed: [...added, ...modified, ...deleted].sort() };
}

export function buildManifestFromDist(distDir, expectedOrigin) {
  const walk = (d) =>
    fs.existsSync(d)
      ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
      : [];

  const origin = new URL(expectedOrigin).origin;
  /** @type {Record<string, string>} */
  const entries = {};
  for (const file of walk(distDir).filter((f) => f.endsWith('.html'))) {
    const html = fs.readFileSync(file, 'utf8');
    const robots = /<meta\b[^>]*\bname=["']robots["'][^>]*\bcontent=["']([^"']+)["']/i.exec(html)?.[1] ?? '';
    if (robots.toLowerCase().includes('noindex')) continue;
    const canonical = /<link\b[^>]*\brel=["']canonical["'][^>]*\bhref=["']([^"']+)["']/i.exec(html)?.[1];
    if (!canonical || !canonical.startsWith(origin)) continue;
    const digest = crypto.createHash('sha256').update(normalizeHtmlForContentHash(html), 'utf8').digest('hex').slice(0, 24);
    entries[canonical] = digest;
  }
  return Object.fromEntries(Object.entries(entries).sort((a, b) => a[0].localeCompare(b[0])));
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isCli) {
  const args = process.argv.slice(2);
  const opt = (name, dflt) => {
    const i = args.indexOf(`--${name}`);
    return i === -1 ? dflt : args[i + 1];
  };
  const writeMode = args.includes('--write');
  const siteRoot = fileURLToPath(new URL('..', import.meta.url));
  const distDir = path.resolve(siteRoot, opt('dist', 'dist'));
  const origin = opt('origin', process.env.PTL_SITE_URL || 'https://itnetworking.pages.dev');
  const prevPath = path.resolve(siteRoot, opt('prev', '../AI_AGENT_GUIDE/state/seo-manifest.json'));
  const outPath = path.resolve(siteRoot, opt('out', '../AI_AGENT_GUIDE/state/seo-manifest.json'));

  const prev = fs.existsSync(prevPath) ? JSON.parse(fs.readFileSync(prevPath, 'utf8')).entries ?? {} : {};
  const curr = buildManifestFromDist(distDir, origin);
  const diff = diffManifests(prev, curr);

  const payload = {
    generatedAt: new Date().toISOString(),
    origin: new URL(origin).origin,
    urlCount: Object.keys(curr).length,
    entries: curr,
  };
  if (writeMode) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(payload, null, 2));
  }
  console.log(
    JSON.stringify(
      {
        origin: payload.origin,
        urlCount: payload.urlCount,
        added: diff.added.length,
        modified: diff.modified.length,
        deleted: diff.deleted.length,
        wroteManifest: writeMode,
        sampleChanged: diff.changed.slice(0, 10),
      },
      null,
      2,
    ),
  );
}
