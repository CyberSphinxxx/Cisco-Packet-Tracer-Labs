import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = process.env.ADSENSE_SCREENSHOT_DIR || '';

const TRUST_PAGES = ['/about/', '/privacy/', '/terms/', '/contact/', '/help/'];
const PROTECTED_ROUTES = [
  '/practice/session/',
  '/practice/results/',
  '/practice/progress/',
  '/practice/sets/ccna-v1-1-mock-1/',
  '/tools/password-generator/',
  '/tools/cisco-acl-generator/',
  '/labs/network-security/port-security/',
  '/network-explorer/',
  '/about/',
  '/privacy/',
  '/terms/',
  '/contact/',
  '/help/',
  '/search/?q=VLAN',
];
const REPRESENTATIVE_ROUTES = [
  '/',
  '/tools/',
  '/tools/ipv4-subnet-calculator/',
  '/labs/routing/single-area-ospfv2/',
  '/docs/binary-subnet-math/',
  '/practice/',
];
const REVIEWED_MOCK_ROUTE = '/docs/binary-subnet-math/';

const AD_MODE = process.env.PTL_AD_MODE || 'off';

test.describe('Trust, privacy, legal pages & footer navigation', () => {
  test('footer columns and trust links are reachable on desktop and mobile without header clutter', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/');
    for (const heading of ['Learn', 'Practice & Tools', 'Resources & Support', 'Transparency & Policies']) {
      await expect(page.locator('.site-footer .footer-col-heading', { hasText: heading })).toBeVisible();
    }
    const footerLabels = [
      'About itnetworking',
      'Privacy Policy',
      'Terms of Use',
      'Licensing & Credits',
      'Non-Affiliation Notice',
      'Accessibility Statement',
      'Privacy & Cookie Settings',
      'FAQ & Help',
      'Contact & Corrections',
      'Back to top',
    ];
    for (const label of footerLabels) {
      await expect(page.locator('.site-footer a', { hasText: label })).toBeVisible();
    }
    await expect(page.locator('.site-footer [data-privacy-settings-link]')).toHaveCount(1);
    // Header top-level nav remains clean (6 links)
    await expect(page.locator('#site-nav ul a')).toHaveCount(6);

    await page.setViewportSize({ width: 390, height: 844 });
    for (const label of footerLabels) {
      await expect(page.locator('.site-footer a', { hasText: label })).toBeVisible();
    }

    for (const routePath of TRUST_PAGES) {
      const res = await page.goto(routePath);
      expect(res?.status(), routePath).toBe(200);
      await expect(page.locator('main h1')).toBeVisible();
      if (SCREENSHOT_DIR && AD_MODE !== 'mock') {
        fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
        const slug = routePath.replace(/^\/|\/$/g, '') || 'home';
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, `off_${slug}.png`), fullPage: true });
      }
    }
  });

  test('Privacy & Cookie Settings footer link opens disclosure without deleting local learning records', async ({ page }) => {
    await page.goto('/practice/');
    await page.evaluate(() => {
      localStorage.setItem('ptl-theme', 'dark');
      localStorage.setItem('ptl-practice:prefs:v1', JSON.stringify({ schemaVersion: 1, preferredMode: 'study' }));
    });
    const settingsLink = page.locator('.site-footer [data-privacy-settings-link]');
    await settingsLink.scrollIntoViewIfNeeded();
    await settingsLink.click();
    await expect(page).toHaveURL(/\/privacy\/#privacy-settings$/);
    const settingsBox = page.locator('#privacy-settings');
    await expect(settingsBox).toBeVisible();
    await expect(settingsBox).toContainText('Live advertising is inactive');
    await expect(settingsBox).toContainText('never deletes your Practice Center history');
    const stored = await page.evaluate(() => ({
      theme: localStorage.getItem('ptl-theme'),
      prefs: localStorage.getItem('ptl-practice:prefs:v1'),
    }));
    expect(stored.theme).toBe('dark');
    expect(stored.prefs).toContain('"preferredMode":"study"');
  });

  test('FAQ & Help disclosures expand via click and keyboard', async ({ page }) => {
    await page.goto('/help/');
    const firstSummary = page.locator('.faq-item summary').first();
    const firstDetails = page.locator('.faq-item').first();
    await expect(firstDetails).not.toHaveAttribute('open', '');
    await firstSummary.click();
    await expect(firstDetails).toHaveAttribute('open', '');
    await firstSummary.focus();
    await page.keyboard.press('Enter');
    await expect(firstDetails).not.toHaveAttribute('open', '');
  });

  test('trust pages are readable with JavaScript disabled (case 28)', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    for (const routePath of TRUST_PAGES) {
      await page.goto(routePath);
      await expect(page.locator('main h1')).toBeVisible();
      const textLen = await page.evaluate(() => document.querySelector('main')?.textContent?.trim().length ?? 0);
      expect(textLen, routePath).toBeGreaterThan(250);
    }
    await ctx.close();
  });

  test('trust pages identify the operator and provide private and public contact channels', async ({ page }) => {
    await page.goto('/about/');
    await expect(page.locator('main')).toContainText('John Lemar Gonzales');
    for (const route of ['/privacy/', '/contact/']) {
      await page.goto(route);
      await expect(page.locator('main a[href="mailto:johnlemargonzales@gmail.com"]').first()).toBeVisible();
      await expect(page.locator('main')).not.toContainText(/pending configuration|not yet configured/i);
    }
    await expect(page.getByRole('link', { name: 'Open a GitHub Issue' })).toBeVisible();
    await page.goto('/privacy/');
    await expect(page.locator('time[datetime="2026-12-10"]')).toBeVisible();
    await expect(page.locator('main')).toContainText('hosting request metadata');
  });

  test('related resources use readable headings on reviewed educational pages', async ({ page }) => {
    await page.goto(REVIEWED_MOCK_ROUTE);
    await expect(page.getByRole('heading', { name: 'Practice, tools & related labs' })).toBeVisible();
    await page.goto('/labs/routing/single-area-ospfv2/');
    await expect(page.getByRole('heading', { name: 'Related tools, practice & topic hubs' })).toBeVisible();
    await page.goto('/practice/sets/ccna-v1-1-domain-1/');
    await expect(page.getByRole('heading', { name: 'Topic hubs & printable cheat sheets' })).toBeVisible();
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`Axe WCAG 2.2 AA clean on trust pages (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const routePath of TRUST_PAGES) {
        await page.goto(routePath);
        if (routePath === '/help/') {
          await page.evaluate(() => document.querySelectorAll('main details').forEach((d) => ((d as HTMLDetailsElement).open = true)));
        }
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        expect(
          results.violations.map((v) => `${v.impact} ${v.id}: ${v.nodes[0]?.target.join(' ')}`),
          `${routePath} (${scheme})`,
        ).toEqual([]);
      }
    });
  }

  for (const width of [320, 390, 768, 1280, 1440]) {
    test(`trust pages have zero horizontal overflow at ${width}px`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'runs across explicit viewports on desktop project');
      await page.setViewportSize({ width, height: 900 });
      for (const routePath of TRUST_PAGES) {
        await page.goto(routePath);
        const scroll = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(scroll, `${routePath} @${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }
});

test.describe('Ad-free guarantees, third-party network isolation & local data persistence', () => {
  test('zero third-party network requests on all routes and zero ad slots in off mode', async ({ page }) => {
    const thirdPartyUrls: string[] = [];
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
        thirdPartyUrls.push(req.url());
      }
    });

    for (const routePath of [...REPRESENTATIVE_ROUTES, ...PROTECTED_ROUTES]) {
      await page.goto(routePath);
      if (AD_MODE !== 'mock') {
        await expect(page.locator('[data-ad-slot]'), routePath).toHaveCount(0);
      }
    }
    expect(thirdPartyUrls).toEqual([]);
  });

  test('local theme and Practice Center data persist across legal page navigation (cases 24 & 30)', async ({ page }) => {
    await page.goto('/practice/');
    await page.evaluate(() => {
      localStorage.setItem('ptl-theme', 'dark');
      localStorage.setItem('ptl-practice:prefs:v1', JSON.stringify({ schemaVersion: 1, preferredMode: 'study' }));
    });
    await page.goto('/privacy/');
    await page.goto('/terms/');
    await page.goto('/practice/progress/');
    const stored = await page.evaluate(() => ({
      theme: localStorage.getItem('ptl-theme'),
      prefs: localStorage.getItem('ptl-practice:prefs:v1'),
    }));
    expect(stored.theme).toBe('dark');
    expect(stored.prefs).toContain('"preferredMode":"study"');
  });

  test('mock mode renders inert labeled slots only on allowlisted routes without 320px overflow (cases 12, 14-18)', async ({
    page,
  }, info) => {
    test.skip(AD_MODE !== 'mock', 'mock-mode verification runs during PTL_AD_MODE=mock matrix pass');
    test.skip(info.project.name !== 'desktop', 'runs across explicit viewports on desktop project');

    for (const routePath of [...PROTECTED_ROUTES, ...REPRESENTATIVE_ROUTES.filter((route) => route !== REVIEWED_MOCK_ROUTE)]) {
      await page.goto(routePath);
      await expect(page.locator('[data-ad-slot]'), `protected ${routePath}`).toHaveCount(0);
    }

    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const routePath of [REVIEWED_MOCK_ROUTE]) {
        await page.goto(routePath);
        const slots = page.locator('[data-ad-slot]');
        await expect(slots, `allowlisted ${routePath}`).toHaveCount(1);
        await expect(slots.first()).toHaveAttribute('data-ad-mode', 'mock');
        await expect(slots.first()).toContainText('Advertisement preview (no live ads)');
        const pointerEvents = await slots.first().evaluate((el) => getComputedStyle(el).pointerEvents);
        expect(pointerEvents).toBe('none');
        const scroll = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(scroll, `mock ${routePath} @${width}px`).toBeLessThanOrEqual(0);
        if (SCREENSHOT_DIR && (width === 320 || width === 1440)) {
          fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
          await slots.first().scrollIntoViewIfNeeded();
          await page.screenshot({ path: path.join(SCREENSHOT_DIR, `mock_guide_${width}.png`), fullPage: false });
        }
      }
    }
  });
});
