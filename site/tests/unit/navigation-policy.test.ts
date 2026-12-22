import { describe, expect, it } from 'vitest';
import { buildSpeculationRules } from '../../src/lib/navigation/headers-policy.mjs';
import {
  classifyPath,
  evaluateAnchorEligibility,
  normalizeBase,
} from '../../src/lib/navigation/policy-core.mjs';
import { matchHeadersForPath, parseCloudflareHeaders } from '../../scripts/perf-server.mjs';

describe('navigation policy', () => {
  it('normalizes base paths consistently', () => {
    expect(normalizeBase(undefined)).toBe('/');
    expect(normalizeBase('')).toBe('/');
    expect(normalizeBase('/preview')).toBe('/preview/');
    expect(normalizeBase('preview/')).toBe('/preview/');
  });

  it('classifies protected, asset, prefetch-only, and prerender-eligible routes', () => {
    expect(classifyPath('/practice/session/')).toBe('protected');
    expect(classifyPath('/practice/results/')).toBe('protected');
    expect(classifyPath('/practice/progress/')).toBe('protected');
    expect(classifyPath('/sandbox/')).toBe('protected');
    expect(classifyPath('/design-studio/')).toBe('protected');
    expect(classifyPath('/practice/sw.js')).toBe('protected');
    expect(classifyPath('/practice/data/ccna-v1-1-domain-1.json')).toBe('protected');
    expect(classifyPath('/practice/catalog.json')).toBe('protected');
    expect(classifyPath('/tools/password-generator/')).toBe('protected');
    expect(classifyPath('/search/')).toBe('protected');
    expect(classifyPath('/pagefind/pagefind.js')).toBe('protected');
    expect(classifyPath('/search-index.json')).toBe('protected');
    expect(classifyPath('/404/')).toBe('protected');

    expect(classifyPath('/labs/routing/dual-stack-static-routing/assets/starter.pkt')).toBe('asset');
    expect(classifyPath('/_astro/style.abc123.css')).toBe('asset');

    expect(classifyPath('/network-explorer/')).toBe('prefetch-only');
    expect(classifyPath('/labs/')).toBe('prefetch-only');
    expect(classifyPath('/practice/')).toBe('prefetch-only');
    expect(classifyPath('/practice/ccna/')).toBe('prefetch-only');
    expect(classifyPath('/practice/ccna/v1-1/')).toBe('prefetch-only');
    expect(classifyPath('/practice/sets/ccna-v1-1-domain-1/')).toBe('prefetch-only');

    expect(classifyPath('/')).toBe('prerender-eligible');
    expect(classifyPath('/tools/')).toBe('prerender-eligible');
    expect(classifyPath('/tools/ipv4-subnet-calculator/')).toBe('prerender-eligible');
    expect(classifyPath('/labs/network-fundamentals/ios-navigation-and-initial-config/')).toBe('prerender-eligible');
    expect(classifyPath('/docs/binary-subnet-math/')).toBe('prerender-eligible');
    expect(classifyPath('/privacy/')).toBe('prerender-eligible');

    expect(classifyPath('/tools/', '/preview/')).toBe('outside-base');
    expect(classifyPath('/preview/tools/', '/preview/')).toBe('prerender-eligible');
    expect(classifyPath('/preview/practice/session/', '/preview/')).toBe('protected');
  });

  it('rejects unsafe, query, external, download, same-doc, and opt-out anchors', () => {
    const origin = 'https://netwaypoint.com';
    const currentHref = `${origin}/tools/`;

    const check = (overrides: Record<string, unknown>) =>
      evaluateAnchorEligibility({ href: '/tools/ipv4-subnet-calculator/', currentHref, origin, base: '/', ...overrides });

    expect(check({})).toEqual({
      eligible: true,
      mode: 'prerender',
      normalizedUrl: `${origin}/tools/ipv4-subnet-calculator/`,
      reason: 'prerender-eligible',
    });

    expect(check({ href: '/practice/' })).toEqual({
      eligible: true,
      mode: 'prefetch',
      normalizedUrl: `${origin}/practice/`,
      reason: 'prefetch-only-route',
    });

    expect(check({ noPrerender: true }).mode).toBe('prefetch');
    expect(check({ noPrefetch: true }).eligible).toBe(false);
    expect(check({ noSpeculation: true }).eligible).toBe(false);
    expect(check({ astroReload: true }).eligible).toBe(false);
    expect(check({ download: true }).eligible).toBe(false);
    expect(check({ target: '_blank' }).eligible).toBe(false);
    expect(check({ target: '_self' }).eligible).toBe(true);
    expect(check({ rel: 'noopener external' }).eligible).toBe(false);

    expect(check({ href: '/tools/?category=ipv4' }).eligible).toBe(false);
    expect(check({ href: '/search/?q=ospf' }).eligible).toBe(false);
    expect(check({ href: '/practice/session/?attempt=123' }).eligible).toBe(false);
    expect(check({ href: '/practice/session/' }).eligible).toBe(false);
    expect(check({ href: '/tools/password-generator/' }).eligible).toBe(false);
    expect(check({ href: '#section-1' }).eligible).toBe(false);
    expect(check({ href: '/docs/binary-subnet-math/#binary-to-decimal' })).toEqual({
      eligible: true,
      mode: 'prerender',
      normalizedUrl: `${origin}/docs/binary-subnet-math/`,
      reason: 'prerender-eligible',
    });
    expect(check({ href: 'https://example.com/tools/' }).eligible).toBe(false);
    expect(check({ href: 'javascript:alert(1)' }).eligible).toBe(false);
    expect(check({ href: 'http://[::1' }).eligible).toBe(false);
    expect(check({ href: '/labs/x/starter.pkt' }).eligible).toBe(false);
    expect(check({ href: '/tools/ipv4-subnet-calculator/', base: '/preview/' }).eligible).toBe(false);
    expect(
      evaluateAnchorEligibility({
        href: '/preview/tools/ipv4-subnet-calculator/',
        currentHref: `${origin}/preview/tools/`,
        origin,
        base: '/preview/',
      }).mode,
    ).toBe('prerender');
  });

  it('builds Speculation Rules excluding protected routes and queries for root and sub-base', () => {
    const rules = buildSpeculationRules('/preview/');
    expect(rules.prerender[0].where.and[0]).toEqual({ href_matches: '/preview/*' });
    const prerenderNot = (rules.prerender[0].where.and[1] as { not: { href_matches: string[] } }).not.href_matches;
    expect(prerenderNot).toContain('/preview/practice/session/*');
    expect(prerenderNot).toContain('/preview/practice/*');
    expect(prerenderNot).toContain('/preview/tools/password-generator/*');
    const prefetchNot = (rules.prefetch[0].where.and[1] as { not: { href_matches: string[] } }).not.href_matches;
    expect(prefetchNot).toContain('/preview/practice/session/*');
    const prerenderSel = (rules.prerender[0].where.and[2] as { not: { selector_matches: string } }).not.selector_matches;
    expect(prerenderSel).toContain('[href*="?"]');
    expect(rules.prefetch[0].eagerness).toBe('moderate');
  });

  it('detaches Speculation-Rules header on protected routes via Cloudflare _headers syntax', () => {
    const raw = `
/:a/:b/
  Cache-Control: public, max-age=0, must-revalidate
  Speculation-Rules: "/speculation-rules.json"

/practice/session/
  ! Speculation-Rules

/tools/password-generator/
  ! Speculation-Rules
`;
    const parsed = parseCloudflareHeaders(raw);
    const pub = matchHeadersForPath(parsed, '/tools/ipv4-subnet-calculator/') as Record<string, string | undefined>;
    expect(pub['Speculation-Rules']).toBe('"/speculation-rules.json"');

    const sess = matchHeadersForPath(parsed, '/practice/session/') as Record<string, string | undefined>;
    expect(sess['Speculation-Rules']).toBeUndefined();
    expect(sess['Cache-Control']).toBe('public, max-age=0, must-revalidate');

    const pw = matchHeadersForPath(parsed, '/tools/password-generator/') as Record<string, string | undefined>;
    expect(pw['Speculation-Rules']).toBeUndefined();
  });
});
