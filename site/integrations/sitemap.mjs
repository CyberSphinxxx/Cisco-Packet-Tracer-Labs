// @ts-check
/**
 * Sitemap integration. Writes dist/sitemap.xml only when a production origin
 * is configured and indexing is allowed (same policy as robots.txt).
 * Derives membership by inspecting the actual emitted HTML files (robots meta
 * and canonical link) rather than pathname regexes, so noindex/404/private
 * pages are never listed and every indexable canonical appears once.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** @param {string} dir @returns {string[]} */
const walkHtml = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walkHtml(full) : entry.name.endsWith('.html') ? [full] : [];
  });

/** @param {string} s @returns {string} */
const xmlEscape = (s) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

/** @param {string} tag @param {string} attr @returns {string | null} */
const parseAttr = (tag, attr) => {
  const m = new RegExp(`\\b${attr}=(["'])([^"']*)\\1`, 'i').exec(tag);
  return m ? m[2].replace(/&#x26;|&amp;/g, '&').trim() : null;
};

/** @param {{ indexable: () => boolean }} opts @returns {import('astro').AstroIntegration} */
export default function sitemap(opts) {
  /** @type {URL | undefined} */
  let site;
  let base = '/';
  return {
    name: 'ptl-sitemap',
    hooks: {
      'astro:config:done': ({ config }) => {
        site = config.site ? new URL(config.site) : undefined;
        base = config.base || '/';
      },
      'astro:build:done': ({ dir, logger }) => {
        const outDir = fileURLToPath(dir);
        const sitemapFile = path.join(outDir, 'sitemap.xml');
        if (!site || !opts.indexable()) {
          if (fs.existsSync(sitemapFile)) fs.rmSync(sitemapFile);
          logger.info('sitemap skipped (no production origin or indexing disabled)');
          return;
        }
        const normalizedBase = base.endsWith('/') ? base : `${base}/`;
        const expectedPrefix = `${site.origin}${normalizedBase}`;

        /** @type {Map<string, string | null>} */
        const entries = new Map();
        for (const file of walkHtml(outDir)) {
          const rel = path.relative(outDir, file).split(path.sep).join('/');
          if (rel === '404.html' || rel.endsWith('/404/index.html')) continue;
          const html = fs.readFileSync(file, 'utf8');
          const robotsTag = html.match(/<meta\b[^>]*\bname=(["'])robots\1[^>]*>/i)?.[0] ?? '';
          const robots = parseAttr(robotsTag, 'content') ?? '';
          if (/\bnoindex\b/i.test(robots)) continue;

          const canonicalTag = html.match(/<link\b[^>]*\brel=(["'])canonical\1[^>]*>/i)?.[0] ?? '';
          const canonical = parseAttr(canonicalTag, 'href');
          if (!canonical || !canonical.startsWith(expectedPrefix)) continue;
          if (canonical.includes('?') || canonical.includes('#')) continue;

          const modTag = html.match(/<meta\b[^>]*\bproperty=(["'])article:modified_time\1[^>]*>/i)?.[0] ?? '';
          const lastmod = parseAttr(modTag, 'content');
          const validLastmod = lastmod && /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? lastmod : null;

          if (!entries.has(canonical)) entries.set(canonical, validLastmod);
        }

        const sorted = [...entries.entries()].sort((a, b) => a[0].localeCompare(b[0]));
        const xml =
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          sorted
            .map(([loc, lastmod]) =>
              lastmod
                ? `  <url><loc>${xmlEscape(loc)}</loc><lastmod>${xmlEscape(lastmod)}</lastmod></url>`
                : `  <url><loc>${xmlEscape(loc)}</loc></url>`,
            )
            .join('\n') +
          '\n</urlset>\n';
        fs.writeFileSync(sitemapFile, xml, 'utf8');
        logger.info(`sitemap.xml written with ${sorted.length} URLs (${outDir})`);
      },
    },
  };
}
