import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const TOOL_SLUGS = [
  'ipv4-subnet-calculator',
  'ipv4-address-converter',
  'binary-to-dotted-decimal',
  'flsm-calculator',
  'vlsm-calculator',
  'subnet-wildcard-mask-calculator',
  'ip-route-summarization',
  'ip-range-to-cidr',
  'ip-address-classifier',
  'subnet-overlap-checker',
  'ipv6-cidr-calculator',
  'ipv6-address-converter',
  'ipv6-subnet-calculator',
  'ipv6-eui-64-generator',
  'cisco-acl-generator',
  'vlan-configuration-generator',
  'dhcp-configuration-generator',
  'static-route-generator',
  'ospf-cost-calculator',
  'stp-root-bridge-calculator',
  'router-on-a-stick-generator',
  'password-generator',
  'mac-address-converter',
  'number-base-converter',
  'bandwidth-transfer-calculator',
  'tcp-udp-port-reference',
  'ipv4-subnetting-practice',
  'vlsm-practice',
  'binary-conversion-practice',
  'ip-addressing-planner',
];

const SCREENSHOT_DIR = process.env.TOOL_SCREENSHOT_DIR || '';

test.describe('Tools hub and navigation integration', () => {
  test('reachable from header, homepage, and footer; lists all 75 tools and filters accurately', async ({ page, request }, info) => {
    await page.goto('/');
    if (info.project.name === 'mobile') {
      await page.locator('.menu-toggle').click();
      await expect(page.locator('#site-nav a', { hasText: 'Tools' })).toBeVisible();
      await page.keyboard.press('Escape');
    } else {
      await expect(page.locator('#site-nav a', { hasText: 'Tools' })).toBeVisible();
    }

    await expect(page.locator('.tools-invitation a', { hasText: 'View all 75 tools' })).toBeVisible();
    await expect(page.locator('.site-footer a', { hasText: 'Networking tools' })).toBeVisible();

    await page.goto('/tools/');
    const cards = page.locator('[data-tools-group] [data-tool-card]');
    await expect(cards).toHaveCount(75);

    // Search + category filter composition
    const topic = page.locator('[data-tools-topic]');
    if (await topic.isVisible()) await topic.selectOption('ipv6');
    else await page.locator('[data-tools-chip="ipv6"]').click();
    await expect(page.locator('[data-tools-group] [data-tool-card]:visible')).toHaveCount(4);
    await page.locator('[data-tools-search]').fill('eui');
    await expect(page.locator('[data-tools-group] [data-tool-card]:visible')).toHaveCount(1);

    // Zero results + reset
    await page.locator('[data-tools-search]').fill('zzzznotfound');
    await expect(page.locator('[data-tools-empty]')).toBeVisible();
    await page.locator('[data-tools-empty-reset]').click();
    await expect(page.locator('[data-tools-group] [data-tool-card]:visible')).toHaveCount(75);

    for (const slug of TOOL_SLUGS) {
      const res = await request.get(`/tools/${slug}/`);
      expect(res.status(), slug).toBe(200);
    }
  });

  test('tool links reveal their action without shifting and work with a single tap or Enter', async ({ page }, info) => {
    await page.goto('/tools/');
    const shortcut = page.locator('[data-tools-featured] [data-tool-card]').first();
    const card = page.locator('[data-tools-group] [data-tool-card]').first();
    const action = card.getByText('Open tool');
    await expect(action).toHaveCSS('opacity', '0');
    await expect(shortcut.getByText('Open tool')).toHaveCSS('opacity', '0');

    if (info.project.name === 'mobile') {
      await card.tap();
    } else {
      await page.evaluate(() => document.fonts.ready);
      const title = card.getByRole('heading');
      const before = await title.boundingBox();
      await card.hover();
      await expect(action).toHaveCSS('opacity', '1');
      expect(await title.boundingBox()).toEqual(before);
      await page.mouse.move(0, 0);
      await expect(action).toHaveCSS('opacity', '0');

      await page.locator('[data-tools-chip]').last().focus();
      await page.keyboard.press('Tab');
      await expect(shortcut).toBeFocused();
      await expect(shortcut.getByText('Open tool')).toHaveCSS('opacity', '1');
      await page.keyboard.press('Enter');
    }
    await expect(page).toHaveURL(/\/tools\/ipv4-subnet-calculator\/$/);
  });

  test('site-wide search dialog and Pagefind discover VLSM, IPv6, wildcard, and labs', async ({ page }) => {
    await page.goto('/tools/');
    await page.locator('[data-search-trigger]').click();
    const input = page.locator('#dialog-q');
    await input.fill('wildcard');
    await expect(page.locator('[data-search-dialog] .ls-opt').first()).toBeVisible({ timeout: 10_000 });
    const wcHrefs = await page.locator('[data-search-dialog] .ls-opt').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    expect(wcHrefs.some((h) => h.includes('/tools/subnet-wildcard-mask-calculator/'))).toBe(true);

    await input.fill('VLSM');
    await expect(page.locator('[data-search-dialog] .ls-opt').first()).toBeVisible();
    const vlsmHrefs = await page.locator('[data-search-dialog] .ls-opt').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    expect(vlsmHrefs.some((h) => h.includes('/tools/vlsm-calculator/'))).toBe(true);

    await page.goto('/search/?q=EUI-64');
    await expect(page.locator('.search-page [data-search-status]')).toContainText(/results? for/, { timeout: 10_000 });
    const pfHrefs = await page.locator('.search-page .search-result-title').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
    expect(pfHrefs.some((h) => h.includes('/tools/ipv6-eui-64-generator/'))).toBe(true);
  });
});

test.describe('All 30 tool pages functional smoke', () => {
  test('every tool boots with real output, handles errors cleanly, and produces zero console/network errors', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'run exhaustive 30-route smoke once on desktop');
    test.setTimeout(120_000);

    const consoleErrors: string[] = [];
    const failedResponses: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`${page.url()}: ${m.text()}`);
    });
    page.on('pageerror', (e) => consoleErrors.push(`${page.url()}: ${e.message}`));
    page.on('response', (res) => {
      if (res.status() >= 400) failedResponses.push(`${res.status()} ${res.url()}`);
    });

    for (const slug of TOOL_SLUGS) {
      await page.goto(`/tools/${slug}/`);
      const ws = page.locator('[data-tool-workspace][data-ready="true"]');
      await expect(ws, slug).toBeVisible();
      await expect(ws).not.toContainText('Loading interactive tool');
    }

    expect(consoleErrors).toEqual([]);
    expect(failedResponses).toEqual([]);
  });
});

test.describe('Deep interactive tool checks', () => {
  test('T01 32-bit visualizer, bitwise AND toggle, invalid input error, and reset', async ({ page }) => {
    await page.goto('/tools/ipv4-subnet-calculator/');
    await expect(page.locator('.bit-cell')).toHaveCount(32);
    await expect(page.locator('[data-tool-workspace]')).toContainText('192.168.1.128/26');
    await page.getByRole('button', { name: 'Show bitwise AND' }).click();
    await expect(page.locator('[data-tool-workspace]')).toContainText('Network AND:');

    await page.locator('#t01-address').fill('999.1.1.1/24');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.locator('#t01-address')).toHaveAttribute('aria-invalid', 'true');

    await page.getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('#t01-address')).toHaveValue('');
  });

  test('T04 FLSM /0 -> /30 pagination and T13 IPv6 ::/0 -> /128 index jump without freeze', async ({ page }) => {
    await page.goto('/tools/flsm-calculator/');
    await page.locator('#t04-parent').fill('0.0.0.0/0');
    await page.locator('#t04-subnets').fill('1073741824');
    await page.getByRole('button', { name: 'Calculate' }).click();
    await expect(page.locator('[data-tool-workspace]')).toContainText('1073741824');
    await page.getByRole('button', { name: 'Last page' }).click();
    await expect(page.locator('[data-tool-workspace]')).toContainText('255.255.255.252/30');

    await page.goto('/tools/ipv6-subnet-calculator/');
    await page.getByRole('button', { name: '::/0 -> /128' }).click();
    await expect(page.locator('[data-tool-workspace]')).toContainText('340282366920938463463374607431768211456');
    await page.getByLabel('Jump to 1-based subnet index').fill('5');
    await page.getByRole('button', { name: 'Jump to index' }).click();
    await expect(page.locator('[data-tool-workspace]')).toContainText('Index #5: ::4/128');
  });

  test('T05 VLSM overflow, T07 summary warning, T15 injection block, T22 no persistence, T26 port search', async ({ page }) => {
    await page.goto('/tools/vlsm-calculator/');
    await expect(page.locator('.alloc-bar')).toBeVisible();
    await page.locator('#vlsm-hosts-r1').fill('500');
    await page.getByRole('button', { name: 'Allocate VLSM' }).click();
    await expect(page.locator('.tool-banner-err')).toContainText('Insufficient address space');

    await page.goto('/tools/ip-route-summarization/');
    await page.getByRole('button', { name: 'Non-adjacent example' }).click();
    await expect(page.locator('.tool-banner-warn')).toContainText('512 extra address');

    await page.goto('/tools/cisco-acl-generator/');
    await page.locator('#t15-name').fill('BAD NAME;reload');
    await page.getByRole('button', { name: 'Generate ACL' }).click();
    await expect(page.locator('.tool-banner-err')).toBeVisible();

    await page.goto('/tools/password-generator/');
    const firstPw = await page.locator('.tool-row-card code').first().textContent();
    expect(firstPw?.length).toBe(20);
    const storageKeys = await page.evaluate(() => Object.keys(localStorage));
    expect(storageKeys.filter((k) => k !== 'ptl-theme')).toEqual([]);

    await page.goto('/tools/tcp-udp-port-reference/');
    await page.locator('#t26-q').fill('QUIC');
    await expect(page.locator('tbody tr')).toHaveCount(1);
    await expect(page.locator('tbody')).toContainText('443');
  });

  test('T30 planner conflict check and CSV export + T27 practice hint/reveal/timer', async ({ page }) => {
    await page.goto('/tools/ip-addressing-planner/');
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ]);
    const csvPath = await download.path();
    expect(csvPath).toBeTruthy();
    const csvText = fs.readFileSync(csvPath!, 'utf8');
    expect(csvText).toContain('"Management VLAN"');
    expect(csvText).toContain('"192.168.10.0/24"');

    await page.goto('/tools/ipv4-subnetting-practice/');
    await page.getByRole('button', { name: 'Show hint' }).click();
    await expect(page.locator('[data-tool-workspace]')).toContainText('Hint:');
    await page.getByRole('button', { name: 'Reveal solution' }).click();
    await expect(page.locator('[data-tool-workspace]')).toContainText('Score: 0 / 1');
    await page.getByRole('button', { name: 'Enable timer (off)' }).click();
    await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  });

  test('T49 STP simulator, T50 IOS config linter, T51 subnet tree splitter, and shareable URL preset', async ({ page }) => {
    await page.goto('/tools/ipv4-subnet-calculator/?net=10.10.20.5/28');
    await expect(page.locator('#t01-address')).toHaveValue('10.10.20.5/28');
    await expect(page.locator('[data-tool-workspace]')).toContainText('10.10.20.0/28');

    await page.goto('/tools/stp-topology-simulator/');
    await expect(page.locator('[data-tool-workspace]')).toContainText('SW1-Core');
    await expect(page.locator('[data-tool-workspace]')).toContainText('Alternate');

    await page.goto('/tools/ios-config-fault-linter/');
    await expect(page.locator('[data-tool-workspace]')).toContainText('ipv6 unicast-routing');
    await page.getByRole('button', { name: 'Load faulty sample' }).click();
    const totals = '4 errors, 5 warnings, 0 notices';
    await expect(page.locator('[data-tool-workspace]')).toContainText(totals);
    const example = page.locator('.tool-worked-card');
    await expect(example).toContainText(totals);
    await expect(example).toContainText('0.0.0.255');
    await expect(example).toContainText('0.0.0.3');
    await expect(example).not.toContainText('`');

    await page.goto('/tools/visual-subnet-tree-splitter/');
    await expect(page.locator('.tool-worked-card')).not.toContainText('`');
    await expect(page.locator('[data-tool-workspace]')).toContainText('192.168.10.0/25');
    await page.getByRole('button', { name: 'Split', exact: true }).first().click();
    await expect(page.locator('[data-tool-workspace]')).toContainText('192.168.10.0/26');
  });
});

test.describe('Responsive, themes, reduced-motion, JS-off, and accessibility', () => {
  const WIDTHS = [320, 390, 768, 1024, 1440];
  const CHECK_ROUTES = [
    '/tools/',
    '/tools/ipv4-subnet-calculator/',
    '/tools/vlsm-calculator/',
    '/tools/ipv6-subnet-calculator/',
    '/tools/cisco-acl-generator/',
    '/tools/ipv4-subnetting-practice/',
    '/tools/ip-addressing-planner/',
  ];

  test('no horizontal page overflow across 320..1440 widths', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'viewport tested explicitly');
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of CHECK_ROUTES) {
        await page.goto(route);
        const scrollDiff = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(scrollDiff, `${route} @${width}`).toBeLessThanOrEqual(0);
      }
    }
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`axe WCAG 2.2 AA passes in ${scheme} mode`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'axe runs once per theme');
      await page.emulateMedia({ colorScheme: scheme });
      for (const route of CHECK_ROUTES) {
        await page.goto(route);
        if (route !== '/tools/') await expect(page.locator('[data-tool-workspace][data-ready="true"]')).toBeVisible();
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        const summary = results.violations.map((v) => `${v.impact} ${v.id}: ${v.nodes[0]?.target.join(' ')}`);
        expect(results.violations, `${route} (${scheme}): ${summary.join('\n')}`).toEqual([]);
      }
    });
  }

  test('JS disabled hides fake controls and shows static reference + noscript notice', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/tools/ipv4-subnet-calculator/');
    await expect(page.locator('.tool-noscript')).toBeVisible();
    await expect(page.locator('[data-tool-workspace]')).toBeHidden();
    await expect(page.locator('#how-it-works-title')).toBeVisible();
    await ctx.close();
  });

  test('reduced motion disables transitions on tool cards', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('/tools/');
    const dur = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.tool-card')!).transitionDuration));
    expect(dur).toBeLessThan(0.001);
    await ctx.close();
  });

  test('capture screenshots when TOOL_SCREENSHOT_DIR is set', async ({ page }, info) => {
    test.skip(!SCREENSHOT_DIR || info.project.name !== 'desktop', 'screenshot capture pass');
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const targets: [string, string][] = [
      ['hub', '/tools/'],
      ['ipv4-subnet', '/tools/ipv4-subnet-calculator/'],
      ['vlsm', '/tools/vlsm-calculator/'],
      ['practice', '/tools/ipv4-subnetting-practice/'],
      ['cisco-acl', '/tools/cisco-acl-generator/'],
      ['planner', '/tools/ip-addressing-planner/'],
    ];

    for (const theme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: theme });
      await page.setViewportSize({ width: 1280, height: 900 });
      for (const [name, route] of targets) {
        await page.goto(route);
        if (route !== '/tools/') await expect(page.locator('[data-tool-workspace][data-ready="true"]')).toBeVisible();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${name}-desktop-${theme}.png`), fullPage: true });
      }
      await page.setViewportSize({ width: 390, height: 844 });
      for (const [name, route] of targets.slice(0, 3)) {
        await page.goto(route);
        if (route !== '/tools/') await expect(page.locator('[data-tool-workspace][data-ready="true"]')).toBeVisible();
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${name}-mobile-${theme}.png`), fullPage: true });
      }
    }
  });
});
