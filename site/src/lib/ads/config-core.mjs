// @ts-check
/**
 * Shared AdSense configuration parser & fail-closed validator used by
 * TypeScript site modules, astro.config.mjs, write-headers.mjs, and adsense-audit.mjs.
 */

export const CANONICAL_ORIGIN = 'https://netwaypoint.com';
export const CANONICAL_ADS_TXT_TAG = 'f08c47fec0942fa0';

const CLIENT_ID_RE = /^ca-pub-([0-9]{16})$/;
const ZERO_CLIENT_ID = 'ca-pub-0000000000000000';
const ADS_TXT_LINE_RE = /^google\.com\s*,\s*(pub-[0-9]{16})\s*,\s*DIRECT\s*,\s*f08c47fec0942fa0$/i;

/**
 * @param {URL | string | undefined | null} raw
 * @returns {URL | null}
 */
function parseOriginSafe(raw) {
  if (!raw) return null;
  const text = String(raw).trim();
  if (!text) return null;
  let parsed;
  try {
    parsed = new URL(text);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(parsed.protocol)) return null;
  if (parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== '/') return null;
  return new URL(parsed.origin);
}

/**
 * @param {string | undefined | null} raw
 * @returns {string | null}
 */
export function parseAdSenseClient(raw) {
  if (raw == null || /[\r\n\t<>'"\\]/.test(raw)) return null;
  const trimmed = raw.trim();
  if (!CLIENT_ID_RE.test(trimmed)) return null;
  if (trimmed === ZERO_CLIENT_ID) return null;
  return trimmed;
}

/**
 * @param {string} clientId
 * @returns {string}
 */
export function formatAdsTxtLine(clientId) {
  const valid = parseAdSenseClient(clientId);
  if (!valid) {
    throw new Error('Cannot format ads.txt without a valid ca-pub-<16 digits> client ID.');
  }
  const pubId = valid.slice(3);
  return `google.com, ${pubId}, DIRECT, ${CANONICAL_ADS_TXT_TAG}`;
}

/**
 * @param {string | undefined | null} raw
 * @param {string} clientId
 * @returns {string | null}
 */
export function validateAdsTxtLine(raw, clientId) {
  if (raw == null || /[\r\n]/.test(raw)) return null;
  const trimmed = raw.trim();
  const match = ADS_TXT_LINE_RE.exec(trimmed);
  if (!match) return null;
  const expectedPub = clientId.slice(3);
  if (match[1] !== expectedPub) return null;
  return `google.com, ${match[1]}, DIRECT, ${CANONICAL_ADS_TXT_TAG}`;
}

/**
 * @param {Record<string, string | undefined>} env
 * @param {URL | string | undefined} site
 */
function evaluateCanonicalProduction(env, site) {
  const origin = parseOriginSafe(site ?? env.PTL_SITE_URL);
  if (!origin) {
    return { ok: false, reason: 'PTL_SITE_URL is unset or invalid' };
  }
  if (origin.origin !== CANONICAL_ORIGIN ||
      (env.PTL_SITE_URL !== undefined && ![CANONICAL_ORIGIN, CANONICAL_ORIGIN + '/'].includes(env.PTL_SITE_URL))) {
    return { ok: false, reason: `site must match canonical ${CANONICAL_ORIGIN} at the root` };
  }
  if (env.PTL_INDEXING === 'false') {
    return { ok: false, reason: 'PTL_INDEXING=false' };
  }
  if ((env.PTL_PRODUCTION_BRANCH ?? 'main') !== 'main') {
    return { ok: false, reason: 'the production branch must be main' };
  }
  if (env.CF_PAGES_BRANCH && env.CF_PAGES_BRANCH !== 'main') {
    return { ok: false, reason: 'preview branch cannot publish verification' };
  }
  const base = (env.PTL_BASE || '/').replace(/\/?$/, '/');
  if (base !== '/') {
    return { ok: false, reason: `non-root PTL_BASE=${base}` };
  }
  if ((env.PTL_REDIRECT_TO ?? '').trim()) {
    return { ok: false, reason: 'redirect deployment (PTL_REDIRECT_TO is set)' };
  }
  if (env.CF_PAGES !== '1' || env.CF_PAGES_BRANCH !== 'main' ||
      !/^https:\/\/(?:(?:[0-9a-f]{8}\.)?itnetworking\.pages\.dev|netwaypoint\.com)\/?$/.test(env.CF_PAGES_URL ?? '')) {
    return { ok: false, reason: 'the itnetworking Cloudflare Pages production project and main branch are required' };
  }
  return { ok: true, reason: 'canonical production build' };
}

/**
 * @param {Record<string, string | undefined>} [env]
 * @param {URL | string | undefined} [site]
 */
export function resolveAdConfig(env = process.env, site = undefined) {
  const prod = evaluateCanonicalProduction(env, site);
  const rawMode = env.PTL_AD_MODE ?? '';
  const legacyAdsIgnored = Boolean(env.PTL_ADS && env.PTL_ADS.trim() !== '' && env.PTL_ADS.trim() !== 'false');

  if (rawMode && rawMode !== 'off' && rawMode !== 'mock' && rawMode !== 'verify') {
    return {
      mode: /** @type {'off'} */ ('off'),
      requestedMode: rawMode,
      clientId: null,
      isCanonicalProduction: prod.ok,
      productionReason: prod.reason,
      emitVerificationMeta: false,
      adsTxtLine: null,
      allowMockSlots: false,
      allowLiveAds: /** @type {false} */ (false),
      legacyAdsIgnored,
      error: `Invalid PTL_AD_MODE="${rawMode}". Allowed values: off, mock, verify.`,
    };
  }

  /** @type {'off' | 'mock' | 'verify'} */
  const mode = /** @type {'off' | 'mock' | 'verify'} */ (rawMode || 'off');

  if (mode === 'off') {
    return {
      mode: /** @type {'off'} */ ('off'),
      requestedMode: rawMode || null,
      clientId: null,
      isCanonicalProduction: prod.ok,
      productionReason: prod.reason,
      emitVerificationMeta: false,
      adsTxtLine: null,
      allowMockSlots: false,
      allowLiveAds: /** @type {false} */ (false),
      legacyAdsIgnored,
      error: null,
    };
  }

  if (mode === 'mock') {
    if (site || env.PTL_SITE_URL?.trim() || env.CF_PAGES || env.CF_PAGES_BRANCH || env.CF_PAGES_URL || env.PTL_REDIRECT_TO?.trim()) {
      return {
        mode: /** @type {'off'} */ ('off'),
        requestedMode: 'mock',
        clientId: null,
        isCanonicalProduction: prod.ok,
        productionReason: prod.reason,
        emitVerificationMeta: false,
        adsTxtLine: null,
        allowMockSlots: false,
        allowLiveAds: /** @type {false} */ (false),
        legacyAdsIgnored,
        error: 'PTL_AD_MODE=mock requires a local build with no site origin or deployment settings.',
      };
    }
    return {
      mode: /** @type {'mock'} */ ('mock'),
      requestedMode: 'mock',
      clientId: null,
      isCanonicalProduction: false,
      productionReason: prod.reason,
      emitVerificationMeta: false,
      adsTxtLine: null,
      allowMockSlots: true,
      allowLiveAds: /** @type {false} */ (false),
      legacyAdsIgnored,
      error: null,
    };
  }

  if (!prod.ok) {
    return {
      mode: /** @type {'off'} */ ('off'),
      requestedMode: 'verify',
      clientId: null,
      isCanonicalProduction: false,
      productionReason: prod.reason,
      emitVerificationMeta: false,
      adsTxtLine: null,
      allowMockSlots: false,
      allowLiveAds: /** @type {false} */ (false),
      legacyAdsIgnored,
      error: `PTL_AD_MODE=verify denied on non-canonical deployment (${prod.reason}).`,
    };
  }

  const rawClient = env.PTL_ADSENSE_CLIENT;
  const clientId = parseAdSenseClient(rawClient);
  if (!clientId) {
    return {
      mode: /** @type {'off'} */ ('off'),
      requestedMode: 'verify',
      clientId: null,
      isCanonicalProduction: true,
      productionReason: prod.reason,
      emitVerificationMeta: false,
      adsTxtLine: null,
      allowMockSlots: false,
      allowLiveAds: /** @type {false} */ (false),
      legacyAdsIgnored,
      error: rawClient?.trim()
        ? 'Invalid PTL_ADSENSE_CLIENT (expected ca-pub-<16 digits>, non-zero).'
        : 'PTL_AD_MODE=verify requires PTL_ADSENSE_CLIENT=ca-pub-<16 digits>.',
    };
  }

  const rawAdsTxtLine = env.PTL_ADSENSE_ADS_TXT_LINE ?? '';
  let adsTxtLine = null;
  if (rawAdsTxtLine) {
    adsTxtLine = validateAdsTxtLine(rawAdsTxtLine, clientId);
    if (!adsTxtLine) {
      return {
        mode: /** @type {'off'} */ ('off'),
        requestedMode: 'verify',
        clientId: null,
        isCanonicalProduction: true,
        productionReason: prod.reason,
        emitVerificationMeta: false,
        adsTxtLine: null,
        allowMockSlots: false,
        allowLiveAds: /** @type {false} */ (false),
        legacyAdsIgnored,
        error: 'Invalid PTL_ADSENSE_ADS_TXT_LINE or publisher ID mismatch with PTL_ADSENSE_CLIENT.',
      };
    }
  } else if (env.PTL_ADSENSE_ADS_TXT === 'true') {
    adsTxtLine = formatAdsTxtLine(clientId);
  }

  if (![undefined, '', 'true', 'false'].includes(env.PTL_ADSENSE_ADS_TXT)) {
    return {
      mode: /** @type {'off'} */ ('off'),
      requestedMode: 'verify',
      clientId: null,
      isCanonicalProduction: true,
      productionReason: prod.reason,
      emitVerificationMeta: false,
      adsTxtLine: null,
      allowMockSlots: false,
      allowLiveAds: /** @type {false} */ (false),
      legacyAdsIgnored,
      error: 'PTL_ADSENSE_ADS_TXT must be true or false.',
    };
  }

  return {
    mode: /** @type {'verify'} */ ('verify'),
    requestedMode: 'verify',
    clientId,
    isCanonicalProduction: true,
    productionReason: prod.reason,
    emitVerificationMeta: true,
    adsTxtLine,
    allowMockSlots: false,
    allowLiveAds: /** @type {false} */ (false),
    legacyAdsIgnored,
    error: null,
  };
}

/**
 * @param {Record<string, string | undefined>} [env]
 * @param {URL | string | undefined} [site]
 */
export function assertAdConfig(env = process.env, site = undefined) {
  const cfg = resolveAdConfig(env, site);
  if (cfg.error) {
    throw new Error(`Ad configuration gate failed: ${cfg.error}`);
  }
  return cfg;
}
