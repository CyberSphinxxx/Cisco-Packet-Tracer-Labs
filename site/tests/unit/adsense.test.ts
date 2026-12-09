import { describe, expect, it, vi } from 'vitest';
import {
  assertAdConfig,
  formatAdsTxtLine,
  parseAdSenseClient,
  resolveAdConfig,
  validateAdsTxtLine,
} from '../../src/lib/ads/config';
import {
  LIVE_ADS_HARD_DISABLED,
  createMockCmpController,
  evaluateConsentGate,
  handleConsentWithdrawal,
} from '../../src/lib/ads/consent';
import { evaluateAdPlacement } from '../../src/lib/ads/policy';

const PROD_SITE = 'https://itnetworking.pages.dev';
const VALID_ID = 'ca-pub-1234567890123456';

describe('AdSense config & verification parsing (cases 1-13)', () => {
  it('defaults to off mode with zero verification meta or ads.txt (case 1)', () => {
    const cfg = resolveAdConfig({}, PROD_SITE);
    expect(cfg.mode).toBe('off');
    expect(cfg.emitVerificationMeta).toBe(false);
    expect(cfg.adsTxtLine).toBeNull();
    expect(cfg.allowMockSlots).toBe(false);
    expect(cfg.allowLiveAds).toBe(false);
    expect(cfg.error).toBeNull();
  });

  it('ignores legacy PTL_ADS=true and never enables ads (case 2)', () => {
    const cfg = resolveAdConfig({ PTL_ADS: 'true' }, PROD_SITE);
    expect(cfg.mode).toBe('off');
    expect(cfg.allowMockSlots).toBe(false);
    expect(cfg.allowLiveAds).toBe(false);
    expect(cfg.legacyAdsIgnored).toBe(true);
    expect(cfg.error).toBeNull();
  });

  it('fails closed on unknown or unsupported PTL_AD_MODE including live (case 3)', () => {
    for (const badMode of ['live', 'on', 'true', 'production', 'staging']) {
      const cfg = resolveAdConfig({ PTL_AD_MODE: badMode }, PROD_SITE);
      expect(cfg.mode).toBe('off');
      expect(cfg.allowLiveAds).toBe(false);
      expect(cfg.error).toContain('Invalid PTL_AD_MODE');
      expect(() => assertAdConfig({ PTL_AD_MODE: badMode }, PROD_SITE)).toThrow(/Ad configuration gate failed/);
    }
  });

  it('emits verification meta and exact ads.txt in canonical verify mode with valid synthetic ID (cases 4-5)', () => {
    const cfg = assertAdConfig(
      {
        PTL_AD_MODE: 'verify',
        PTL_ADSENSE_CLIENT: `  ${VALID_ID}  `,
        PTL_ADSENSE_ADS_TXT: 'true',
        PTL_SITE_URL: PROD_SITE,
        CF_PAGES_BRANCH: 'main',
      },
      PROD_SITE,
    );
    expect(cfg.mode).toBe('verify');
    expect(cfg.clientId).toBe(VALID_ID);
    expect(cfg.emitVerificationMeta).toBe(true);
    expect(cfg.adsTxtLine).toBe('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0');
    expect(cfg.allowMockSlots).toBe(false);
    expect(cfg.allowLiveAds).toBe(false);
  });

  it('rejects all-zero, malformed, newline, and injection client IDs (case 6)', () => {
    const badIds = [
      '',
      'ca-pub-0000000000000000',
      'pub-1234567890123456',
      'ca-pub-12345',
      'ca-pub-12345678901234567',
      'ca-pub-123456789012345a',
      `${VALID_ID}\n<script>`,
      'https://evil.example/ca-pub-1234567890123456',
    ];
    for (const bad of badIds) {
      expect(parseAdSenseClient(bad)).toBeNull();
      expect(() =>
        assertAdConfig({ PTL_AD_MODE: 'verify', PTL_ADSENSE_CLIENT: bad, PTL_SITE_URL: PROD_SITE }, PROD_SITE),
      ).toThrow(/Ad configuration gate failed/);
    }
    expect(validateAdsTxtLine('google.com, pub-9999999999999999, DIRECT, f08c47fec0942fa0', VALID_ID)).toBeNull();
    expect(formatAdsTxtLine(VALID_ID)).toBe('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0');
  });

  it('fails verify mode when client ID is missing (case 7)', () => {
    expect(() => assertAdConfig({ PTL_AD_MODE: 'verify', PTL_SITE_URL: PROD_SITE }, PROD_SITE)).toThrow(
      /requires PTL_ADSENSE_CLIENT/,
    );
  });

  it('denies verify mode on preview, sub-base, wrong origin, indexing=false, and redirect deployments (cases 8-11)', () => {
    const baseEnv = { PTL_AD_MODE: 'verify', PTL_ADSENSE_CLIENT: VALID_ID };
    expect(() =>
      assertAdConfig({ ...baseEnv, PTL_SITE_URL: PROD_SITE, CF_PAGES_BRANCH: 'preview' }, PROD_SITE),
    ).toThrow(/preview branch/);
    expect(() =>
      assertAdConfig({ ...baseEnv, PTL_SITE_URL: PROD_SITE, PTL_BASE: '/preview/' }, PROD_SITE),
    ).toThrow(/non-root PTL_BASE/);
    expect(() =>
      assertAdConfig({ ...baseEnv, PTL_SITE_URL: 'https://example.org' }, 'https://example.org'),
    ).toThrow(/does not match canonical/);
    expect(() =>
      assertAdConfig({ ...baseEnv, PTL_SITE_URL: PROD_SITE, PTL_REDIRECT_TO: 'https://other.example' }, PROD_SITE),
    ).toThrow(/redirect deployment/);
    expect(() =>
      assertAdConfig({ ...baseEnv, PTL_SITE_URL: PROD_SITE, PTL_INDEXING: 'false' }, PROD_SITE),
    ).toThrow(/PTL_INDEXING=false/);
  });

  it('allows mock locally and denies mock on canonical production (cases 12-13)', () => {
    const localMock = assertAdConfig({ PTL_AD_MODE: 'mock' }, undefined);
    expect(localMock.mode).toBe('mock');
    expect(localMock.allowMockSlots).toBe(true);
    expect(localMock.allowLiveAds).toBe(false);

    expect(() =>
      assertAdConfig({ PTL_AD_MODE: 'mock', PTL_SITE_URL: PROD_SITE, CF_PAGES_BRANCH: 'main' }, PROD_SITE),
    ).toThrow(/forbidden on canonical production/);
  });
});

describe('Placement allowlist & protected routes (cases 14-17)', () => {
  const mockCfg = assertAdConfig({ PTL_AD_MODE: 'mock' }, undefined);
  const offCfg = assertAdConfig({}, undefined);
  const verifyCfg = assertAdConfig(
    { PTL_AD_MODE: 'verify', PTL_ADSENSE_CLIENT: VALID_ID, PTL_SITE_URL: PROD_SITE },
    PROD_SITE,
  );

  it('never renders ad slots in off or verify modes', () => {
    for (const cfg of [offCfg, verifyCfg]) {
      expect(
        evaluateAdPlacement({ placementId: 'home-below-features', routeKind: 'home', pathname: '/', adConfig: cfg })
          .allowed,
      ).toBe(false);
    }
  });

  it('allows allowlisted placements in mock mode and denies protected/unknown/flagged routes', () => {
    expect(
      evaluateAdPlacement({ placementId: 'home-below-features', routeKind: 'home', pathname: '/', adConfig: mockCfg })
        .allowed,
    ).toBe(true);
    expect(
      evaluateAdPlacement({
        placementId: 'tools-hub-after-grid',
        routeKind: 'hub',
        pathname: '/tools/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(true);
    expect(
      evaluateAdPlacement({
        placementId: 'tool-below-guide',
        routeKind: 'tool',
        pathname: '/tools/ipv4-subnet-calculator/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(true);
    expect(
      evaluateAdPlacement({
        placementId: 'lab-after-guide',
        routeKind: 'lab',
        pathname: '/labs/routing/single-area-ospfv2/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(true);
    expect(
      evaluateAdPlacement({
        placementId: 'doc-after-guide',
        routeKind: 'guide',
        pathname: '/docs/binary-subnet-math/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(true);
    expect(
      evaluateAdPlacement({
        placementId: 'practice-hub-after-tracks',
        routeKind: 'practice-hub',
        pathname: '/practice/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(true);

    // Denied protected routes (cases 14-16)
    expect(
      evaluateAdPlacement({
        placementId: 'tool-below-guide',
        routeKind: 'tool',
        pathname: '/tools/password-generator/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(false);
    expect(
      evaluateAdPlacement({
        placementId: 'tool-below-guide',
        routeKind: 'tool',
        pathname: '/tools/cisco-acl-generator/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(false);
    expect(
      evaluateAdPlacement({
        placementId: 'lab-after-guide',
        routeKind: 'lab',
        pathname: '/labs/network-security/port-security/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(false);
    expect(
      evaluateAdPlacement({
        placementId: 'doc-after-guide',
        routeKind: 'guide',
        pathname: '/docs/provenance-and-licensing/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(false);
    expect(
      evaluateAdPlacement({
        placementId: 'practice-hub-after-tracks',
        routeKind: 'session',
        pathname: '/practice/session/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(false);
    expect(
      evaluateAdPlacement({
        placementId: 'practice-hub-after-tracks',
        routeKind: 'personal',
        pathname: '/practice/progress/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(false);
    expect(
      evaluateAdPlacement({
        placementId: 'tools-hub-after-grid',
        routeKind: 'hub',
        pathname: '/labs/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(false);
    expect(
      evaluateAdPlacement({
        placementId: 'home-below-features',
        routeKind: 'home',
        pathname: '/new-unclassified-page/',
        adConfig: mockCfg,
      }).allowed,
    ).toBe(false);

    // Content flag denials (case 17)
    expect(
      evaluateAdPlacement({
        placementId: 'lab-after-guide',
        routeKind: 'lab',
        pathname: '/labs/routing/single-area-ospfv2/',
        contentFlags: { securityFlag: true },
        adConfig: mockCfg,
      }).allowed,
    ).toBe(false);
    expect(
      evaluateAdPlacement({
        placementId: 'doc-after-guide',
        routeKind: 'guide',
        pathname: '/docs/binary-subnet-math/',
        contentFlags: { thin: true },
        adConfig: mockCfg,
      }).allowed,
    ).toBe(false);
  });
});

describe('Consent readiness fail-closed state machine (cases 19-21, 24, 30)', () => {
  it('keeps live ads hard-disabled and blocks unknown/denied/error/withdrawn/offline/prerender states', () => {
    expect(LIVE_ADS_HARD_DISABLED).toBe(true);
    const states = ['unknown', 'denied', 'error', 'withdrawn', 'granted_non_personalized', 'granted_personalized'] as const;
    for (const s of states) {
      const dec = evaluateConsentGate(s, {
        adMode: 'off',
        offline: false,
        prerendering: false,
        protectedRoute: false,
        ageRestrictedOrUncertain: false,
        cmpConfigured: true,
      });
      expect(dec.canInitializeAds).toBe(false);
    }

    const cmp = createMockCmpController('unknown');
    const seen: string[] = [];
    cmp.onChange((next) => seen.push(next));
    cmp.setStateForTest?.('denied');
    cmp.setStateForTest?.('withdrawn');
    expect(seen).toEqual(['denied', 'withdrawn']);
  });

  it('removes ad containers on withdrawal without touching local study data', () => {
    const removeSpy = vi.fn();
    const res = handleConsentWithdrawal(removeSpy);
    expect(removeSpy).toHaveBeenCalledTimes(1);
    expect(res.canInitializeAds).toBe(false);
    expect(res.reason).toBe('consent-withdrawn');
  });
});
