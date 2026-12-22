/**
 * Build-time Cloudflare Pages _headers and Speculation-Rules JSON policy.
 * Kept separate from `policy-core.mjs` so client bundles never import build-only rule lists.
 */
import { normalizeBase } from './policy-core.mjs';

/**
 * Header path rules (relative to `base`) where `Speculation-Rules` must be
 * explicitly detached (`! Speculation-Rules`) on Cloudflare Pages.
 */
export const PROTECTED_HEADER_PATHS = [
  'design-studio/',
  'design-studio/*',
  'sandbox/',
  'sandbox/*',
  'search/',
  'search/*',
  'practice/session/',
  'practice/session/*',
  'practice/results/',
  'practice/results/*',
  'practice/progress/',
  'practice/progress/*',
  'tools/password-generator/',
  '404/',
];

/**
 * Path prefixes under `base` that must never be prefetched or prerendered.
 */
export const PROTECTED_ROUTE_PATTERNS = [
  'design-studio/*',
  'sandbox/*',
  'search/*',
  'pagefind/*',
  'search-index.json',
  'practice/session/*',
  'practice/results/*',
  'practice/progress/*',
  'practice/sw.js',
  'practice/data/*',
  'practice/catalog.json',
  'tools/password-generator/*',
  '404/*',
];

/**
 * Build the lean Speculation-Rules JSON object for `dist/speculation-rules.json`.
 * Collapses `/practice/*` under a single wildcard in prerender exclusions and prefetch
 * inclusions to minimize per-page URLPattern matching cost on link-dense catalogs.
 * @param {string} [base='/']
 */
export function buildSpeculationRules(base = '/') {
  const b = normalizeBase(base);
  const prerenderExcludes = [
    `${b}design-studio/*`,
    `${b}sandbox/*`,
    `${b}search/*`,
    `${b}pagefind/*`,
    `${b}search-index.json`,
    `${b}practice/session/*`,
    `${b}practice/results/*`,
    `${b}practice/progress/*`,
    `${b}practice/sw.js`,
    `${b}practice/*`,
    `${b}tools/password-generator/*`,
    `${b}404/*`,
    `${b}network-explorer/`,
    `${b}labs/`,
    `${b}*.pkt`,
    `${b}*.pka`,
    `${b}*.png`,
    `${b}*.jpg`,
    `${b}*.jpeg`,
    `${b}*.webp`,
    `${b}*.svg`,
    `${b}*.txt`,
    `${b}*.xml`,
    `${b}*.json`,
  ];

  const prefetchMatches = [
    `${b}network-explorer/`,
    `${b}labs/`,
    `${b}practice/*`,
  ];

  const prefetchExcludes = [
    `${b}practice/session/*`,
    `${b}practice/results/*`,
    `${b}practice/progress/*`,
    `${b}practice/sw.js`,
    `${b}practice/data/*`,
    `${b}practice/catalog.json`,
  ];

  const commonSelectorExcludes =
    '[download], [target], [rel~="external"], [href*="?"], [data-no-prefetch], [data-no-speculation], [data-astro-reload]';

  return {
    prerender: [
      {
        where: {
          and: [
            { href_matches: `${b}*` },
            { not: { href_matches: prerenderExcludes } },
            {
              not: {
                selector_matches: `[data-no-prerender], ${commonSelectorExcludes}`,
              },
            },
          ],
        },
        eagerness: 'moderate',
      },
    ],
    prefetch: [
      {
        where: {
          and: [
            { href_matches: prefetchMatches },
            { not: { href_matches: prefetchExcludes } },
            {
              not: {
                selector_matches: commonSelectorExcludes,
              },
            },
          ],
        },
        eagerness: 'moderate',
      },
    ],
  };
}
