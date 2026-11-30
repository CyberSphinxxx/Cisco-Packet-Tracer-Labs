import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { networkScenarios, scenarioCheck, scenarioScene } from '../../src/lib/network-explorer';

const route = '/network-explorer/';
const model = '[data-network-explorer]';
async function selectLesson(page: Page, id: string) {
  const library = page.locator('[data-library]');
  if (await library.getAttribute('open') === null) await library.locator('summary').click();
  await page.locator(`button[data-scenario="${id}"]`).click();
}

test('opens from home and inspects every component with keyboard support', async ({ page }, info) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await page.getByRole('link', { name: 'Open network explorer' }).click();
  await expect(page.locator(model)).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('h1')).toHaveText('See the network in motion.');
  if (info.project.name === 'mobile') await page.locator('.menu-toggle').click();
  await expect(page.locator('#site-nav [aria-current="page"]')).toHaveText('Network explorer');
  if (info.project.name === 'mobile') await page.keyboard.press('Escape');
  for (const id of ['client', 'switch', 'router', 'dns', 'web', 'dhcp']) {
    const button = page.locator(`[data-device="${id}"]`);
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(button).toBeFocused();
    await expect(page.locator(`[data-device-panel="${id}"]`)).toBeVisible();
    expect(await button.evaluate((el) => parseFloat(getComputedStyle(el).outlineWidth))).toBeGreaterThanOrEqual(2);
  }
  for (const [lesson, ids] of [['wireless', ['laptop', 'ap']], ['dmz', ['firewall', 'internet', 'files']], ['ntp', ['monitor']], ['pat', ['peer']]] as const) {
    await selectLesson(page, lesson);
    for (const id of ids) {
      const button = page.locator(`[data-device="${id}"]`);
      await button.focus(); await page.keyboard.press('Enter');
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(button).toBeFocused();
      await expect(page.locator(`[data-device-panel="${id}"]`)).toBeVisible();
    }
  }
  expect(errors).toEqual([]);
});

test('is discoverable through instant search and full-text search', async ({ page }) => {
  await page.goto('/');
  await page.locator('#hero-q').fill('network explorer');
  await expect(page.locator('[data-hero-panel] .search-result-title').filter({ hasText: 'Network explorer' })).toBeVisible();
  await page.locator('#hero-q').press('Enter');
  await expect(page).toHaveURL(new RegExp(`${route}$`));
  await page.goto('/search/?q=network%20explorer');
  await expect(page.locator(`.search-page .search-result-title[href$="${route}"]`)).toBeVisible();
});

test('all scenarios support seeking, boundaries, and real related labs', async ({ page, request }) => {
  test.setTimeout(120_000);
  await page.goto(route);
  for (const scenario of networkScenarios) {
    const id = scenario.id;
    const count = scenario.steps.length;
    await selectLesson(page, id);
    await expect(page.locator('[data-step]')).toHaveCount(count);
    await expect(page.locator('[data-previous]')).toBeDisabled();
    await expect(page.locator('.nx-device:visible')).toHaveCount(scenarioScene(scenario).nodes.length);
    const practice = await page.locator('[data-practice]').getAttribute('href');
    expect((await request.get(practice!)).status()).toBe(200);
    await page.locator('[data-next]').click();
    await expect(page.locator('[data-step-counter]')).toHaveText(`STEP 2 OF ${count}`);
    await page.locator(`[data-step="${count - 1}"]`).click();
    await expect(page.locator('[data-next]')).toBeDisabled();
    await expect(page.locator('[data-completion]')).toBeVisible();
    if (id === 'acl') {
      await expect(page.locator('[data-drop-marker]')).toBeVisible();
      await expect(page.locator('[data-active-routes] polyline')).toHaveCount(1);
    }
    await page.locator('[data-previous]').click();
    await expect(page.locator('[data-next]')).toBeEnabled();
  }
});

test('play, pause, resume, speed, completion and replay work', async ({ page }) => {
  await page.goto(route);
  await selectLesson(page, 'acl');
  await page.locator('[data-speed]').selectOption('2');
  await page.locator('[data-play]').click();
  await expect(page.locator(model)).toHaveAttribute('data-playing', 'true');
  await expect(page.locator('[data-packets] circle')).toHaveCount(1);
  await page.locator('[data-play]').click();
  await expect(page.locator(model)).toHaveAttribute('data-playing', 'false');
  expect(await page.locator('[data-packets]').evaluate((el) => el.getAnimations({ subtree: true }).every((a) => a.playState === 'paused'))).toBe(true);
  const step = await page.locator(model).getAttribute('data-current-step');
  await page.waitForTimeout(2200);
  await expect(page.locator(model)).toHaveAttribute('data-current-step', step!);
  await page.locator('[data-play]').click();
  await expect(page.locator('[data-completion]')).toContainText('Request dropped', { timeout: 10_000 });
  await expect(page.locator('[data-play]')).toHaveAccessibleName('Replay conversation');
  await page.locator('[data-restart]').click();
  await expect(page.locator(model)).toHaveAttribute('data-current-step', '0');
  await expect(page.locator(model)).toHaveAttribute('data-playing', 'true');
  await selectLesson(page, 'dhcp');
  await expect(page.locator(model)).toHaveAttribute('data-playing', 'false');
  await expect(page.locator('[data-packets] circle')).toHaveCount(0);
  await expect(page.locator('[data-device-address="client"]')).toContainText('No lease yet');
});

test('the animated packet stays on the drawn route as the diagram scales', async ({ page }) => {
  test.setTimeout(60_000);
  const representatives = [...new Map(networkScenarios.map((s) => [s.sceneId ?? 'office', s])).values()];
  for (const scenario of representatives) {
  await page.goto(`${route}?scenario=${scenario.id}`);
  await page.locator('[data-play]').click();
  await page.locator('[data-play]').click();
  const error = await page.locator('.nx-connections').evaluate(async (el) => {
    const dot = el.querySelector<SVGCircleElement>('[data-packets] circle')!;
    const animation = dot.getAnimations()[0];
    const timing = animation.effect!.getTiming();
    animation.currentTime = Number(timing.delay) + Number(timing.duration) / 2;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const line = el.querySelector<SVGPolylineElement>('[data-active-routes] polyline')!;
    const midpoint = line.getPointAtLength(line.getTotalLength() / 2);
    const expected = midpoint.matrixTransform(line.getScreenCTM()!);
    const rect = dot.getBoundingClientRect();
    return Math.hypot((rect.left + rect.right) / 2 - expected.x, (rect.top + rect.bottom) / 2 - expected.y);
  });
  expect(error).toBeLessThan(2);
  }
});

test('reduced motion uses static routes and manual stepping', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(route);
  await expect(page.locator('[data-motion-note]')).toBeVisible();
  await expect(page.locator('[data-play]')).toBeDisabled();
  await page.locator('[data-next]').click();
  await expect(page.locator('[data-step-protocol]')).toHaveText('DNS answer');
  await expect.poll(() => page.locator(model).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  await page.locator('[data-restart]').click();
  await expect(page.locator(model)).toHaveAttribute('data-current-step', '0');
  await expect(page.locator(model)).toHaveAttribute('data-playing', 'false');
});

test('pauses when off-screen or the document is hidden', async ({ page }) => {
  await page.goto(route);
  await page.locator('[data-play]').click();
  await page.locator('.nx-sources').scrollIntoViewIfNeeded();
  await expect(page.locator(model)).toHaveAttribute('data-playing', 'false');
  await page.locator('[data-play]').click();
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator(model)).toHaveAttribute('data-playing', 'false');
});

test('transcripts and component references work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(route);
  await expect(page.locator('.nx-nojs')).toBeVisible();
  await expect(page.locator('[data-play]')).toBeHidden();
  await page.locator('.nx-transcripts summary').filter({ hasText: 'Get an IP address' }).click();
  await expect(page.locator('.nx-transcripts')).toContainText('Acknowledge the lease');
  await page.locator('.nx-device-reference summary').filter({ hasText: 'DNS server' }).click();
  await expect(page.locator('.nx-device-reference details[open]')).toContainText('Domain Name System');
  await context.close();
});

for (const scheme of ['light', 'dark'] as const) {
  test(`axe scans selected, blocked and expanded states in ${scheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(route);
    await selectLesson(page, 'acl');
    await page.locator('[data-step="2"]').click();
    await page.locator('[data-device="web"]').click();
    await page.locator('[data-answer="0"]').click();
    await page.evaluate(() => document.querySelectorAll('main details').forEach((el) => { (el as HTMLDetailsElement).open = true; }));
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  });
}

test('reflows at narrow, tablet, desktop and zoom-equivalent widths', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'viewports set explicitly');
  for (const width of [320, 390, 640, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(route);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `at ${width}px`).toBe(0);
    await expect(page.locator('[data-device="dns"]')).toBeVisible();
    const diagram = (await page.locator('.nx-diagram').boundingBox())!;
    const controls = await page.locator('.nx-device:visible').evaluateAll((nodes) => nodes.map((node) => { const r = node.getBoundingClientRect(); return { width: r.width, height: r.height, x: r.x, right: r.right }; }));
    for (const control of controls) {
      expect(control.width).toBeGreaterThanOrEqual(44);
      expect(control.height).toBeGreaterThanOrEqual(44);
      expect(control.x).toBeGreaterThanOrEqual(diagram.x);
      expect(control.right).toBeLessThanOrEqual(diagram.x + diagram.width);
    }
  }
});

test('library filters, empty state, and reset work without changing the active lesson', async ({ page }) => {
  await page.goto(route);
  const library = page.locator('[data-library]');
  if (await library.getAttribute('open') === null) await library.locator('summary').click();
  await page.locator('button[data-category="Operations"]').click();
  await expect(page.locator('button[data-scenario]:visible')).toHaveCount(3);
  await expect(page.locator(model)).toHaveAttribute('data-current-scenario', 'web');
  await page.locator('[data-lesson-search]').fill('tftp');
  await expect(page.locator('button[data-scenario]:visible')).toHaveCount(1);
  await page.locator('[data-lesson-search]').fill('no-such-conversation');
  await expect(page.locator('[data-library-empty]')).toBeVisible();
  await page.locator('[data-clear-filter]').click();
  await expect(page.locator('button[data-scenario]:visible')).toHaveCount(networkScenarios.length);
  await expect(page.locator('[data-lesson-search]')).toBeFocused();
});

test('all knowledge checks explain wrong and correct answers and can be retried', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto(route);
  for (const scenario of networkScenarios) {
    await selectLesson(page, scenario.id);
    const check = scenarioCheck(scenario);
    await expect(page.locator('[data-check-question]')).toHaveText(check.question);
    await page.locator(`[data-answer="${(check.answer + 1) % check.choices.length}"]`).click();
    await expect(page.locator('[data-check-feedback]')).toContainText(`Not quite. ${check.explanation}`);
    await page.locator('[data-check-reset]').click();
    await expect(page.locator('[data-answer="0"]')).toBeFocused();
    await page.locator(`[data-answer="${check.answer}"]`).click();
    await expect(page.locator('[data-check-feedback]')).toContainText(`Correct. ${check.explanation}`);
  }
});

test('deep links restore a scene and packet fields, trail and player shortcuts stay in sync', async ({ page }) => {
  await page.goto(`${route}?scenario=relay`);
  await expect(page.locator(model)).toHaveAttribute('data-current-scenario', 'relay');
  await expect(page.locator('[data-scene-title]')).toHaveText('VLANs and routed services');
  await expect(page.locator('[data-device-address="client"]')).toContainText('No lease yet');
  await page.locator('.nx-workspace').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-packet-from]')).toHaveText('Router');
  await expect(page.locator('[data-packet-to]')).toHaveText('DHCP server');
  await expect(page.locator('[data-event-step]')).toHaveCount(2);
  await page.locator('[data-event-step="0"]').click();
  await expect(page.locator(model)).toHaveAttribute('data-current-step', '0');
  await page.locator('[data-step="7"]').click();
  await expect(page.locator('[data-device-address="client"]')).toContainText('192.0.2.10 /25');
  await expect(page.locator('[data-progress]')).toHaveAttribute('aria-valuenow', '8');
  await page.goto(`${route}?scenario=not-a-lesson`);
  await expect(page.locator(model)).toHaveAttribute('data-current-scenario', 'web');
});

test('share control copies the selected lesson URL', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(`${route}?scenario=pat`);
  await page.locator('[data-share]').click();
  await expect(page.locator('[data-share]')).toHaveText('Lesson link copied');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(copied).searchParams.get('scenario')).toBe('pat');
});

test('every scene keeps device targets inside the diagram at phone and desktop widths', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'widths are set explicitly');
  test.setTimeout(120_000);
  const representatives = [...new Map(networkScenarios.map((s) => [s.sceneId ?? 'office', s])).values()];
  for (const width of [320, 390, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const scenario of representatives) {
      await page.goto(`${route}?scenario=${scenario.id}`);
      await expect(page.locator(model)).toHaveAttribute('data-ready', 'true');
      const diagram = (await page.locator('.nx-diagram').boundingBox())!;
      const bounds = await page.locator('.nx-device:visible').evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().toJSON()));
      for (const bound of bounds) {
        expect(bound.width).toBeGreaterThanOrEqual(44);
        expect(bound.height).toBeGreaterThanOrEqual(44);
        expect(bound.left, `${scenario.id} @ ${width}`).toBeGreaterThanOrEqual(diagram.x);
        expect(bound.right, `${scenario.id} @ ${width}`).toBeLessThanOrEqual(diagram.x + diagram.width);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${scenario.id} @ ${width}`).toBe(0);
    }
  }
});

test('runs under the generated content security policy without violations', async ({ page }) => {
  const headersFile = path.resolve(fileURLToPath(new URL('../../dist/_headers', import.meta.url)));
  const csp = /Content-Security-Policy: (.+)/.exec(fs.readFileSync(headersFile, 'utf8'))![1].replace('upgrade-insecure-requests', '');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (message) => { if (/Content Security Policy|Refused to/i.test(message.text())) errors.push(message.text()); });
  await page.route('**/*', async (r) => {
    const response = await r.fetch();
    const headers = { ...response.headers() };
    if (headers['content-type']?.includes('text/html')) headers['content-security-policy'] = csp;
    await r.fulfill({ response, headers });
  });
  await page.goto(route);
  await page.locator('[data-next]').click();
  await expect(page.locator('[data-step-protocol]')).toHaveText('DNS answer');
  await page.locator('[data-play]').click();
  await expect(page.locator('[data-packets] circle')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('initializes after a Chrome prerender becomes visible, without duplicate handlers', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(document, 'prerendering', { configurable: true, value: true }));
  await page.goto(route);
  await expect(page.locator('[data-next]')).toBeDisabled();
  await expect(page.locator(model)).not.toHaveAttribute('data-ready', 'true');
  await page.evaluate(() => {
    Object.defineProperty(document, 'prerendering', { configurable: true, value: false });
    document.dispatchEvent(new Event('prerenderingchange'));
  });
  await expect(page.locator(model)).toHaveAttribute('data-ready', 'true');
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
  await page.locator('[data-next]').click();
  await expect(page.locator(model)).toHaveAttribute('data-current-step', '1');
  await expect(page.locator('[data-explorer-boot]')).toBeHidden();
});

test('a failed module load shows a working reload link and can recover', async ({ page }) => {
  const chunk = '**/_astro/network-explorer.*.js';
  await page.route(chunk, (r) => r.abort('failed'));
  await page.goto(`${route}?scenario=pat`);
  await expect(page.locator('[data-explorer-boot]')).toContainText('could not load');
  const reload = page.locator('[data-explorer-reload]');
  await expect(reload).toHaveAttribute('href', /scenario=pat.*reload=/);
  await page.unroute(chunk);
  await reload.click();
  await expect(page.locator(model)).toHaveAttribute('data-ready', 'true');
  await expect(page.locator(model)).toHaveAttribute('data-current-scenario', 'pat');
  await expect(page.locator('[data-next]')).toBeEnabled();
  await page.locator('[data-play]').click();
  await expect(page.locator(model)).toHaveAttribute('data-playing', 'true');
});

test('a blocked shared script still gives native recovery and reading links', async ({ page }) => {
  await page.clock.install();
  const scripts = '**/_astro/*.js';
  await page.route(scripts, (r) => r.abort('failed'));
  await page.goto(route);
  await page.clock.fastForward(10_001);
  await expect(page.locator('[data-explorer-boot]')).toContainText('have not loaded');
  await expect(page.locator('[data-explorer-reload]')).toHaveAttribute('href', /reload=/);
  await page.locator('[data-explorer-boot]').getByRole('link', { name: 'Read the conversations' }).click();
  await expect(page).toHaveURL(/#reference-title$/);
  await expect(page.locator('#reference-title')).toBeInViewport();
});

test('playback and step controls remain usable without animation or observer APIs', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: undefined });
    Object.defineProperty(window, 'IntersectionObserver', { configurable: true, value: undefined });
  });
  await page.goto(route);
  await expect(page.locator(model)).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('[data-play]')).toBeEnabled();
  await expect(page.locator('[data-speed]')).toBeEnabled();
  await expect(page.locator('[data-motion-note]')).toContainText('unavailable');
  await page.locator('[data-next]').click();
  await expect(page.locator('[data-step-protocol]')).toHaveText('DNS answer');
  await page.locator('[data-speed]').selectOption('2');
  await page.locator('[data-play]').click();
  await expect(page.locator(model)).toHaveAttribute('data-current-step', '2', { timeout: 6_000 });
  await expect(page.locator('[data-packets] circle')).toHaveCount(0);
  await page.locator('[data-play]').click();
  await expect(page.locator(model)).toHaveAttribute('data-playing', 'false');
});
