#!/usr/bin/env node
/**
 * Post-build audit of site/dist. Independent of the site's own code: expected
 * routes are derived directly from the canonical repository files.
 *
 * Checks:
 *  1. every lab folder, the capstone, each learning path and doc has a page;
 *  2. every internal href/src in every HTML page resolves to a built file,
 *     and every #fragment exists as an id in the target page;
 *  3. every lab and project page links its starter and completed .pkt, and those files
 *     are byte-identical to the canonical source (and to the baseline hashes
 *     when site/tests/fixtures/baseline-checksums.json is present);
 *  4. the output contains nothing private or unexpected (agent state,
 *     Markdown sources, .pka, scratch/download folders, env files).
 *
 * Usage: node scripts/check-dist.mjs [--dist dist] [--base /]
 * Exit code 0 = all checks pass, 1 = failures (listed).
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? dflt : args[i + 1];
};
const siteRoot = fileURLToPath(new URL('..', import.meta.url));
const repoRoot = path.resolve(process.env.PTL_REPO_ROOT ?? path.join(siteRoot, '..'));
const dist = path.resolve(siteRoot, opt('dist', 'dist'));
const base = (opt('base', process.env.PTL_BASE ?? '/') || '/').replace(/\/?$/, '/');

const failures = [];
const fail = (msg) => failures.push(msg);
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const walk = (d) =>
  fs.existsSync(d)
    ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]))
    : [];

if (!fs.existsSync(dist)) {
  console.error(`dist folder not found: ${dist} (run npm run build first)`);
  process.exit(1);
}

const files = walk(dist);
const rel = (p) => path.relative(dist, p).split(path.sep).join('/');
const htmlFiles = files.filter((f) => f.endsWith('.html'));

// ---- 1. expected pages from canonical sources --------------------------------
const dirs = (p) => (fs.existsSync(p) ? fs.readdirSync(p, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name) : []);
const expected = [];
const labs = [];
for (const category of dirs(path.join(repoRoot, 'labs'))) {
  for (const slug of dirs(path.join(repoRoot, 'labs', category))) {
    const metaPath = path.join(repoRoot, 'labs', category, slug, 'metadata.json');
    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
    if (meta.status?.documentation === 'draft' || meta.source?.type === 'external_reference') continue;
    labs.push({ category, slug, meta });
    expected.push(`labs/${category}/${slug}/index.html`);
  }
}
const projects = dirs(path.join(repoRoot, 'projects')).filter(
  slug => fs.existsSync(path.join(repoRoot, 'projects', slug, 'README.md')),
);
for (const p of projects) {
  expected.push(`projects/${p}/index.html`);
}
expected.push('projects/index.html', 'rss.xml');
for (const f of fs.readdirSync(path.join(repoRoot, 'learning-paths')).filter((f) => f.endsWith('.md'))) {
  expected.push(`learning-paths/${f.replace(/\.md$/, '')}/index.html`);
}
for (const f of fs.readdirSync(path.join(repoRoot, 'docs')).filter((f) => f.endsWith('.md'))) {
  expected.push(`docs/${f.replace(/\.md$/, '')}/index.html`);
}
expected.push('about/index.html', 'privacy/index.html', 'terms/index.html', 'contact/index.html', 'help/index.html');
expected.push('tools/index.html');
expected.push('sandbox/index.html');
expected.push('design-studio/index.html');
const registrySrc = fs.readFileSync(path.join(siteRoot, 'src/lib/tools/registry.ts'), 'utf8');
for (const m of registrySrc.matchAll(/slug:\s*'([a-z0-9-]+)'/g)) {
  expected.push(`tools/${m[1]}/index.html`);
}
for (const sub of ['', 'ccna', 'ccna/v1-1', 'ccna/v2-0', 'courses', 'topics', 'skills', 'troubleshooting', 'session', 'results', 'progress']) {
  expected.push(sub ? `practice/${sub}/index.html` : 'practice/index.html');
}
expected.push('practice/catalog.json');
expected.push('practice/sw.js');
const practiceDir = path.join(siteRoot, 'src/content/practice/sets');
if (fs.existsSync(practiceDir)) {
  for (const f of fs.readdirSync(practiceDir).filter((n) => n.endsWith('.json'))) {
    const data = JSON.parse(fs.readFileSync(path.join(practiceDir, f), 'utf8'));
    if (data.status === 'published' && data.slug) {
      expected.push(`practice/sets/${data.slug}/index.html`);
      expected.push(`practice/data/${data.slug}.json`);
    }
  }
}
expected.push('topics/index.html');
const topicsSrc = fs.readFileSync(path.join(siteRoot, 'src/lib/seo/topics-data.ts'), 'utf8');
for (const m of topicsSrc.matchAll(/slug:\s*'([a-z0-9-]+)'/g)) {
  expected.push(`topics/${m[1]}/index.html`);
}
expected.push('references/index.html');
const refsSrc = fs.readFileSync(path.join(siteRoot, 'src/lib/seo/references-data.ts'), 'utf8');
for (const m of refsSrc.matchAll(/^\s{4}slug:\s*'([a-z0-9-]+)'/gm)) {
  expected.push(`references/${m[1]}/index.html`);
}
expected.push('commands/index.html');
const cmdsSrc = fs.readFileSync(path.join(siteRoot, 'src/lib/seo/commands-data.ts'), 'utf8');
for (const m of cmdsSrc.matchAll(/^\s{4}slug:\s*'([a-z0-9-]+)'/gm)) {
  expected.push(`commands/${m[1]}/index.html`);
}
expected.push('troubleshoot/index.html');
const tsSrc = fs.readFileSync(path.join(siteRoot, 'src/lib/seo/troubleshoot-data.ts'), 'utf8');
for (const m of tsSrc.matchAll(/^\s{4}slug:\s*'([a-z0-9-]+)'/gm)) {
  expected.push(`troubleshoot/${m[1]}/index.html`);
}
expected.push('certifications/index.html', 'glossary/index.html');
const certSrc = fs.readFileSync(path.join(siteRoot, 'src/lib/seo/certifications-data.ts'), 'utf8');
for (const m of certSrc.matchAll(/^\s{4}slug:\s*'([a-z0-9-]+)'/gm)) {
  expected.push(`certifications/${m[1]}/index.html`);
}
// Astro writes output to dist/ itself; the base path only prefixes URLs.
const inDist = (r) => path.join(dist, ...r.split('/'));
for (const e of expected) if (!fs.existsSync(inDist(e))) fail(`missing page for canonical source: /${e.replace(/index\.html$/, '')}`);

// ---- 2. internal links and fragments -------------------------------------------
const idCache = new Map();
const idsOf = (file) => {
  if (!idCache.has(file)) {
    const html = fs.readFileSync(file, 'utf8');
    idCache.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  }
  return idCache.get(file);
};
const targetFile = (urlPath) => {
  if (!urlPath.startsWith(base)) return null;
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath.slice(base.length));
  } catch {
    return undefined;
  }
  const p = path.join(dist, ...decoded.split('/').filter(Boolean));
  if (urlPath.endsWith('/')) return path.join(p, 'index.html');
  return p;
};

const github = (process.env.PTL_REPO_URL ?? 'https://github.com/CyberSphinxxx/Cisco-Packet-Tracer-Labs').replace(/\/+$/, '');
const ref = process.env.PTL_SOURCE_REF ?? process.env.CF_PAGES_COMMIT_SHA ?? process.env.GITHUB_SHA ?? 'main';
const sourceFiles = new Set();

// A successful HTML build can still point readers to missing evidence on a different revision.
function verifySource(raw, page) {
  const key = decodeURIComponent(raw.split(/[?#]/)[0].slice(github.length + 1));
  if (sourceFiles.has(key)) return;
  sourceFiles.add(key);
  const [kind] = key.split('/');
  const prefix = kind + '/' + ref + '/';
  if (!key.startsWith(prefix)) {
    fail(page + ': unexpected GitHub revision in ' + raw + ' (expected ' + ref + ')');
    return;
  }
  const name = key.slice(prefix.length);
  const target = path.resolve(repoRoot, name);
  if (!target.startsWith(repoRoot + path.sep) || !fs.existsSync(target) ||
      (kind === 'blob' && !fs.statSync(target).isFile())) {
    fail(page + ': GitHub source is missing from this checkout: ' + name);
  }
}

let linkCount = 0;
let fragmentCount = 0;
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const page = rel(file);
  for (const m of html.matchAll(/\s(href|src)="([^"]*)"/g)) {
    const raw = m[2].replace(/&#x26;|&amp;/g, '&');
    if (raw.startsWith(github + '/blob/') || raw.startsWith(github + '/tree/')) verifySource(raw, page);
    if (/^(https?:|mailto:|data:image\/svg\+xml)/.test(raw)) continue;
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) {
      fail(`${page}: disallowed URL scheme in ${m[1]}="${raw}"`);
      continue;
    }
    linkCount += 1;
    const [pathPart, fragment] = raw.split('#');
    let target = file;
    if (pathPart) {
      if (!pathPart.startsWith('/')) {
        fail(`${page}: relative URL "${raw}" (all internal URLs must be root-relative)`);
        continue;
      }
      const t = targetFile(pathPart.split('?')[0]);
      if (t === null) {
        fail(`${page}: URL outside base ${base}: ${raw}`);
        continue;
      }
      if (!t || !fs.existsSync(t)) {
        fail(`${page}: broken internal link ${raw}`);
        continue;
      }
      target = t;
    }
    if (fragment && target.endsWith('.html')) {
      fragmentCount += 1;
      if (!idsOf(target).has(decodeURIComponent(fragment))) fail(`${page}: missing fragment #${fragment} in ${rel(target)}`);
    }
  }
}

// ---- 3. downloads are linked and byte-identical ------------------------------------
const baselinePath = path.join(siteRoot, 'tests/fixtures/baseline-checksums.json');
const baseline = fs.existsSync(baselinePath) ? JSON.parse(fs.readFileSync(baselinePath, 'utf8')).files : {};
let downloadCount = 0;
const activities = [
  ...labs.map(({ category, slug, meta }) => ({ folder: `labs/${category}/${slug}`, assets: meta.assets })),
  ...projects.map(slug => ({
    folder: `projects/${slug}`,
    assets: { starter: 'assets/starter.pkt', completed: 'assets/completed.pkt', topology: 'assets/topology.png' },
  })),
];
for (const { folder, assets } of activities) {
  const page = inDist(`${folder}/index.html`);
  if (!fs.existsSync(page)) continue;
  const html = fs.readFileSync(page, 'utf8');
  for (const role of ['starter', 'completed', 'topology']) {
    const asset = assets?.[role];
    if (!asset) continue;
    const repoRel = `${folder}/${asset}`;
    const url = `${base}${repoRel}`;
    if (role !== 'topology' && !html.includes(`href="${url}"`)) fail(`${rel(page)}: no link to ${role} ${url}`);
    const built = inDist(repoRel);
    if (!fs.existsSync(built)) {
      fail(`missing built file ${repoRel}`);
      continue;
    }
    const builtSha = sha(built);
    if (builtSha !== sha(path.join(repoRoot, ...repoRel.split('/')))) fail(`${repoRel}: built bytes differ from source`);
    if (baseline[repoRel] && baseline[repoRel].sha256 !== builtSha) fail(`${repoRel}: differs from baseline checksum`);
    if (fs.statSync(built).size === 0) fail(`${repoRel}: empty file`);
    downloadCount += 1;
  }
}
for (const [repoRel, { sha256 }] of Object.entries(baseline)) {
  const built = inDist(repoRel);
  if (fs.existsSync(built) && sha(built) !== sha256) fail(`${repoRel}: built file differs from baseline checksum`);
}

// ---- 4. inventory: nothing private or unexpected -------------------------------------
const forbidden = [
  [/(^|\/)AI_AGENT_GUIDE(\/|$)/i, 'agent state'],
  [/(^|\/)AUTONOMOUS_LAB_FACTORY(\/|$)/i, 'retired lab factory'],
  [/(^|\/)WEBSITE_AGENT_KIT(\/|$)/i, 'agent kit'],
  [/(^|\/)maintenance(\/|$)/i, 'internal maintenance docs'],
  [/(^|\/)\.local-state(\/|$)/i, 'local generated state'],
  [/^verification(\/|$)/i, 'simulator verification records'],
  [/(^|\/)itnetworking-tools-pack(\/|$)/i, 'tools planning pack'],
  [/(^|\/)itnetworking-practice-center-pack(\/|$)/i, 'practice center planning pack'],
  [/(^|\/)itnetworking-seo-pack(\/|$)/i, 'seo planning pack'],
  [/(^|\/)itnetworking-adsense-pack(\/|$)/i, 'adsense planning pack'],
  [/(^|\/)(PROGRESS|SEO_PROGRESS|ADSENSE_PROGRESS|FINAL_IMPLEMENTATION_REPORT|PRACTICE_CENTER_IMPLEMENTATION_REPORT|SEO_IMPLEMENTATION_REPORT|OWNER_RELEASE_CHECKLIST|AD_SENSE_READINESS_REPORT|ADSENSE_FINAL_AUDIT_REPORT|ADSENSE_OWNER_CHECKLIST)\.md$/i, 'agent report'],
  [/(^|\/)(SEO_ROUTE_INVENTORY|ADSENSE_POLICY_INVENTORY|advertising-inventory|seo-audit-report|seo-manifest)\.json$/i, 'seo or policy report/manifest'],
  [/\.pka$/i, 'Packet Tracer assessment package'],
  [/\.mdx?$/i, 'Markdown source copy'],
  [/(^|\/)(scratch|downloads|private_archive|archive|node_modules)(\/|$)/i, 'non-public folder'],
  [/(^|\/)\.env/i, 'environment file'],
  [/\.(zip|tar|gz|7z|rar|exe|msi|pdf|docx?)$/i, 'unexpected archive/document'],
  [/(^|\/)metadata\.json$/i, 'raw metadata copy'],
];
for (const f of files) {
  const r = rel(f);
  for (const [re, why] of forbidden) if (re.test(r)) fail(`forbidden file in output (${why}): ${r}`);
}
const allHtml = htmlFiles.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
for (const leak of [repoRoot, siteRoot, repoRoot.split(path.sep).join('/')]) {
  if (leak.length > 3 && allHtml.includes(leak)) fail(`absolute build-machine path leaked into HTML: ${leak}`);
}

const summary = {
  dist: path.relative(process.cwd(), dist) || '.',
  base,
  htmlPages: htmlFiles.length,
  files: files.length,
  expectedCanonicalPages: expected.length,
  internalLinksChecked: linkCount,
  sourcePathsChecked: sourceFiles.size,
  fragmentsChecked: fragmentCount,
  downloadsVerified: downloadCount,
  baselineEntries: Object.keys(baseline).length,
  failures: failures.length,
};
console.log(JSON.stringify(summary, null, 2));
if (failures.length) {
  for (const f of failures.slice(0, 200)) console.error(`FAIL ${f}`);
  process.exit(1);
}
console.log('check-dist: PASS');
