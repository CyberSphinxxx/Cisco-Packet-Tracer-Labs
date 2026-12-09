import {
  CANONICAL_ADS_TXT_TAG,
  CANONICAL_ORIGIN,
  assertAdConfig as assertCore,
  formatAdsTxtLine,
  parseAdSenseClient,
  resolveAdConfig as resolveCore,
  validateAdsTxtLine,
} from './config-core.mjs';

export type AdMode = 'off' | 'mock' | 'verify';

export { CANONICAL_ADS_TXT_TAG, CANONICAL_ORIGIN, formatAdsTxtLine, parseAdSenseClient, validateAdsTxtLine };

export interface AdConfig {
  mode: AdMode;
  requestedMode: string | null;
  clientId: string | null;
  isCanonicalProduction: boolean;
  productionReason: string;
  emitVerificationMeta: boolean;
  adsTxtLine: string | null;
  allowMockSlots: boolean;
  /** Live AdSense serving is hard-disabled until separate owner activation after approval + CMP. */
  allowLiveAds: false;
  legacyAdsIgnored: boolean;
  error: string | null;
}

export function resolveAdConfig(
  env: Record<string, string | undefined> = process.env,
  site: URL | string | undefined = import.meta.env?.SITE,
): AdConfig {
  return resolveCore(env, site) as AdConfig;
}

export function assertAdConfig(
  env: Record<string, string | undefined> = process.env,
  site: URL | string | undefined = import.meta.env?.SITE,
): AdConfig {
  return assertCore(env, site) as AdConfig;
}
