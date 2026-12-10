import type { AdMode } from './config';

/**
 * Consent readiness state machine for future Google-certified CMP integration.
 *
 * IMPORTANT: A homemade banner is NOT a Google-certified CMP.
 * Live ad initialization remains hard-disabled (`LIVE_ADS_HARD_DISABLED = true`)
 * until the site owner completes AdSense review, configures a certified CMP in
 * AdSense Privacy & messaging, reviews audience/age applicability, and deploys a
 * dedicated reviewed activation patch.
 */
export type ConsentState =
  | 'unknown'
  | 'denied'
  | 'error'
  | 'withdrawn'
  | 'granted_non_personalized'
  | 'granted_personalized';

export const LIVE_ADS_HARD_DISABLED = true as const;

/**
 * Single footer entry selectors reserved for a future Google-certified CMP integration.
 * A future certified CMP must bind to or replace this single entry rather than adding a
 * duplicate privacy settings link.
 */
export const PRIVACY_SETTINGS_ENTRY_SELECTOR = '[data-privacy-settings-entry]' as const;
export const PRIVACY_SETTINGS_LINK_SELECTOR = '[data-privacy-settings-link]' as const;

export interface ConsentContext {
  adMode: AdMode;
  offline: boolean;
  prerendering: boolean;
  protectedRoute: boolean;
  ageRestrictedOrUncertain: boolean;
  cmpConfigured: boolean;
}

export interface ConsentDecision {
  canInitializeAds: boolean;
  personalizedAllowed: boolean;
  reason: string;
}

/**
 * Fail-closed consent gate.
 * Unknown, denied, error, withdrawn, offline, prerendering, protected routes,
 * age-restricted/uncertain inventory, and unconfigured CMP always block ad requests.
 */
export function evaluateConsentGate(state: ConsentState, ctx: ConsentContext): ConsentDecision {
  if (LIVE_ADS_HARD_DISABLED) {
    return {
      canInitializeAds: false,
      personalizedAllowed: false,
      reason: 'live-ads-hard-disabled',
    };
  }
  if (ctx.adMode === 'off' || ctx.adMode === 'mock' || ctx.adMode === 'verify') {
    return {
      canInitializeAds: false,
      personalizedAllowed: false,
      reason: `non-serving-mode:${ctx.adMode}`,
    };
  }
  if (ctx.protectedRoute) {
    return {
      canInitializeAds: false,
      personalizedAllowed: false,
      reason: 'protected-route',
    };
  }
  if (ctx.prerendering) {
    return {
      canInitializeAds: false,
      personalizedAllowed: false,
      reason: 'document-prerendering',
    };
  }
  if (ctx.offline) {
    return {
      canInitializeAds: false,
      personalizedAllowed: false,
      reason: 'offline',
    };
  }
  if (!ctx.cmpConfigured) {
    return {
      canInitializeAds: false,
      personalizedAllowed: false,
      reason: 'cmp-not-configured',
    };
  }
  if (ctx.ageRestrictedOrUncertain) {
    return {
      canInitializeAds: false,
      personalizedAllowed: false,
      reason: 'age-restricted-or-uncertain-audience',
    };
  }
  if (state === 'unknown' || state === 'denied' || state === 'error' || state === 'withdrawn') {
    return {
      canInitializeAds: false,
      personalizedAllowed: false,
      reason: `consent-${state}`,
    };
  }
  return {
    canInitializeAds: true,
    personalizedAllowed: state === 'granted_personalized',
    reason: state,
  };
}

export interface CmpAdapter {
  readonly providerName: string;
  getState(): ConsentState;
  onChange(listener: (state: ConsentState) => void): () => void;
  setStateForTest?(next: ConsentState): void;
}

/**
 * Isolated in-memory CMP controller for local unit tests only.
 * Never attaches global `__tcfapi` / `__gpp` stubs or makes external requests.
 */
export function createMockCmpController(initial: ConsentState = 'unknown'): CmpAdapter {
  let current: ConsentState = initial;
  const listeners = new Set<(state: ConsentState) => void>();

  return {
    providerName: 'local-test-mock-cmp',
    getState: () => current,
    onChange(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setStateForTest(next: ConsentState) {
      current = next;
      for (const listener of listeners) {
        listener(current);
      }
    },
  };
}

/**
 * Handle consent withdrawal cleanly without disturbing local learning records
 * (`localStorage` theme/practice preferences or IndexedDB study history).
 */
export function handleConsentWithdrawal(removeAdContainers: () => void): ConsentDecision {
  removeAdContainers();
  return {
    canInitializeAds: false,
    personalizedAllowed: false,
    reason: 'consent-withdrawn',
  };
}
