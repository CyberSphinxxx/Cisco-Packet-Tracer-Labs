import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { IMPLEMENTED_TOOLS } from '../../src/lib/tools/registry';
import { ENGINEERING_SEO } from '../../src/lib/tools/seo-content-engineering';

const tools = IMPLEMENTED_TOOLS.filter((t) => t.difficulty);
for (const group of ['routing', 'traffic', 'operations', 'planning']) {
  test(group + ' examples mount, change, reset and fit the viewport', async ({ page }) => {
    test.setTimeout(240000);
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(String(r.status()) + ' ' + r.url());
    });
    const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
    for (const t of tools.filter((t) => t.category === group)) {
      await page.goto('/tools/' + t.slug + '/');
      const workspace = page.locator('[data-tool-workspace]');
      await expect(workspace).toHaveAttribute('data-ready', 'true');
      const result = workspace.locator('.eng-output');
      for (const { label, value } of ENGINEERING_SEO[t.slug].workedExample.expectedOutputs) {
        const card = result.locator('.tool-kv').filter({ has: page.getByText(label, { exact: true }) });
        await expect(card.locator('dd')).toHaveText(value);
      }
      const initial = await result.innerText();
      const press = async (button: typeof workspace) => (touch ? button.tap() : button.click());
      if (touch) {
        await press(workspace.getByRole('button', { name: 'View results' }));
        await expect(workspace.locator('.tool-panel').last()).toBeFocused();
        if (t.id === 'T67') {
          const map = workspace.getByRole('region', { name: 'Coverage heatmap' });
          const overflow = () => map.evaluate((el) => el.scrollWidth - el.clientWidth);
          expect(await overflow()).toBeLessThanOrEqual(1);
          await press(workspace.getByRole('button', { name: 'Show RSSI values' }));
          expect(await overflow()).toBeGreaterThan(0);
          await press(workspace.getByRole('button', { name: 'Fit entire floor' }));
        }
      }
      const next = result.getByRole('button', { name: 'Next', exact: true });
      if ((await next.count()) && (await next.isEnabled())) {
        await press(next);
        await expect(result.locator('.eng-caption')).toContainText('2 /');
      }
      if (touch) await press(workspace.getByRole('button', { name: 'Edit inputs' }));
      await press(workspace.locator('.tool-panel').first().locator('.tool-actions button').first());
      await expect(workspace.locator('.tool-error')).toBeHidden();
      expect(await result.innerText(), t.id).not.toEqual(initial);
      const editor = workspace.locator('.eng-fields :is(input,textarea):visible').first();
      const original = await editor.inputValue();
      await editor.fill('');
      await expect(workspace.locator('.tool-error')).toBeVisible();
      await expect(result).toBeEmpty();
      if (touch) {
        await press(workspace.getByRole('button', { name: 'View results' }));
        await expect(editor).toBeFocused();
      }
      await expect(workspace.getByRole('button', { name: 'Save report' })).toBeDisabled();
      await editor.fill(original);
      await expect(workspace.locator('.tool-error')).toBeHidden();
      await press(workspace.getByRole('button', { name: 'Reset example' }));
      expect(await result.innerText(), t.id).toEqual(initial);
      await expect(page.locator('h1')).toHaveText(t.name);
      await expect(page.locator('.tool-faq')).toBeVisible();
      await expect(page.locator('meta[name="description"]')).toHaveAttribute(
        'content',
        ENGINEERING_SEO[t.slug].metaDescription,
      );
      const schema = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(
        schema.some((raw) => raw.includes('WebApplication') && raw.includes(t.name)),
        t.id,
      ).toBe(true);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
        t.slug,
      ).toBeLessThanOrEqual(1);
    }
    expect(errors).toEqual([]);
  });
}

test('search and keyboard navigation lead to an interactive lesson', async ({ page }) => {
  await page.goto('/search/?q=OSPF%20Dijkstra');
  await page
    .locator('.search-page .search-result-title[href$="/tools/ospf-dijkstra-visualizer/"]')
    .first()
    .click();
  const step = page.getByRole('slider', { name: 'Simulation step' });
  await step.press('End');
  await expect(page.locator('.eng-caption')).toContainText('4 / 4');
  await page.locator('#companion-tools + ul a[href$="/tools/ospf-lsdb-explorer/"]').click();
  await expect(page.locator('.eng-output')).toContainText('Current keys');
});

test('local captures reject unsupported formats and reset cleanly', async ({ page }) => {
  await page.goto('/tools/packet-capture-analyzer/');
  const file = page.locator('input[type=file]');
  const hex = await page.locator('.eng-fields textarea').inputValue();
  const frame = Buffer.from(hex.split('\n')[0].replace(/\s/g, ''), 'hex');
  const headers = Buffer.alloc(40);
  headers.writeUInt32LE(0xa1b2c3d4, 0);
  headers.writeUInt16LE(2, 4);
  headers.writeUInt16LE(4, 6);
  headers.writeUInt32LE(65535, 16);
  headers.writeUInt32LE(1, 20);
  headers.writeUInt32LE(frame.length, 32);
  headers.writeUInt32LE(frame.length, 36);
  await file.setInputFiles({
    name: 'sample.pcap',
    mimeType: 'application/octet-stream',
    buffer: Buffer.concat([headers, frame]),
  });
  await expect(page.locator('.eng-output tbody tr')).toHaveCount(1);
  await expect(page.locator('.eng-output tbody')).toContainText('198.51.100.2:53');
  await expect(page.locator('.eng-fields textarea')).toBeDisabled();
  await file.setInputFiles({
    name: 'training.pcapng',
    mimeType: 'application/octet-stream',
    buffer: Buffer.alloc(24),
  });
  await expect(page.locator('.tool-error')).toContainText('PCAPNG');
  await expect(page.getByRole('button', { name: 'Save report' })).toBeDisabled();
  await page.getByRole('button', { name: 'Reset example' }).click();
  await expect(page.locator('.tool-error')).toBeHidden();
  await expect(page.locator('.eng-fields textarea')).toBeEnabled();
  await expect(page.locator('.eng-output tbody tr')).toHaveCount(2);
});

test('sanitized local checks keep input out of links, storage, the report and network requests', async ({
  page,
}) => {
  await page.goto('/tools/network-config-compliance-checker/');
  const box = page.locator('.eng-fields textarea');
  await expect(box).toBeVisible();
  const marker = 'TEST_LOCAL_ONLY_5678';
  const requests: string[] = [];
  page.on('request', (req) => requests.push(req.url() + ' ' + req.postData()));
  await box.fill('hostname ' + marker + '\nline vty 0 4\n transport input ssh');
  await expect(page.locator('.eng-output')).not.toContainText(marker);
  const saving = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save report' }).click();
  const report = await saving;
  const stream = await report.createReadStream();
  let content = '';
  for await (const chunk of stream) content += chunk;
  expect(content).toContain('VTY block');
  expect(content).not.toContain(marker);
  expect(page.url()).not.toContain(marker);
  expect(requests.join(' ')).not.toContain(marker);
  expect(await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]))).not.toContain(marker);
});

test('static tool lesson and inbound topic link work without scripts', async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await ctx.newPage();
  await page.goto('/topics/ospf/');
  await page.locator('a[href$="/tools/ospf-dijkstra-visualizer/"]').first().click();
  await expect(page.locator('.tool-noscript')).toBeVisible();
  await expect(page.locator('.tool-worked-out')).toContainText('Total cost');
  await expect(page.locator('.tool-sources')).toContainText('RFC 2328');
  await ctx.close();
});

test('diagrams and controls pass automated accessibility checks', async ({ page }, info) => {
  test.setTimeout(420000);
  if (info.project.name === 'mobile') await page.emulateMedia({ colorScheme: 'dark' });
  for (const { slug } of tools) {
    await page.goto('/tools/' + slug + '/');
    await expect(page.locator('.eng-grid')).toBeVisible();
    const scan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect
      .soft(
        scan.violations.map((v) => [v.id, v.nodes[0].target, v.nodes[0].failureSummary]),
        slug,
      )
      .toEqual([]);
  }
});
