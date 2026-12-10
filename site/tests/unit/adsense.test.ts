import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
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

const PROD_SITE = 'https://netwaypoint.com';
const VALID_ID = 'ca-pub-1234567890123456'; // Local test fixture only.
const DEPLOYMENT = { CF_PAGES: '1', CF_PAGES_BRANCH: 'main', CF_PAGES_URL: 'https://a1b2c3d4.itnetworking.pages.dev' };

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
    for (const badMode of ['live', 'on', 'true', 'production', 'staging', 'mock\n']) {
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
        ...DEPLOYMENT,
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
      `${VALID_ID}\n`,
      'https://evil.example/ca-pub-1234567890123456',
    ];
    for (const bad of badIds) {
      expect(parseAdSenseClient(bad)).toBeNull();
      expect(() =>
        assertAdConfig({ ...DEPLOYMENT, PTL_AD_MODE: 'verify', PTL_ADSENSE_CLIENT: bad, PTL_SITE_URL: PROD_SITE }, PROD_SITE),
      ).toThrow(/Ad configuration gate failed/);
    }
    expect(validateAdsTxtLine('google.com, pub-9999999999999999, DIRECT, f08c47fec0942fa0', VALID_ID)).toBeNull();
    expect(formatAdsTxtLine(VALID_ID)).toBe('google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0');
  });

  it('fails verify mode when client ID is missing (case 7)', () => {
    expect(() => assertAdConfig({ ...DEPLOYMENT, PTL_AD_MODE: 'verify', PTL_SITE_URL: PROD_SITE }, PROD_SITE)).toThrow(
      /requires PTL_ADSENSE_CLIENT/,
    );
  });

  it('denies verify mode on preview, sub-base, wrong origin, indexing=false, and redirect deployments (cases 8-11)', () => {
    const baseEnv = { ...DEPLOYMENT, PTL_AD_MODE: 'verify', PTL_ADSENSE_CLIENT: VALID_ID };
    expect(() =>
      assertAdConfig({ ...baseEnv, PTL_SITE_URL: PROD_SITE, CF_PAGES_BRANCH: 'preview' }, PROD_SITE),
    ).toThrow(/preview branch/);
    expect(() =>
      assertAdConfig({ ...baseEnv, PTL_SITE_URL: PROD_SITE, PTL_BASE: '/preview/' }, PROD_SITE),
    ).toThrow(/non-root PTL_BASE/);
    expect(() =>
      assertAdConfig({ ...baseEnv, PTL_SITE_URL: 'https://example.org' }, 'https://example.org'),
    ).toThrow(/must match canonical/);
    expect(() =>
      assertAdConfig({ ...baseEnv, PTL_SITE_URL: 'https://itnetworking.pages.dev' }, 'https://itnetworking.pages.dev'),
    ).toThrow(/must match canonical/);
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
    ).toThrow(/requires a local build/);
  });

  it('rejects deployed mock output and verification on unproven or mismatched projects', () => {
    const verify = { PTL_AD_MODE: 'verify', PTL_ADSENSE_CLIENT: VALID_ID };
    expect(() => assertAdConfig(verify, PROD_SITE)).toThrow(/Cloudflare Pages production project/);
    expect(() => assertAdConfig({ ...DEPLOYMENT, ...verify, CF_PAGES_URL: 'https://other-project.pages.dev' }, PROD_SITE)).toThrow(/Cloudflare Pages production project/);
    expect(assertAdConfig({ ...DEPLOYMENT, ...verify, CF_PAGES_URL: 'https://netwaypoint.com', PTL_SITE_URL: PROD_SITE }, PROD_SITE).emitVerificationMeta).toBe(true);
    expect(() => assertAdConfig({ ...DEPLOYMENT, ...verify, PTL_SITE_URL: `${PROD_SITE}/elsewhere` }, PROD_SITE)).toThrow(/must match canonical/);
    expect(() => assertAdConfig({ ...DEPLOYMENT, ...verify, PTL_PRODUCTION_BRANCH: 'preview' }, PROD_SITE)).toThrow(/production branch must be main/);
    expect(() => assertAdConfig({ ...DEPLOYMENT, ...verify, PTL_CANONICAL_ORIGIN: 'https://other-project.pages.dev' }, 'https://other-project.pages.dev')).toThrow(/must match canonical/);
    expect(() => assertAdConfig({ ...DEPLOYMENT, ...verify, PTL_ADSENSE_ADS_TXT: 'yes' }, PROD_SITE)).toThrow(/must be true or false/);
    expect(parseAdSenseClient(`${VALID_ID}\n`)).toBeNull();
    expect(() => assertAdConfig({ PTL_AD_MODE: 'mock', CF_PAGES_BRANCH: 'preview' })).toThrow(/requires a local build/);
  });
});

describe('Completed placement reviews', () => {
  const mockCfg = assertAdConfig({ PTL_AD_MODE: 'mock' });
  const repoRoot = fileURLToPath(new URL('../../../', import.meta.url));
  const reviewedGuide = {
    placementId: 'doc-after-guide',
    routeKind: 'guide',
    pathname: '/docs/binary-subnet-math/',
    repoRoot,
    adConfig: mockCfg,
  } as const;

  it('renders only the reviewed placement in mock mode', () => {
    expect(evaluateAdPlacement(reviewedGuide).allowed).toBe(true);
    expect(evaluateAdPlacement({ ...reviewedGuide, adConfig: assertAdConfig({}) }).allowed).toBe(false);
    const verify = assertAdConfig({ ...DEPLOYMENT, PTL_AD_MODE: 'verify', PTL_ADSENSE_CLIENT: VALID_ID }, PROD_SITE);
    expect(evaluateAdPlacement({ ...reviewedGuide, adConfig: verify }).allowed).toBe(false);
  });

  it('tracks the advertising policy inventory under maintenance/policies/', () => {
    const invPath = join(repoRoot, 'maintenance', 'policies', 'advertising-inventory.json');
    expect(() => readFileSync(invPath, 'utf8')).not.toThrow();
  });

  it('denies valid-looking new guides, tools and labs and keeps protected and flagged routes excluded', () => {
    for (const assessment of [
      { ...reviewedGuide, pathname: '/docs/newly-published-guide/' },
      { ...reviewedGuide, pathname: '//docs/binary-subnet-math/' },
      { ...reviewedGuide, base: '/fixture/' },
      { ...reviewedGuide, pathname: '/tools/new-calculator/', placementId: 'tool-below-guide', routeKind: 'tool' },
      { ...reviewedGuide, pathname: '/labs/routing/new-routing-lab/', placementId: 'lab-after-guide', routeKind: 'lab' },
      { ...reviewedGuide, pathname: '/tools/password-generator/', placementId: 'tool-below-guide', routeKind: 'tool' },
      { ...reviewedGuide, pathname: '/labs/network-security/port-security/', placementId: 'lab-after-guide', routeKind: 'lab' },
      { ...reviewedGuide, pathname: '/practice/progress/', routeKind: 'personal' },
      { ...reviewedGuide, pathname: '/privacy/', routeKind: 'legal' },
      { ...reviewedGuide, contentFlags: { securityFlag: true } },
      { ...reviewedGuide, contentFlags: { thin: true } },
    ] as const) {
      expect(evaluateAdPlacement(assessment).allowed, assessment.pathname).toBe(false);
    }
  });

  it('requires re-review of source changes or missing review input', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'ptl-ad-review-'));
    try {
      expect(evaluateAdPlacement({ ...reviewedGuide, repoRoot: tempDir }).reason).toBe('missing-reviewed-content');
      mkdirSync(join(tempDir, 'docs'));
      writeFileSync(join(tempDir, 'docs', 'binary-subnet-math.md'), 'Edited after review');
      expect(evaluateAdPlacement({ ...reviewedGuide, repoRoot: tempDir }).reason).toBe('content-review-outdated');
    } finally {
      rmSync(tempDir, { recursive: true, force: true });
    }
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

describe('adsense-audit CLI base-path awareness', () => {
  const siteRoot = fileURLToPath(new URL('../../', import.meta.url));
  const auditScript = join(siteRoot, 'scripts', 'adsense-audit.mjs');

  it('validates base-prefixed trust links for non-root --base /preview/ and fails if a trust link is missing', () => {
    const dist = mkdtempSync(join(tmpdir(), 'ptl-adsense-base-'));
    try {
      const trustFooter =
        '<a href="/preview/about/">About</a><a href="/preview/privacy/">Privacy</a><a href="/preview/terms/">Terms</a><a href="/preview/contact/">Contact</a>';
      const csp =
        "default-src 'self'; connect-src 'self'; frame-ancestors 'none'";
      writeFileSync(join(dist, '_headers'), `/*\n  Content-Security-Policy: ${csp}\n`);
      writeFileSync(
        join(dist, 'index.html'),
        `<!doctype html><html><head><meta name="robots" content="noindex"></head><body>${trustFooter}</body></html>`,
      );
      for (const page of ['about', 'privacy', 'terms', 'contact', 'help']) {
        mkdirSync(join(dist, page), { recursive: true });
        const extra = page === 'privacy' ? '<p>Advertising is currently disabled</p>' : '';
        writeFileSync(
          join(dist, page, 'index.html'),
          `<!doctype html><html><head><meta name="robots" content="noindex"></head><body>${extra}${trustFooter}</body></html>`,
        );
      }

      const passRun = spawnSync(
        process.execPath,
        [auditScript, '--dist', dist, '--mode', 'off', '--base', '/preview/'],
        { encoding: 'utf8', cwd: siteRoot },
      );
      expect(passRun.status, passRun.stderr).toBe(0);
      expect(passRun.stdout).toContain('"base": "/preview/"');

      // Missing trust link must still fail (assertion is never bypassed)
      writeFileSync(
        join(dist, 'index.html'),
        '<!doctype html><html><head><meta name="robots" content="noindex"></head><body><a href="/preview/about/">About</a></body></html>',
      );
      const failRun = spawnSync(
        process.execPath,
        [auditScript, '--dist', dist, '--mode', 'off', '--base', '/preview/'],
        { encoding: 'utf8', cwd: siteRoot },
      );
      expect(failRun.status).toBe(1);
      expect(failRun.stderr).toContain('missing footer/page trust link to /preview/privacy/');
    } finally {
      rmSync(dist, { recursive: true, force: true });
    }
  });
});
