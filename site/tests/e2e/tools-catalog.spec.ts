import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { IMPLEMENTED_TOOLS, toolsByCategory } from '../../src/lib/tools/registry';
import { TOOL_TYPES } from '../../src/lib/tools/catalog';

const ordered = toolsByCategory().flatMap(({ tools }) => tools);

test('all topics and types expose the same catalog as the tool pages', async ({ page }) => {
  await page.goto('/tools/');
  const cards = page.locator('[data-tools-results] [data-tool-card]:visible');
  const ids = () => cards.evaluateAll((els) => els.map((el) => el.getAttribute('data-tool-id')));
  const type = page.locator('[data-tools-type]');
  const topic = page.locator('[data-tools-topic]');
  const pick = async (category: string) => {
    if (await topic.isVisible()) await topic.selectOption(category);
    else await page.locator('[data-tools-chip="' + category + '"]').click();
  };
  await expect(cards).toHaveCount(75);
  expect(await cards.evaluateAll((els) => els.map((a) => a.getAttribute('href')))).toEqual(
    ordered.map((t) => '/tools/' + t.slug + '/'),
  );
  for (const group of toolsByCategory()) {
    await pick(group.meta.id);
    expect(await ids(), group.meta.label).toEqual(group.tools.map((t) => t.id));
  }
  await pick('all');
  for (const mode of Object.keys(TOOL_TYPES)) {
    await type.selectOption(mode);
    expect(await ids(), mode).toEqual(ordered.filter((t) => t.mode === mode).map((t) => t.id));
  }
  await type.selectOption('all');
  expect(await ids()).toEqual(ordered.map((t) => t.id));
  await page.locator('[data-tools-search]').fill('wi fi');
  expect(await ids()).toEqual(['T39', 'T67']);
  await pick('routing');
  await expect(cards).toHaveCount(0);
  await page.locator('[data-tools-broaden]').click();
  await expect(cards).toHaveCount(2);
  await page.locator('[data-tools-search]').press('Escape');
  await expect(cards).toHaveCount(75);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
});

test('filtered hub, keyboard navigation, history, example and related links compose', async ({ page }) => {
  await page.goto('/tools/?category=routing&type=simulator&q=bgp&ref=lab');
  const search = page.locator('[data-tools-search]');
  const first = page.locator('[data-tools-results] [data-tool-card]:visible').first();
  await expect(search).toHaveValue('bgp');
  await expect(first).toHaveAttribute('data-tool-id', 'T52');
  await search.press('Enter');
  await expect(first).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-tool-workspace]')).toHaveAttribute('data-ready', 'true');
  await page.goBack();
  await expect(search).toHaveValue('bgp');
  await expect(page.locator('[data-tools-type]')).toHaveValue('simulator');
  await expect(page.locator('[data-tools-topic]')).toHaveValue('routing');
  await expect(first).toHaveAttribute('data-tool-id', 'T52');
  await page.locator('[data-tools-reset]').click();
  await expect(page).toHaveURL(/\/tools\/\?ref=lab$/);
  await search.fill('EUI64');
  await expect(page.locator('[data-tools-status]')).toContainText('Showing 2 of 75');
  await page.reload();
  await expect(search).toHaveValue('EUI64');
  await expect(first).toHaveAttribute('data-tool-id', 'T14');
  await first.click();
  await expect(page.locator('[data-tool-workspace]')).toHaveAttribute('data-ready', 'true');
  await page.getByRole('link', { name: 'Example', exact: true }).click();
  await expect(page.locator('#worked-example-title')).toBeInViewport();
  await page.getByRole('link', { name: 'Back to tool' }).click();
  await expect(page.locator('#interactive-tool')).toBeInViewport();
  await page.getByRole('link', { name: 'Related tools', exact: true }).click();
  await expect(page.locator('#companion-tools')).toBeInViewport();
  const next = page.locator('#companion-tools + ul a').first();
  const href = await next.getAttribute('href');
  await next.click();
  expect(new URL(page.url()).pathname).toBe(href);
  await page.locator('.breadcrumbs a').last().click();
  await expect(page.locator(':target')).toBeInViewport();
});

test('hub controls, cards and query recovery are accessible', async ({ page }) => {
  await page.goto('/tools/');
  for (const q of ['', 'eui64', 'missing-tool-999']) {
    await page.locator('[data-tools-search]').fill(q);
    const scan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect
      .soft(
        scan.violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]),
        q,
      )
      .toEqual([]);
  }
});

test('site search includes the hub and all engineering tool names', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'One static Pagefind index is shared by all profiles.');
  await page.goto('/search/');
  for (const tool of [{ name: 'Networking tools', slug: '' }, ...IMPLEMENTED_TOOLS.filter((t) => t.difficulty)]) {
    await page.locator('.search-page [data-search-input]').fill(tool.name);
    await expect
      .soft(page.locator('.search-page .search-result-title').first(), tool.name)
      .toHaveAttribute('href', '/tools/' + (tool.slug ? tool.slug + '/' : ''));
  }
});

test.describe('Static tools catalog', () => {
  // The Operations heading enters the viewport before the long anchor scroll
  // settles. Exercise the native links without racing the next click against it.
  test.use({ javaScriptEnabled: false, reducedMotion: 'reduce', viewport: { width: 320, height: 660 } });

  test('all tool links and category jumps remain available with scripts disabled', async ({ page }) => {
    await page.goto('/tools/');
    await expect(page.locator('[data-tools-results] a[data-tool-card]')).toHaveCount(75);
    await expect(page.locator('[data-tools-search]')).toBeHidden();
    await page.locator('.tools-topics-static a[href="#cat-operations"]').click();
    await expect(page).toHaveURL(/\/tools\/#cat-operations$/);
    await expect(page.locator('#cat-operations')).toBeInViewport();
    const card = page.locator('[data-tools-group="operations"] a[data-tool-card]').first();
    await expect(card).toBeInViewport();
    const destination = new URL(await card.getAttribute('href') ?? '', page.url());
    await card.click();
    await expect(page).toHaveURL(destination.href);
    await expect(page.locator('.tool-noscript')).toBeVisible();
    await expect(page.locator('.tool-worked-card')).toBeVisible();
    await expect(page.locator('.tool-head-actions a')).toHaveCount(3);
  });
});
