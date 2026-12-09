/**
 * Build-time and shared navigation mode resolution (`PTL_NAV_MODE=native|router`).
 * Pure ESM so both `astro.config.mjs`, `scripts/write-headers.mjs`, and runtime code
 * can share the exact boundary classification.
 */
import { classifyPath, normalizeBase } from './policy-core.mjs';

export const VALID_NAV_MODES = /** @type {const} */ (['native']);

/**
 * Resolve navigation mode fail-closed from environment.
 * Optimized native navigation (`'native'`) is the sole shipped production mode
 * after Candidate B (`ClientRouter`) was rejected in Phase 05 A/B testing;
 * passing `'router'` or any unrecognized value fails loudly instead of silently
 * shipping an unmaintained or half-disabled router mode.
 * @param {Record<string, string | undefined>} [env]
 * @returns {'native'}
 */
export function resolveNavMode(env = typeof process !== 'undefined' ? process.env : {}) {
  const raw = env?.PTL_NAV_MODE;
  if (raw === undefined || raw.trim() === '') return 'native';
  const norm = raw.trim().toLowerCase();
  if (norm === 'native') return 'native';
  if (norm === 'router') {
    throw new Error(
      'Invalid PTL_NAV_MODE "router": ClientRouter was rejected after Phase 05 A/B testing; only "native" is shipped (see maintenance/performance.md).',
    );
  }
  throw new Error(`Invalid PTL_NAV_MODE "${raw}": expected "native".`);
}

/**
 * Determine whether a pathname is eligible for Astro ClientRouter soft navigation
 * when `PTL_NAV_MODE=router` is enabled.
 * Protected routes, exam session/results/progress, password generator, search,
 * 404, Network Explorer, assets, and outside-base targets remain strictly native.
 * @param {string} pathname
 * @param {string} [base='/']
 * @returns {boolean}
 */
export function isRouterEligiblePath(pathname, base = '/') {
  const b = normalizeBase(base);
  const cls = classifyPath(pathname, b);
  if (cls === 'outside-base' || cls === 'asset' || cls === 'protected') {
    return false;
  }
  const rel = pathname.slice(b.length);
  const normRel = rel.endsWith('/') || rel === '' ? rel : `${rel}/`;
  if (normRel === 'network-explorer/') {
    return false;
  }
  return true;
}
