import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const SCREENSHOT_DIR = process.env.PRACTICE_SCREENSHOT_DIR || '';

function trackConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  return errors;
}

async function assertNoHorizontalOverflow(page: Page, routeLabel: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `${routeLabel}: horizontal overflow (${metrics.scrollWidth} > ${metrics.innerWidth})`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
}

async function jumpToQuestion(page: Page, num: number) {
  await expect(page.locator('[data-question-stage]')).toBeVisible();
  const desktopNav = page.locator('.prac-nav-panel .prac-nav-num', { hasText: new RegExp(`^${num}$`) });
  if (await desktopNav.isVisible()) {
    await desktopNav.click();
    return;
  }
  await page.locator('[data-mobile-nav-open]').click();
  await page.locator('[data-nav-dialog-grid] .prac-nav-num', { hasText: new RegExp(`^${num}$`) }).click();
}

test.describe('Practice Center discovery, filters, and navigation', () => {
  test('header nav, hub onboarding, filters, and CCNA blueprint switcher work without errors', async ({ page }) => {
    const errors = trackConsoleErrors(page);

    await page.goto('/');
    const menuToggle = page.locator('.menu-toggle');
    if (await menuToggle.isVisible()) {
      await menuToggle.click();
    }
    const practiceNav = page.locator('.site-nav a', { hasText: 'Practice' }).first();
    await expect(practiceNav).toBeVisible();
    await practiceNav.click();
    await expect(page).toHaveURL(/\/practice\/$/);

    await expect(page.locator('[data-hub-starter]')).toBeVisible();
    await expect(page.locator('[data-prac-status]')).toContainText(/Showing (?:all )?49/);
    await expect(page.locator('.prac-catalog-group')).toHaveCount(6);

    // Filter by topic
    await page.locator('[data-prac-track]').selectOption('topic');
    await expect(page.locator('[data-prac-status]')).toContainText('Showing 12 of 49');
    await expect(page.locator('.prac-catalog-group:not([hidden])')).toHaveCount(1);

    // Text filter within topic
    await page.locator('[data-prac-q]').fill('OSPF');
    await expect(page.locator('[data-prac-status]')).toContainText('Showing 1 of 49');

    // Reset filters
    await page.locator('[data-prac-reset]').click();
    await expect(page.locator('[data-prac-status]')).toContainText(/Showing (?:all )?49/);
    await expect(page.locator('.prac-catalog-group:not([hidden])')).toHaveCount(6);

    // Visit CCNA track & toggle v1.1 / v2.0 blueprints
    await page.goto('/practice/ccna/');
    const v11Tab = page.locator('[data-bp-tab="ccna-v1.1"]');
    const v20Tab = page.locator('[data-bp-tab="ccna-v2.0"]');
    await expect(v11Tab).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-bp-panel="ccna-v1.1"]')).toBeVisible();
    await expect(page.locator('[data-bp-panel="ccna-v2.0"]')).toBeHidden();

    await v20Tab.click();
    await expect(v20Tab).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[data-bp-panel="ccna-v2.0"]')).toBeVisible();
    await expect(page.locator('[data-bp-panel="ccna-v1.1"]')).toBeHidden();

    // Verify all other track hubs render non-empty cards cleanly
    for (const p of ['/practice/courses/', '/practice/topics/', '/practice/skills/', '/practice/troubleshooting/']) {
      await page.goto(p);
      await expect(page.locator('.prac-set-card, .prac-exam-row').first()).toBeVisible();
    }

    expect(errors).toEqual([]);
  });
});

test.describe('Practice runner: item types, study checks, resume, timed isolation, and results', () => {
  test('study mode handles input, single, matching, multi, flag/bookmark, reload resume, and results', async ({ page }) => {
    const errors = trackConsoleErrors(page);

    await page.goto('/practice/sets/topic-binary-hex/');
    await page.locator('input[name="launch-mode"][value="study"]').check();
    // Uncheck shuffle so deterministic item order is tested
    await page.locator('[data-opt-shuffle-q]').uncheck();
    await page.locator('[data-opt-shuffle-o]').uncheck();
    await page.locator('[data-launch-start]').click();

    await expect(page).toHaveURL(/\/practice\/session\/\?attempt=/);
    await expect(page.locator('[data-question-stage]')).toBeVisible();

    // Q1: input ("214")
    await page.locator('.prac-text-input').fill('214');
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('.prac-feedback')).toContainText('Correct');

    // Flag and bookmark Q1
    await page.getByRole('button', { name: 'Flag', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Flagged', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Bookmark', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Saved', exact: true })).toBeVisible();

    // Jump to Q10 (matching) via navigator button 10
    await jumpToQuestion(page, 10);
    await expect(page.locator('.prac-match-list')).toBeVisible();
    const matchSelects = page.locator('.prac-match-row select');
    const matchCount = await matchSelects.count();
    expect(matchCount).toBe(4);
    await matchSelects.nth(0).selectOption('c1');
    await matchSelects.nth(1).selectOption('c2');
    await matchSelects.nth(2).selectOption('c3');
    await matchSelects.nth(3).selectOption('c4');
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('.prac-feedback')).toContainText('Correct');

    // Reload mid-session and confirm cursor (Q10) and Q1 flag persist via IndexedDB
    await page.reload();
    await expect(page.locator('[data-runner-counter]')).toContainText('10 / 15');
    if (await page.locator('.prac-nav-panel').isVisible()) {
      await expect(page.locator('.prac-nav-panel .prac-nav-num').first()).toHaveClass(/is-flagged/);
    }

    // Jump to Q13 (multi) and select 2 options
    await jumpToQuestion(page, 13);
    const multiBoxes = page.locator('.prac-option input[type="checkbox"]');
    await multiBoxes.nth(0).check();
    await multiBoxes.nth(1).check();
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('.prac-feedback')).toContainText('Correct');

    // Submit assessment
    await page.locator('[data-open-submit]').click();
    await expect(page.locator('[data-submit-dialog]')).toBeVisible();
    await page.locator('[data-submit-confirm]').click();

    await expect(page).toHaveURL(/\/practice\/results\/\?attempt=/);
    await expect(page.locator('[data-res-kpis] .prac-kpi').first()).toBeVisible();
    await expect(page.locator('[data-res-review-list] > *').first()).toBeVisible();
    await expect(page.locator('[data-res-review-list] .status-badge').first()).toBeVisible();

    // Test review filters on results page (including semantic filters & expand/collapse all)
    await page.locator('[data-review-filter="flagged"]').click();
    await expect(page.locator('[data-res-review-list] > *')).toHaveCount(1);
    await page.locator('[data-review-filter="incorrect"]').click();
    await expect(page.locator('[data-res-review-list] [data-grade-state="incorrect"]')).toHaveCount(0);
    await page.locator('[data-review-filter="partial"]').click();
    await expect(page.locator('[data-res-review-list] [data-grade-state="partial"]')).toHaveCount(0);
    await page.locator('[data-review-filter="all"]').click();

    await page.locator('[data-res-collapse-all]').click();
    await expect(page.locator('[data-res-review-list] details[open]')).toHaveCount(0);
    await page.locator('[data-res-expand-all]').click();
    await expect(page.locator('[data-res-review-list] details[open]').first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('ordering and structured multi-field tasks render, score, and support Retry Missed in timed mode', async ({ page }) => {
    const errors = trackConsoleErrors(page);

    // Ordering item on topic-ospf Q1
    await page.goto('/practice/sets/topic-ospf/');
    await page.locator('input[name="launch-mode"][value="study"]').check();
    await page.locator('[data-opt-shuffle-q]').uncheck();
    await page.locator('[data-launch-start]').click();
    await expect(page.locator('.prac-order-list')).toBeVisible();
    // Move first item down then back up
    await page.locator('.prac-order-row').first().getByRole('button', { name: 'Down' }).click();
    await page.locator('.prac-order-row').nth(1).getByRole('button', { name: 'Up' }).click();
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('.prac-feedback')).toBeVisible();

    // Structured multi-field skill task on skills-device-ssh
    await page.goto('/practice/sets/skills-device-ssh/');
    await page.locator('input[name="launch-mode"][value="study"]').check();
    await page.locator('[data-opt-shuffle-q]').uncheck();
    await page.locator('[data-launch-start]').click();
    await expect(page.locator('.prac-struct-list')).toBeVisible();
    const structFields = page.locator('.prac-struct-field');
    expect(await structFields.count()).toBeGreaterThanOrEqual(2);
    // Enter at least one response and check structured partial feedback
    const firstInput = structFields.first().locator('input, select').first();
    if ((await firstInput.evaluate((el) => el.tagName)) === 'SELECT') {
      const val = await firstInput.locator('option').nth(1).getAttribute('value');
      if (val) await firstInput.selectOption(val);
    } else {
      await firstInput.fill('test');
    }
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('.prac-feedback')).toBeVisible();

    // Timed mode on topic-ipv4-addressing: no Check answer, timer shown, submit & retry missed
    await page.goto('/practice/sets/topic-ipv4-addressing/');
    await page.locator('input[name="launch-mode"][value="timed"]').check();
    await page.locator('[data-opt-shuffle-q]').uncheck();
    await page.locator('[data-launch-start]').click();

    await expect(page).toHaveURL(/\/practice\/session\/\?attempt=/);
    await expect(page.locator('[data-runner-timer]')).toBeVisible();
    await expect(page.locator('[data-runner-timer]')).toHaveText(/\d{1,2}:\d{2}/);
    // Strict timed isolation: no Check answer or feedback during timed session
    await expect(page.getByRole('button', { name: 'Check answer' })).toHaveCount(0);
    await expect(page.locator('.prac-feedback')).toHaveCount(0);

    // Intentionally enter wrong value in Q1 and submit
    await page.locator('.prac-text-input').fill('0.0.0.1');
    await page.locator('[data-open-submit]').click();
    await page.locator('[data-submit-confirm]').click();

    await expect(page).toHaveURL(/\/practice\/results\/\?attempt=/);
    await expect(page.locator('[data-res-retry-missed]')).toBeVisible();
    await page.locator('[data-res-retry-missed]').click();
    await expect(page).toHaveURL(/\/practice\/session\/\?attempt=/);
    await expect(page.locator('[data-question-stage]')).toBeVisible();

    expect(errors).toEqual([]);
  });
});

test.describe('Progress analytics, JSON backup/import/reset, and scoped offline SW', () => {
  test('backup export, reset, import restore, and offline SW cache work end-to-end', async ({ page, context }, testInfo) => {
    const errors = trackConsoleErrors(page);

    // Seed one completed attempt
    await page.goto('/practice/sets/topic-binary-hex/');
    await page.locator('input[name="launch-mode"][value="study"]').check();
    await page.locator('[data-opt-shuffle-q]').uncheck();
    await page.locator('[data-launch-start]').click();
    await page.locator('.prac-text-input').fill('214');
    await page.getByRole('button', { name: 'Check answer' }).click();
    await page.locator('[data-open-submit]').click();
    await page.locator('[data-submit-confirm]').click();
    await expect(page).toHaveURL(/\/practice\/results\/\?attempt=/);

    // Go to Progress and export backup
    await page.goto('/practice/progress/');
    await expect(page.locator('[data-prog-kpis] .prac-kpi').first()).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await page.locator('[data-prog-export]').click();
    const download = await downloadPromise;
    const backupPath = testInfo.outputPath('practice-backup.json');
    await download.saveAs(backupPath);
    const exported = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
    expect(exported.schemaVersion).toBe(1);
    expect(exported.attempts.length).toBeGreaterThanOrEqual(1);

    // Clear all local practice data
    page.on('dialog', (d) => d.accept());
    await page.locator('[data-prog-clear-all]').click();
    await expect(page.locator('[data-prog-backup-msg]')).toContainText('Cleared');
    await page.waitForTimeout(700);
    await expect(page.locator('[data-prog-history]')).toContainText('No completed');

    // Import saved JSON backup cleanly
    await page.locator('[data-prog-import-file]').setInputFiles(backupPath);
    await page.locator('[data-prog-import-btn]').click();
    await expect(page.locator('[data-prog-backup-msg]')).toContainText('Imported');
    await page.waitForTimeout(800);
    await expect(page.locator('[data-prog-history]')).toContainText('Binary and hexadecimal');

    // Scoped offline download + offline reload
    await page.goto('/practice/sets/topic-binary-hex/');
    await page.locator('[data-offline-save]').click();
    await expect(page.locator('[data-offline-status]')).toContainText('Available offline', { timeout: 20_000 });
    expect(await page.evaluate(async () => {
      const cache = await caches.open('ptl-practice-offline-v1');
      return (await cache.match('/favicon.svg'))?.ok;
    })).toBe(true);

    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('h1')).toContainText('Binary and hexadecimal');
    await expect(page.locator('[data-offline-status]')).toContainText('Available offline');
    await page.locator('[data-launch-start]').click();
    await expect(page).toHaveURL(/\/practice\/session\/\?attempt=/);
    await expect(page.locator('[data-question-stage]')).toBeVisible();

    await context.setOffline(false);
    await page.goto('/practice/sets/topic-binary-hex/');
    await page.locator('[data-offline-remove]').click();
    await expect(page.locator('[data-offline-status]')).toContainText('Save this set and Practice runner locally');

    expect(errors).toEqual([]);
  });
});

test.describe('Accessibility, JS-off, reduced motion, and multi-viewport visual captures', () => {
  const AXE_ROUTES = [
    '/practice/',
    '/practice/ccna/',
    '/practice/courses/',
    '/practice/topics/',
    '/practice/skills/',
    '/practice/troubleshooting/',
    '/practice/sets/topic-binary-hex/',
    '/practice/progress/',
  ];

  for (const scheme of ['light', 'dark'] as const) {
    test(`axe WCAG 2.2 AA compliance across Practice pages (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      for (const route of AXE_ROUTES) {
        await page.goto(route);
        await page.evaluate(() => document.querySelectorAll('main details').forEach((d) => ((d as HTMLDetailsElement).open = true)));
        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
          .analyze();
        const summary = results.violations.map((v) => `${route} [${v.impact}] ${v.id}: ${v.nodes[0]?.target.join(' ')}`);
        expect(results.violations, summary.join('\n')).toEqual([]);
      }
    });
  }

  test('noscript fallback and reduced-motion behavior work safely', async ({ browser }) => {
    const noJsCtx = await browser.newContext({ javaScriptEnabled: false });
    const noJsPage = await noJsCtx.newPage();
    await noJsPage.goto('/practice/sets/topic-binary-hex/');
    await expect(noJsPage.locator('h1')).toContainText('Binary and hexadecimal');
    await expect(noJsPage.locator('noscript')).toHaveCount(1);
    await noJsCtx.close();

    const redCtx = await browser.newContext({ reducedMotion: 'reduce' });
    const redPage = await redCtx.newPage();
    await redPage.goto('/practice/');
    await expect(redPage.locator('[data-prac-status]')).toBeVisible();
    await redCtx.close();
  });

  test('capture multi-viewport light and dark visual screenshots with zero overflow', async ({ page }, testInfo) => {
    test.setTimeout(120_000);
    test.skip(testInfo.project.name !== 'desktop', 'Run multi-viewport screenshot capture once from desktop project.');
    if (SCREENSHOT_DIR) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

    const viewports = [
      { name: '320', width: 320, height: 720 },
      { name: '390', width: 390, height: 844 },
      { name: '768', width: 768, height: 1024 },
      { name: '1440', width: 1440, height: 900 },
    ];

    // Seed one session and completed attempt in default context so runner, results, and progress show rich UI
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/practice/sets/topic-binary-hex/');
    await page.locator('[data-launch-start]').click();
    await page.locator('.prac-text-input').fill('214');
    await page.getByRole('button', { name: 'Check answer' }).click();
    await page.locator('[data-open-submit]').click();
    await page.locator('[data-submit-confirm]').click();
    await expect(page).toHaveURL(/\/practice\/results\/\?attempt=/);
    const resultsUrl = page.url();

    // Launch an exhibit-rich CCNA mock session too for runner screenshot
    await page.goto('/practice/sets/ccna-v1-1-mock-1/');
    await page.locator('[data-opt-shuffle-q]').uncheck();
    await page.locator('[data-launch-start]').click();
    // Jump to Q49 (topology exhibit)
    await jumpToQuestion(page, 49);
    await expect(page.locator('.prac-topo-svg')).toBeVisible();
    const runnerUrl = page.url();

    const targets = [
      { key: 'hub', url: '/practice/' },
      { key: 'ccna', url: '/practice/ccna/' },
      { key: 'set-detail', url: '/practice/sets/topic-binary-hex/' },
      { key: 'runner', url: new URL(runnerUrl).pathname + new URL(runnerUrl).search },
      { key: 'results', url: new URL(resultsUrl).pathname + new URL(resultsUrl).search },
      { key: 'progress', url: '/practice/progress/' },
    ];

    for (const scheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const vp of viewports) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        for (const t of targets) {
          // Capture primary matrix cleanly: desktop 1440, tablet 768, mobile 390 + 320 overflow check
          await page.goto(t.url);
          await page.waitForLoadState('networkidle');
          await assertNoHorizontalOverflow(page, `${t.key} ${vp.name} ${scheme}`);
          if (SCREENSHOT_DIR && (vp.name === '1440' || vp.name === '390' || (vp.name === '320' && (t.key === 'hub' || t.key === 'runner')) || (vp.name === '768' && scheme === 'light'))) {
            const out = path.join(SCREENSHOT_DIR, `${t.key}_${vp.name}_${scheme}.png`);
            await page.screenshot({ path: out, fullPage: true });
          }
        }
      }
    }
  });
});
