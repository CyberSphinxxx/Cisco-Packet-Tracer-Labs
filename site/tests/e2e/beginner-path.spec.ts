import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { pathLabLinks, REPO_ROOT } from './helpers';

const routes = [...new Set(pathLabLinks('networking-beginner.md'))];
const objectives = routes.map((route) => JSON.parse(fs.readFileSync(path.join(REPO_ROOT, route, 'metadata.json'), 'utf8')).learning_objectives[0]);
const root = '[data-beginner-path]';

test('hero entry points and every station preview lead to the actual curriculum', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator(root)).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('.hero-actions').getByRole('link', { name: 'Follow the beginner path' })).toHaveAttribute('href', '/learning-paths/networking-beginner/');
  await expect(page.locator('.hero-actions').getByRole('link', { name: 'Explore a packet' })).toHaveAttribute('href', '/network-explorer/');
  for (let i = 0; i < routes.length; i++) {
    const station = page.locator(`[data-bp-select="${i}"]`);
    await station.click();
    await expect(station).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(`${root} [aria-pressed="true"]`)).toHaveCount(1);
    await expect(page.locator('[data-bp-description]')).toHaveText(objectives[i]);
    await expect(page.locator('[data-bp-kicker]')).toContainText(`Previewing lab ${i + 1}`);
    await expect(page.locator('[data-bp-open]')).toHaveAttribute('href', routes[i]);
    expect((await request.get(routes[i])).status()).toBe(200);
  }
  await expect(page.locator('[data-bp-kicker]')).toContainText('Connectivity');
  await page.locator('[data-bp-open]').click();
  await expect(page).toHaveURL(new RegExp(`${routes[routes.length - 1]}$`));
});

test('mouse and keyboard previews keep the learning stage and focus in sync', async ({ page }) => {
  await page.goto('/');
  await page.locator('.bp-step').nth(3).hover();
  await expect(page.locator(root)).toHaveAttribute('data-selected-lab', '3');
  await page.locator('[data-bp-select="5"]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(root)).toHaveAttribute('data-selected-lab', '5');
  await expect(page.locator('[data-bp-select="5"]')).toBeFocused();
  await expect(page.locator('[data-bp-stage="Connectivity"]')).toHaveAttribute('data-active', 'true');
  await expect(page.locator('[data-bp-announcement]')).toContainText('Lab 6:');
  await expect(page.locator('[data-bp-lit]')).not.toHaveAttribute('d', '');
});

test('one pause control stops the signal and background, persists, and resumes', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-bp-motion] .bp-dot')).toHaveCount(4);
  await page.locator('[data-bp-toggle]').click();
  await expect(page.locator('[data-bp-toggle]')).toHaveText(/Resume animation/);
  await expect(page.locator(root)).toHaveAttribute('data-motion', 'paused');
  await expect(page.locator('[data-hero-backdrop]')).toHaveClass(/paused/);
  expect(await page.locator(root).evaluate((el) => el.getAnimations({ subtree: true }).every((a) => a.playState === 'paused'))).toBe(true);
  await page.reload();
  await expect(page.locator('[data-bp-toggle]')).toHaveText(/Resume animation/);
  await page.locator('[data-bp-toggle]').click();
  await page.locator('[data-bp-track]').scrollIntoViewIfNeeded();
  await expect(page.locator(root)).toHaveAttribute('data-motion', 'playing');
  await expect(page.locator('[data-hero-backdrop]')).not.toHaveClass(/paused/);
  await page.locator('.site-footer').scrollIntoViewIfNeeded();
  await expect(page.locator(root)).toHaveAttribute('data-motion', 'paused');
});

test('the animated signal follows the drawn curve and does not change the chosen lab', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-bp-track]').scrollIntoViewIfNeeded();
  await page.locator('[data-bp-select="3"]').click();
  await expect(page.locator(root)).toHaveAttribute('data-motion', 'playing');
  const difference = await page.locator(root).evaluate((el) => {
    const dot = el.querySelector<HTMLElement>('.bp-dot')!;
    const animation = dot.getAnimations()[0];
    animation.pause();
    const timing = animation.effect!.getTiming();
    animation.currentTime = Number(timing.delay) + Number(timing.duration) / 2;
    const path = el.querySelector<SVGPathElement>('[data-bp-line]')!;
    const expected = path.getPointAtLength(path.getTotalLength() / 2);
    const matrix = new DOMMatrixReadOnly(getComputedStyle(dot).transform);
    return Math.hypot(expected.x - matrix.m41, expected.y - matrix.m42);
  });
  expect(difference).toBeLessThan(2);
  await page.waitForTimeout(1800);
  await expect(page.locator(root)).toHaveAttribute('data-selected-lab', '3');
});

test('reduced motion retains manual previews without animated packets', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('[data-bp-toggle]')).toBeDisabled();
  await expect(page.locator('[data-bp-toggle]')).toHaveText(/Reduced motion/);
  await expect(page.locator('.bp-dot')).toHaveCount(0);
  await page.locator('[data-bp-select="2"]').click();
  await expect(page.locator('[data-bp-description]')).toHaveText(objectives[2]);
  expect(await page.locator(root).evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test('missing animation APIs keep previews and links usable', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: undefined }));
  await page.goto('/');
  await expect(page.locator(root)).toHaveAttribute('data-ready', 'true');
  await expect(page.locator('[data-bp-toggle]')).toHaveText(/Static preview/);
  await page.locator('[data-bp-select="4"]').click();
  await expect(page.locator('[data-bp-open]')).toHaveAttribute('href', routes[4]);
});

test('an animation runtime failure leaves native preview controls operational', async ({ page }) => {
  await page.addInitScript(() => { Element.prototype.animate = () => { throw new Error('Animation is unavailable'); }; });
  await page.goto('/');
  await expect(page.locator('[data-bp-toggle]')).toHaveText(/Static preview/);
  await page.locator('[data-bp-select="6"]').click();
  await expect(page.locator('[data-bp-description]')).toHaveText(objectives[6]);
  await expect(page.locator('.bp-dot')).toHaveCount(0);
});

test('forced colors preserve selected stations without decorative motion', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/');
  await page.locator('[data-bp-select="2"]').click();
  await expect(page.locator('[data-bp-select="2"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-bp-motion]')).toBeHidden();
  await expect(page.locator('[data-bp-open]')).toHaveAttribute('href', routes[2]);
});

test('all real lab links and stage names work without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/');
  const links = page.locator('.bp-steps a');
  await expect(links).toHaveCount(routes.length);
  for (let i = 0; i < routes.length; i++) await expect(links.nth(i)).toHaveAttribute('href', routes[i]);
  await expect(page.locator('[data-bp-toggle]')).toBeHidden();
  await links.nth(2).click();
  await expect(page).toHaveURL(new RegExp(`${routes[2]}$`));
  await context.close();
});

for (const scheme of ['light', 'dark'] as const) {
  test(`selected preview has no accessibility violations in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    await page.locator('[data-bp-select="4"]').click();
    const result = await new AxeBuilder({ page }).include(root).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
  });
}
