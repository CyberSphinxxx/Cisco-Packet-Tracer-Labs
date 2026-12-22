/**
 * Client-safe navigation eligibility classifier (pure ESM, zero build-only rule tables).
 * Consumed by `src/lib/navigation/policy.ts`, `src/lib/navigation/prefetch.ts`,
 * `src/lib/navigation/headers-policy.mjs`, and unit tests.
 */

export const ASSET_EXTENSIONS_RE = /\.(pkt|pka|png|jpe?g|webp|svg|ico|txt|xml|json|mjs|js|css|woff2?|wasm)$/i;

/**
 * Normalize site base path so it always starts and ends with `/`.
 * @param {string | undefined | null} base
 * @returns {string}
 */
export function normalizeBase(base) {
  const raw = (base || '/').trim() || '/';
  const withLead = raw.startsWith('/') ? raw : `/${raw}`;
  return withLead.endsWith('/') ? withLead : `${withLead}/`;
}

/**
 * Classify a URL pathname against the shared navigation policy.
 * @param {string} pathname
 * @param {string} [base='/']
 * @returns {'outside-base' | 'asset' | 'protected' | 'prefetch-only' | 'prerender-eligible'}
 */
export function classifyPath(pathname, base = '/') {
  const b = normalizeBase(base);
  if (typeof pathname !== 'string' || !pathname.startsWith(b)) {
    return 'outside-base';
  }
  const rel = pathname.slice(b.length);
  if (ASSET_EXTENSIONS_RE.test(pathname)) {
    if (
      rel === 'practice/sw.js' ||
      rel === 'practice/catalog.json' ||
      rel === 'search-index.json' ||
      rel.startsWith('practice/data/') ||
      rel.startsWith('pagefind/')
    ) {
      return 'protected';
    }
    return 'asset';
  }

  const normalizedRel = rel.endsWith('/') || rel === '' ? rel : `${rel}/`;

  if (
    normalizedRel.startsWith('search/') ||
    normalizedRel.startsWith('sandbox/') ||
    normalizedRel.startsWith('design-studio/') ||
    normalizedRel.startsWith('pagefind/') ||
    normalizedRel.startsWith('practice/session/') ||
    normalizedRel.startsWith('practice/results/') ||
    normalizedRel.startsWith('practice/progress/') ||
    normalizedRel.startsWith('practice/data/') ||
    normalizedRel.startsWith('tools/password-generator/') ||
    normalizedRel.startsWith('404/') ||
    rel === '404.html'
  ) {
    return 'protected';
  }

  if (
    normalizedRel === 'network-explorer/' ||
    normalizedRel === 'labs/' ||
    normalizedRel === 'practice/' ||
    normalizedRel.startsWith('practice/ccna/') ||
    normalizedRel === 'practice/courses/' ||
    normalizedRel === 'practice/topics/' ||
    normalizedRel === 'practice/skills/' ||
    normalizedRel === 'practice/troubleshooting/' ||
    normalizedRel.startsWith('practice/sets/')
  ) {
    return 'prefetch-only';
  }

  return 'prerender-eligible';
}

/**
 * Evaluate whether an anchor/navigation target is eligible for speculative warming.
 * Default-deny on queries, hashes on same document, external origins, downloads,
 * modified targets, unknown/protected routes, and explicit opt-out markers.
 *
 * @param {{
 *   href: string | null | undefined,
 *   currentHref: string,
 *   origin: string,
 *   base?: string,
 *   download?: boolean,
 *   target?: string | null,
 *   rel?: string | null,
 *   noSpeculation?: boolean,
 *   noPrefetch?: boolean,
 *   noPrerender?: boolean,
 *   astroReload?: boolean,
 * }} opts
 * @returns {{ eligible: boolean, mode: 'none' | 'prefetch' | 'prerender', normalizedUrl: string | null, reason: string }}
 */
export function evaluateAnchorEligibility(opts) {
  const b = normalizeBase(opts.base);
  const rawHref = typeof opts.href === 'string' ? opts.href.trim() : '';
  if (!rawHref) {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'empty-href' };
  }
  if (opts.download) {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'download' };
  }
  const target = (opts.target ?? '').trim().toLowerCase();
  if (target && target !== '_self') {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'non-self-target' };
  }
  const relTokens = (opts.rel ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  if (relTokens.includes('external')) {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'rel-external' };
  }
  if (opts.noSpeculation || opts.astroReload) {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'opt-out-speculation' };
  }

  let parsed;
  let current;
  try {
    current = new URL(opts.currentHref);
    parsed = new URL(rawHref, current);
  } catch {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'malformed-url' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'unsafe-scheme' };
  }
  if (parsed.origin !== opts.origin) {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'cross-origin' };
  }
  if (parsed.username || parsed.password) {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'credentials-in-url' };
  }
  if (parsed.search) {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'query-string-denied' };
  }

  // Same-document (including #hash-only anchors)
  if (parsed.origin === current.origin && parsed.pathname === current.pathname && parsed.search === current.search) {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'same-document' };
  }

  parsed.hash = '';

  const classification = classifyPath(parsed.pathname, b);
  if (classification === 'outside-base') {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'outside-base' };
  }
  if (classification === 'asset') {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'asset-file' };
  }
  if (classification === 'protected') {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'protected-route' };
  }

  if (opts.noPrefetch) {
    return { eligible: false, mode: 'none', normalizedUrl: null, reason: 'opt-out-prefetch' };
  }

  if (classification === 'prefetch-only' || opts.noPrerender) {
    return {
      eligible: true,
      mode: 'prefetch',
      normalizedUrl: parsed.href,
      reason: classification === 'prefetch-only' ? 'prefetch-only-route' : 'opt-out-prerender',
    };
  }

  return {
    eligible: true,
    mode: 'prerender',
    normalizedUrl: parsed.href,
    reason: 'prerender-eligible',
  };
}
