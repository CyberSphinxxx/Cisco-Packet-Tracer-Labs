#!/usr/bin/env node
/**
 * Read-only post-deploy production HTTP smoke verification.
 * Checks status codes, canonical tags, robots directives, sitemap, 404 handling,
 * and legacy domain 301 redirect without mutating anything or using credentials.
 *
 * Usage: node scripts/seo-smoke.mjs [--origin https://netwaypoint.com] [--legacy https://itnetworking.pages.dev,https://cisco-packet-tracer-labs.pages.dev] [--timeout 8000]
 */
const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? dflt : args[i + 1];
};

const origin = new URL(opt('origin', 'https://netwaypoint.com')).origin;
const legacyList = opt('legacy', 'https://itnetworking.pages.dev,https://cisco-packet-tracer-labs.pages.dev')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const timeoutMs = Number(opt('timeout', '8000'));

async function checkUrl(url, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: opts.redirect ?? 'manual',
      signal: ctrl.signal,
      headers: {
        Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
        'Accept-Encoding': 'br, gzip',
      },
    });
    const body = await res.text();
    return { ok: true, status: res.status, headers: res.headers, body };
  } catch (err) {
    return { ok: false, error: String(err) };
  } finally {
    clearTimeout(timer);
  }
}

const checks = [
  { path: '/', expectStatus: 200, expectIndexable: true },
  { path: '/contact/', expectStatus: 200, expectIndexable: true },
  { path: '/tools/', expectStatus: 200, expectIndexable: true },
  { path: '/tools/ipv4-subnet-calculator/', expectStatus: 200, expectIndexable: true },
  { path: '/practice/', expectStatus: 200, expectIndexable: true },
  { path: '/practice/ccna/', expectStatus: 200, expectIndexable: true },
  { path: '/labs/', expectStatus: 200, expectIndexable: true },
  { path: '/labs/network-services/email-dns-mx-smtp-pop3-services/', expectStatus: 200, expectIndexable: true },
  { path: '/labs/network-services/snmp-monitoring-and-event-observation/', expectStatus: 200, expectIndexable: true },
  { path: '/labs/network-security/dynamic-arp-inspection-and-spoofing-defense/', expectStatus: 200, expectIndexable: true },
  { path: '/topics/subnetting/', expectStatus: 200, expectIndexable: true },
  { path: '/references/ipv4-subnet-mask-cheat-sheet/', expectStatus: 200, expectIndexable: true },
  { path: '/404', expectStatus: 200, expectIndexable: false },
  { path: '/nonexistent-seo-smoke-404/', expectStatus: 404, expectIndexable: false },
];

const failures = [];
for (const c of checks) {
  const target = `${origin}${c.path}`;
  const r = await checkUrl(target);
  if (!r.ok) {
    failures.push(`${target}: request failed (${r.error})`);
    continue;
  }
  if (r.status !== c.expectStatus) {
    failures.push(`${target}: expected HTTP ${c.expectStatus}, got ${r.status}`);
    continue;
  }
  const cache = (r.headers.get('cache-control') ?? '').toLowerCase().split(',').map((v) => v.trim());
  const expectedDirective = c.expectStatus === 404 ? 'no-store' : 'must-revalidate';
  if (!cache.includes(expectedDirective)) {
    failures.push(`${target}: missing ${expectedDirective} on HTML`);
  }
  if (/<script\b[^>]*(?:static\.cloudflareinsights\.com\/beacon|data-cf-beacon)/i.test(r.body)) {
    failures.push(`${target}: Cloudflare analytics beacon present`);
  }
  const encoding = r.headers.get('content-encoding') ?? 'identity';
  if (cache.includes('no-transform') || !/^(br|gzip)$/i.test(encoding)) {
    failures.push(`${target}: expected compressed HTML, got ${encoding} (cache-control: ${cache.join(', ')})`);
  }
  if (!/<a\b[^>]*\shref=["']mailto:/i.test(r.body) || r.body.includes('/cdn-cgi/l/email-protection')) {
    failures.push(`${target}: expected public contacts and lab addresses to work without JavaScript`);
  }
  const robots = /<meta[^>]+name=["']robots["'][^>]*content=["']([^"']+)["']/i.exec(r.body)?.[1] ?? '';
  const canonical = /<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i.exec(r.body)?.[1] ?? null;
  if (c.expectIndexable) {
    if (!robots || robots.includes('noindex')) failures.push(`${target}: expected indexable robots, got "${robots}"`);
    if (canonical !== target) failures.push(`${target}: canonical "${canonical}" !== "${target}"`);
  } else {
    if (!robots.includes('noindex')) failures.push(`${target}: expected noindex on 404, got "${robots}"`);
  }
  console.log(`${r.status} ${target} (robots="${robots}", encoding=${encoding})`);
}

const robotsRes = await checkUrl(`${origin}/robots.txt`);
if (!robotsRes.ok || robotsRes.status !== 200 || !robotsRes.body.includes(`Sitemap: ${origin}/sitemap.xml`)) {
  failures.push(`${origin}/robots.txt missing expected Sitemap directive`);
}

const sitemapRes = await checkUrl(`${origin}/sitemap.xml`);
if (!sitemapRes.ok || sitemapRes.status !== 200 || !sitemapRes.body.includes('<urlset')) {
  failures.push(`${origin}/sitemap.xml missing or invalid`);
}

for (const legacy of legacyList) {
  const legacyOrigin = new URL(legacy).origin;
  const legRes = await checkUrl(`${legacyOrigin}/tools/ipv4-subnet-calculator/`);
  if (!legRes.ok || legRes.status !== 301 || legRes.headers.get('location') !== `${origin}/tools/ipv4-subnet-calculator/`) {
    failures.push(`Legacy redirect check failed for ${legacyOrigin}: status=${legRes.status}, location=${legRes.headers?.get('location')}`);
  } else {
    console.log(`301 ${legacyOrigin}/tools/ipv4-subnet-calculator/ -> ${legRes.headers.get('location')}`);
  }
}

if (failures.length) {
  for (const f of failures) console.error(`FAIL ${f}`);
  process.exitCode = 1;
} else {
  console.log('seo-smoke: PASS');
}
