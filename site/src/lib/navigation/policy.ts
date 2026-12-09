import {
  ASSET_EXTENSIONS_RE,
  classifyPath,
  evaluateAnchorEligibility,
  normalizeBase,
} from './policy-core.mjs';

export type RouteClassification = 'outside-base' | 'asset' | 'protected' | 'prefetch-only' | 'prerender-eligible';

export type SpeculationMode = 'none' | 'prefetch' | 'prerender';

export interface AnchorEvaluationInput {
  href: string | null | undefined;
  currentHref: string;
  origin: string;
  base?: string;
  download?: boolean;
  target?: string | null;
  rel?: string | null;
  noSpeculation?: boolean;
  noPrefetch?: boolean;
  noPrerender?: boolean;
  astroReload?: boolean;
}

export interface AnchorEvaluationResult {
  eligible: boolean;
  mode: SpeculationMode;
  normalizedUrl: string | null;
  reason: string;
}

export { ASSET_EXTENSIONS_RE, normalizeBase };

export const classifyNavigationPath = classifyPath as (pathname: string, base?: string) => RouteClassification;

export const evaluateAnchor = evaluateAnchorEligibility as (opts: AnchorEvaluationInput) => AnchorEvaluationResult;

export function evaluateAnchorElement(anchor: HTMLAnchorElement, base = document.documentElement.dataset.base ?? '/'): AnchorEvaluationResult {
  return evaluateAnchor({
    href: anchor.getAttribute('href'),
    currentHref: location.href,
    origin: location.origin,
    base,
    download: anchor.hasAttribute('download'),
    target: anchor.getAttribute('target'),
    rel: anchor.getAttribute('rel'),
    noSpeculation: anchor.hasAttribute('data-no-speculation'),
    noPrefetch: anchor.hasAttribute('data-no-prefetch'),
    noPrerender: anchor.hasAttribute('data-no-prerender'),
    astroReload: anchor.hasAttribute('data-astro-reload'),
  });
}
