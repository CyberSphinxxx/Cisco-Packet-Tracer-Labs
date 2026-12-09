import { describe, expect, it } from 'vitest';
import {
  absolute,
  assertProductionSeo,
  formatTitle,
  normalizeCanonicalPath,
  normalizeCanonicalUrl,
  resolvePageMetadata,
  robotsTxt,
  seoPolicy,
  verificationTokens,
} from '../../src/lib/seo';

describe('indexing policy', () => {
  it('is never indexable without a configured production origin (P04)', () => {
    const p = seoPolicy({}, undefined);
    expect(p.indexable).toBe(false);
    expect(robotsTxt(p)).toContain('Disallow: /');
    expect(robotsTxt(p)).not.toContain('Sitemap');
  });

  it('allows indexing for the production branch with an origin and points at the sitemap (P01)', () => {
    const p = seoPolicy({ CF_PAGES_BRANCH: 'main' }, 'https://labs.example.org');
    expect(p.indexable).toBe(true);
    expect(robotsTxt(p)).toBe('User-agent: *\nAllow: /\n\nSitemap: https://labs.example.org/sitemap.xml\n');
  });

  it('keeps Cloudflare preview branches out of search engines (P03)', () => {
    expect(seoPolicy({ CF_PAGES_BRANCH: 'feature/astro-learning-platform' }, 'https://labs.example.org').indexable).toBe(false);
    expect(seoPolicy({ CF_PAGES_BRANCH: 'release', PTL_PRODUCTION_BRANCH: 'release' }, 'https://labs.example.org').indexable).toBe(true);
  });

  it('honours an explicit opt-out (P05)', () => {
    expect(seoPolicy({ PTL_INDEXING: 'false' }, 'https://labs.example.org').indexable).toBe(false);
  });

  it('fails production gate when origin is missing or indexing is disabled (P02)', () => {
    expect(() => assertProductionSeo({ PTL_REQUIRE_PRODUCTION_SEO: 'true' }, undefined)).toThrow(/Production SEO gate failed/);
    expect(() =>
      assertProductionSeo({ PTL_REQUIRE_PRODUCTION_SEO: 'true', CF_PAGES_BRANCH: 'preview' }, 'https://itnetworking.pages.dev'),
    ).toThrow(/Production SEO gate failed/);
    expect(() =>
      assertProductionSeo({ PTL_REQUIRE_PRODUCTION_SEO: 'true', PTL_INDEXING: 'false' }, 'https://itnetworking.pages.dev'),
    ).toThrow(/Production SEO gate failed/);
    expect(
      assertProductionSeo({ PTL_REQUIRE_PRODUCTION_SEO: 'true', CF_PAGES_BRANCH: 'main' }, 'https://itnetworking.pages.dev').indexable,
    ).toBe(true);
  });
});

describe('canonical normalization & injection defense', () => {
  it('strips query/hash, collapses slashes, and enforces trailing slash (P06, P09)', () => {
    expect(normalizeCanonicalPath('/tools/ipv4-subnet-calculator/?category=ipv4#top')).toBe('/tools/ipv4-subnet-calculator/');
    expect(normalizeCanonicalPath('/preview//labs')).toBe('/preview/labs/');
    expect(normalizeCanonicalPath('/')).toBe('/');
    expect(normalizeCanonicalUrl('/preview/tools/vlsm-calculator?x=1', new URL('https://itnetworking.pages.dev'))).toBe(
      'https://itnetworking.pages.dev/preview/tools/vlsm-calculator/',
    );
  });

  it('rejects external or protocol-relative injection', () => {
    expect(() => normalizeCanonicalPath('//evil.example/foo')).toThrow();
    expect(() => normalizeCanonicalPath('https://evil.example/foo')).toThrow();
    expect(() => absolute('https://evil.example/og.png', new URL('https://itnetworking.pages.dev'))).toThrow();
  });
});

describe('resolvePageMetadata', () => {
  const prodEnv = { CF_PAGES_BRANCH: 'main' };
  const prodSite = 'https://itnetworking.pages.dev';

  it('separates Pagefind noSearchIndex from external search indexability (P07)', () => {
    const meta = resolvePageMetadata({
      title: 'Networking tools',
      routeKind: 'hub',
      pathname: '/tools/',
      base: '/',
      site: prodSite,
      env: prodEnv,
    });
    expect(meta.indexable).toBe(true);
    expect(meta.robots).toBe('index, follow');
    expect(meta.canonical).toBe('https://itnetworking.pages.dev/tools/');
  });

  it('marks search, session, personal, and 404 routes non-indexable without canonical (P08, P11)', () => {
    for (const [kind, expectedRobots] of [
      ['search', 'noindex, follow'],
      ['session', 'noindex, nofollow'],
      ['personal', 'noindex, nofollow'],
      ['404', 'noindex, nofollow'],
    ] as const) {
      const meta = resolvePageMetadata({
        title: kind,
        routeKind: kind,
        pathname: `/${kind}/`,
        base: '/',
        site: prodSite,
        env: prodEnv,
      });
      expect(meta.indexable).toBe(false);
      expect(meta.robots).toBe(expectedRobots);
      expect(meta.canonical).toBeNull();
    }
  });

  it('supports seoTitle override without duplicating brand suffix', () => {
    expect(formatTitle('IPv4 subnet calculator')).toEqual({
      fullTitle: 'IPv4 subnet calculator | itnetworking',
      ogTitle: 'IPv4 subnet calculator',
    });
    expect(formatTitle('IPv4 subnet calculator', 'IPv4 Subnet Calculator & CIDR Range Tool | itnetworking')).toEqual({
      fullTitle: 'IPv4 Subnet Calculator & CIDR Range Tool | itnetworking',
      ogTitle: 'IPv4 Subnet Calculator & CIDR Range Tool | itnetworking',
    });
  });

  it('handles sub-base paths cleanly without duplicating base (P06)', () => {
    const meta = resolvePageMetadata({
      title: 'VLSM calculator',
      routeKind: 'tool',
      pathname: '/preview/tools/vlsm-calculator/',
      base: '/preview/',
      site: prodSite,
      env: prodEnv,
    });
    expect(meta.canonical).toBe('https://itnetworking.pages.dev/preview/tools/vlsm-calculator/');
    expect(meta.ogImage).toBe('https://itnetworking.pages.dev/preview/og-default.png');
  });

  it('validates optional Google and Bing verification tokens safely', () => {
    expect(
      verificationTokens({ PTL_GOOGLE_VERIFICATION: 'abc12345_XYZ-99', PTL_BING_VERIFICATION: '<script>' }),
    ).toEqual({
      google: 'abc12345_XYZ-99',
      bing: null,
    });
  });
});
