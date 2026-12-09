/**
 * Unified, budgeted navigation prefetch coordinator.
 *
 * Ownership model (single active coordinator, zero duplicate speculation):
 * - On browsers with `speculationrules` support where `speculation-rules.json`
 *   was actually delivered via HTTP response headers, Speculation Rules handle
 *   hover/press (`moderate`) prerender/prefetch for eligible routes.
 * - Where `speculationrules` is unsupported OR the header rule set was not
 *   delivered (e.g. `astro preview` or missing `_headers`), this module runs
 *   budgeted intent prefetch (120ms hover dwell, focus, pointerdown/touchstart)
 *   using `<link rel="prefetch" as="document">` (never competing with initial
 *   critical assets or active navigations via idle bulk downloads).
 * - Strictly honors `saveData`, `slow-2g`/`2g`, offline state, hidden tab,
 *   `document.prerendering`, and shared `policy.ts` protected-route exclusions.
 */
import { classifyNavigationPath, evaluateAnchorElement, normalizeBase } from './policy';

interface NetworkInformationLike {
  saveData?: boolean;
  effectiveType?: string;
}

export interface PrefetchBudgets {
  maxDistinctCandidatesPerPage: number;
  maxConcurrentPrefetch: number;
  hoverDwellMs: number;
}

export const DEFAULT_PREFETCH_BUDGETS: PrefetchBudgets = {
  maxDistinctCandidatesPerPage: 6,
  maxConcurrentPrefetch: 2,
  hoverDwellMs: 120,
};

function getConnection(): NetworkInformationLike | undefined {
  return (navigator as Navigator & { connection?: NetworkInformationLike }).connection;
}

export function canSpeculateNow(): boolean {
  if (typeof document === 'undefined' || typeof navigator === 'undefined') return false;
  if ((document as Document & { prerendering?: boolean }).prerendering) return false;
  if (document.visibilityState === 'hidden') return false;
  if (navigator.onLine === false) return false;
  const conn = getConnection();
  if (conn?.saveData) return false;
  if (conn?.effectiveType === 'slow-2g' || conn?.effectiveType === '2g') return false;
  return true;
}

export function supportsSpeculationRules(): boolean {
  return typeof HTMLScriptElement !== 'undefined' && 'supports' in HTMLScriptElement && HTMLScriptElement.supports('speculationrules');
}

export function hasDeliveredSpeculationRules(base: string): boolean {
  if (!supportsSpeculationRules() || typeof performance === 'undefined') return false;
  const expectedSuffix = `${normalizeBase(base)}speculation-rules.json`;
  const entries = performance.getEntriesByType('resource');
  return entries.some((entry) => {
    try {
      const u = new URL(entry.name);
      return u.origin === location.origin && u.pathname === expectedSuffix;
    } catch {
      return false;
    }
  });
}

export function initNavigationPrefetch(budgets: PrefetchBudgets = DEFAULT_PREFETCH_BUDGETS): () => void {
  const base = normalizeBase(document.documentElement.dataset.base ?? '/');
  if (classifyNavigationPath(location.pathname, base) === 'protected') {
    return () => {};
  }

  const abort = new AbortController();
  const { signal } = abort;
  const done = new Set<string>();
  const linkSupport = document.createElement('link').relList?.supports?.('prefetch') ?? false;
  let inFlight = 0;
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;

  const cancelPendingTimers = () => {
    if (hoverTimer !== undefined) {
      clearTimeout(hoverTimer);
      hoverTimer = undefined;
    }
  };

  const issuePrefetch = (anchor: HTMLAnchorElement): boolean => {
    if (signal.aborted || !canSpeculateNow()) return false;
    if (done.size >= budgets.maxDistinctCandidatesPerPage) return false;
    if (inFlight >= budgets.maxConcurrentPrefetch) return false;

    const evalRes = evaluateAnchorElement(anchor, base);
    if (!evalRes.eligible || !evalRes.normalizedUrl) return false;
    if (done.has(evalRes.normalizedUrl)) return false;

    done.add(evalRes.normalizedUrl);
    inFlight += 1;

    if (linkSupport) {
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = evalRes.normalizedUrl;
      const finish = () => {
        inFlight = Math.max(0, inFlight - 1);
      };
      link.addEventListener('load', finish, { once: true });
      link.addEventListener('error', finish, { once: true });
      globalThis.setTimeout(finish, 4000);
      document.head.append(link);
    } else {
      fetch(evalRes.normalizedUrl, { credentials: 'same-origin', priority: 'low', signal } as RequestInit)
        .catch(() => done.delete(evalRes.normalizedUrl!))
        .finally(() => {
          inFlight = Math.max(0, inFlight - 1);
        });
    }
    return true;
  };

  const onIntent = (e: Event) => {
    if (!canSpeculateNow()) return;
    const anchor = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
    if (!anchor) return;
    // When browser Speculation-Rules header is active and delivered, avoid duplicate intent prefetch
    if (hasDeliveredSpeculationRules(base)) return;

    cancelPendingTimers();
    if (e.type === 'pointerover') {
      hoverTimer = globalThis.setTimeout(() => {
        hoverTimer = undefined;
        issuePrefetch(anchor);
      }, budgets.hoverDwellMs);
    } else {
      issuePrefetch(anchor);
    }
  };

  const onPointerOut = (e: Event) => {
    const anchor = (e.target as Element | null)?.closest?.('a[href]');
    if (anchor) cancelPendingTimers();
  };

  document.addEventListener('pointerover', onIntent, { passive: true, signal });
  document.addEventListener('pointerout', onPointerOut, { passive: true, signal });
  document.addEventListener('focusin', onIntent, { signal });
  document.addEventListener('pointerdown', onIntent, { passive: true, signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.visibilityState === 'hidden') cancelPendingTimers();
    },
    { signal },
  );
  window.addEventListener('pagehide', cancelPendingTimers, { signal });

  return () => {
    cancelPendingTimers();
    abort.abort();
  };
}
