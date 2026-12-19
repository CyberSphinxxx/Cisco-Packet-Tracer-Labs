import { SITE_NAME } from './site';

/**
 * Explicit route classification for indexing, canonicals, and metadata policy.
 */
export type RouteKind =
  | 'home'
  | 'hub'
  | 'tool'
  | 'practice-hub'
  | 'practice-collection'
  | 'practice-set'
  | 'lab'
  | 'lab-verification'
  | 'project'
  | 'project-verification'
  | 'guide'
  | 'path'
  | 'explorer'
  | 'topic'
  | 'reference'
  | 'command'
  | 'troubleshoot'
  | 'certification'
  | 'glossary'
  | 'about'
  | 'legal'
  | 'search'
  | 'session'
  | 'personal'
  | '404';

export interface RoutePolicy {
  defaultIndexable: boolean;
  defaultRobots: 'index, follow' | 'noindex, follow' | 'noindex, nofollow';
  defaultOgType: 'website' | 'article';
}

export const ROUTE_POLICIES: Record<RouteKind, RoutePolicy> = {
  home: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'website' },
  hub: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'website' },
  tool: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'website' },
  'practice-hub': { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'website' },
  'practice-collection': { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'website' },
  'practice-set': { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'website' },
  lab: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  'lab-verification': { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  project: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  'project-verification': { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  guide: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  path: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  explorer: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'website' },
  topic: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  reference: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  command: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  troubleshoot: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  certification: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  glossary: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'article' },
  about: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'website' },
  legal: { defaultIndexable: true, defaultRobots: 'index, follow', defaultOgType: 'website' },
  search: { defaultIndexable: false, defaultRobots: 'noindex, follow', defaultOgType: 'website' },
  session: { defaultIndexable: false, defaultRobots: 'noindex, nofollow', defaultOgType: 'website' },
  personal: { defaultIndexable: false, defaultRobots: 'noindex, nofollow', defaultOgType: 'website' },
  '404': { defaultIndexable: false, defaultRobots: 'noindex, nofollow', defaultOgType: 'website' },
};

/**
 * Indexing policy. The production origin is an owner decision, so nothing is
 * indexable until PTL_SITE_URL is provided. Cloudflare Pages preview builds
 * (any branch other than the production branch) are never indexable.
 */
export interface SeoPolicy {
  site: URL | null;
  indexable: boolean;
  reason: string;
}

export function parseOrigin(raw: URL | string | undefined): URL | null {
  if (!raw) return null;
  const text = String(raw).trim();
  if (!text) return null;
  let parsed: URL;
  try {
    parsed = new URL(text);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(parsed.protocol)) return null;
  if (parsed.username || parsed.password || parsed.search || parsed.hash) return null;
  return new URL(parsed.origin);
}

export function seoPolicy(
  env: Record<string, string | undefined> = process.env,
  site: URL | string | undefined = import.meta.env.SITE,
): SeoPolicy {
  const origin = parseOrigin(site);
  if (!origin) {
    return {
      site: null,
      indexable: false,
      reason: site ? `invalid production origin (${String(site)})` : 'no production origin configured (PTL_SITE_URL unset)',
    };
  }
  if (env.PTL_INDEXING === 'false') {
    return { site: origin, indexable: false, reason: 'PTL_INDEXING=false' };
  }
  const productionBranch = env.PTL_PRODUCTION_BRANCH ?? 'main';
  if (env.CF_PAGES_BRANCH && env.CF_PAGES_BRANCH !== productionBranch) {
    return { site: origin, indexable: false, reason: `preview branch ${env.CF_PAGES_BRANCH}` };
  }
  return { site: origin, indexable: true, reason: 'production build with configured origin' };
}

/**
 * Enforce strict production SEO requirements when PTL_REQUIRE_PRODUCTION_SEO=true.
 */
export function assertProductionSeo(
  env: Record<string, string | undefined> = process.env,
  site: URL | string | undefined = import.meta.env.SITE,
): SeoPolicy {
  const policy = seoPolicy(env, site);
  if (env.PTL_REQUIRE_PRODUCTION_SEO === 'true' && (!policy.site || !policy.indexable)) {
    throw new Error(`Production SEO gate failed: ${policy.reason}`);
  }
  return policy;
}

/**
 * Normalize an internal path against the configured origin: strips query/hash,
 * collapses duplicate slashes, rejects external/protocol-relative paths, and
 * ensures trailing slash for HTML routes.
 */
export function normalizeCanonicalPath(pathname: string): string {
  const withoutQuery = pathname.split('?')[0].split('#')[0];
  if (!withoutQuery || withoutQuery === '/') return '/';
  if (/^[a-z][a-z0-9+.-]*:/i.test(withoutQuery) || withoutQuery.startsWith('//')) {
    throw new Error(`Refusing external canonical path: ${pathname}`);
  }
  const collapsed = `/${withoutQuery}`.replace(/\/+/g, '/');
  if (/\.[a-z0-9]+$/i.test(collapsed)) return collapsed;
  return collapsed.endsWith('/') ? collapsed : `${collapsed}/`;
}

export function absolute(path: string, site: URL | null): string | null {
  if (!site) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith('//')) {
    throw new Error(`Refusing external URL in absolute(): ${path}`);
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return new URL(normalized.replace(/\/+/g, '/'), site).toString();
}

export function normalizeCanonicalUrl(pathname: string, site: URL | null): string | null {
  if (!site) return null;
  return new URL(normalizeCanonicalPath(pathname), site).toString();
}

export function formatTitle(title: string, seoTitle?: string): { fullTitle: string; ogTitle: string } {
  const chosen = (seoTitle ?? title).trim();
  if (chosen.startsWith(SITE_NAME) || chosen.includes(`| ${SITE_NAME}`) || chosen.includes(`— ${SITE_NAME}`)) {
    return { fullTitle: chosen, ogTitle: chosen };
  }
  return { fullTitle: `${chosen} | ${SITE_NAME}`, ogTitle: chosen };
}

const TOKEN_RE = /^[A-Za-z0-9_=-]{8,128}$/;

export function verificationTokens(env: Record<string, string | undefined> = process.env): {
  google: string | null;
  bing: string | null;
} {
  const g = env.PTL_GOOGLE_VERIFICATION?.trim() ?? '';
  const b = env.PTL_BING_VERIFICATION?.trim() ?? '';
  return {
    google: TOKEN_RE.test(g) ? g : null,
    bing: TOKEN_RE.test(b) ? b : null,
  };
}

export interface ResolveMetadataInput {
  title: string;
  seoTitle?: string;
  description?: string;
  routeKind?: RouteKind;
  noIndex?: boolean;
  ogType?: 'website' | 'article';
  image?: string;
  imageAlt?: string;
  imageWidth?: number;
  imageHeight?: number;
  pathname: string;
  base: string;
  site?: URL | string;
  env?: Record<string, string | undefined>;
}

export interface ResolvedMetadata {
  fullTitle: string;
  ogTitle: string;
  description?: string;
  robots: 'index, follow' | 'noindex, follow' | 'noindex, nofollow';
  indexable: boolean;
  canonical: string | null;
  ogType: 'website' | 'article';
  ogImage: string | null;
  ogImageAlt: string;
  ogImageWidth: number;
  ogImageHeight: number;
  policy: SeoPolicy;
  verification: { google: string | null; bing: string | null };
}

export function resolvePageMetadata(input: ResolveMetadataInput): ResolvedMetadata {
  const env = input.env ?? process.env;
  const policy = seoPolicy(env, input.site);
  const kind: RouteKind = input.routeKind ?? (input.noIndex ? 'session' : 'hub');
  const kindPolicy = ROUTE_POLICIES[kind];
  const explicitNoIndex = Boolean(input.noIndex) || !kindPolicy.defaultIndexable;
  const indexable = policy.indexable && !explicitNoIndex;
  const robots: ResolvedMetadata['robots'] = explicitNoIndex
    ? kindPolicy.defaultIndexable
      ? 'noindex, nofollow'
      : kindPolicy.defaultRobots
    : policy.indexable
      ? 'index, follow'
      : 'noindex, nofollow';

  const { fullTitle, ogTitle } = formatTitle(input.title, input.seoTitle);
  const base = input.base.endsWith('/') ? input.base : `${input.base}/`;
  const imagePath = input.image ?? `${base}og-default.png`;
  const canonical = indexable ? normalizeCanonicalUrl(input.pathname, policy.site) : null;
  const ogImage = absolute(imagePath, policy.site);

  return {
    fullTitle,
    ogTitle,
    description: input.description?.replaceAll('`', '').trim() || undefined,
    robots,
    indexable,
    canonical,
    ogType: input.ogType ?? kindPolicy.defaultOgType,
    ogImage,
    ogImageAlt: input.imageAlt ?? SITE_NAME,
    ogImageWidth: input.imageWidth ?? 1200,
    ogImageHeight: input.imageHeight ?? 630,
    policy,
    verification: policy.indexable ? verificationTokens(env) : { google: null, bing: null },
  };
}

export function robotsTxt(policy: SeoPolicy, sitemapPath = '/sitemap.xml'): string {
  if (!policy.indexable) return `# Indexing disabled: ${policy.reason}\nUser-agent: *\nDisallow: /\n`;
  return `User-agent: *\nAllow: /\n\nSitemap: ${new URL(sitemapPath, policy.site!).toString()}\n`;
}
