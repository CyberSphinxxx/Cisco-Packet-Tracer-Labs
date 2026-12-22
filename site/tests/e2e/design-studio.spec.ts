import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFile } from 'node:fs/promises';

const path = '/design-studio/';
const tab = (p: Page, t: string) => p.locator('#ds-tabs').getByText(t, { exact: true }).click();
const select = (p: Page, k: string, v: string) => p.locator('[data-field="' + k + '"]').selectOption(v);
const click = (p: Page, k: string) => p.locator('[data-action="' + k + '"]').click();
const file = (name: string, s: string) => ({ name, mimeType: 'application/json', buffer: Buffer.from(s) });
const fit = async (p: Page) =>
  expect(await p.evaluate(() => document.body.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
test.afterEach(async ({ page }) => {
  expect((await page.pageErrors()).map((e) => e.message)).toEqual([]);
});
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(path);
  await expect(page.locator('#ds-work')).toContainText('HQ equipment');
});

test('design, review, local drafts, portable files, comparisons and revisions', async ({ page: p }) => {
  const errors: string[] = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await select(p, 'count', '2');
  await tab(p, 'Addressing');
  await select(p, 'policy', 'Internet only');
  await tab(p, 'Review');
  await expect(p.locator('#ds-work')).toContainText('Brief met · 100/100');
  await tab(p, 'Proposal');
  const notes = '<img src=x onerror="alert(1)"> & revised';
  await p.locator('#ds-notes').fill(notes);
  await p.locator('#ds-author').fill('Atlas');
  await click(p, 'checkpoint');
  const download = p.waitForEvent('download');
  await click(p, 'download');
  const raw = await readFile(await (await download).path(), 'utf8');
  expect(JSON.parse(raw).notes).toEqual(notes);
  await p.reload();
  await expect(p.locator('#ds-metrics')).toContainText('100 / 100');
  await select(p, 'count', '0');
  await click(p, 'files');
  await p.locator('#ds-import').setInputFiles(file('bad.json', '{'));
  await expect(p.locator('#ds-error')).toContainText('Unable');
  p.once('dialog', (dlg) => dlg.accept());
  await click(p, 'restore-0');
  await expect(p.locator('#ds-metrics')).toContainText('100 / 100');
  await tab(p, 'Classroom');
  await p.locator('#ds-entries').setInputFiles([file('bad.json', '{}'), file('team.json', raw)]);
  await expect(p.locator('#ds-results')).toContainText('Atlas');
  await expect(p.locator('#ds-results')).toContainText('bad.json');
  await p.locator('#ds-results summary').click();
  await expect(p.locator('#ds-results')).toContainText(notes);
  await expect(p.locator('#ds-results img')).toHaveCount(0);
  await p.locator('[name=title]').fill('Our custom brief');
  await p.locator('#ds-create button').click();
  await expect(p.locator('#ds-choose')).toHaveValue('custom');
  await p.locator('#ds-choose').selectOption('startup');
  await expect(p.locator('#ds-metrics')).toContainText('100 / 100');
  await click(p, 'files');
  p.once('dialog', (dlg) => dlg.accept());
  await p.locator('#ds-import').setInputFiles(file('team.json', raw));
  await expect(p.locator('#ds-modal')).not.toBeVisible();
  await tab(p, 'Proposal');
  await expect(p.locator('#ds-notes')).toHaveValue(notes);
  await p.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await p.emulateMedia({ media: 'print' });
  await expect(p.locator('#ds-paper')).toBeVisible();
  await expect(p.locator('#ds-paper')).toContainText(notes);
  await expect(p.locator('#ds-paper')).toContainText('Bill of materials');
  expect(errors).toEqual([]);
});
test('invalid prefixes block launch, valid WAN reaches temporary sandbox', async ({ page: p }) => {
  await p.locator('#ds-choose').selectOption('branch');
  await select(p, 'routing', 'OSPF');
  await tab(p, 'Addressing');
  const field = p.locator('[data-cidr=staff]');
  await field.fill('10.0.0.0/8');
  await click(p, 'sandbox');
  await expect(p.locator('#ds-message')).toContainText('Resolve');
  await field.fill('10.1.0.0/24');
  await click(p, 'sandbox');
  const download = p.waitForEvent('download');
  await click(p, 'nwp');
  const data = JSON.parse(await readFile(await (await download).path(), 'utf8'));
  expect(data.devices.length).toBe(13);
  await click(p, 'launch');
  await expect(p.locator('#nodes button')).toHaveCount(13);
  await expect(p.locator('#notice')).toContainText('10.0.0.2');
  await expect(p.locator('#storage')).toContainText('Temporary');
  expect(await p.evaluate(() => sessionStorage.getItem('netwaypoint-studio:handoff'))).toBeNull();
});
test('all workspaces fit in light and dark, controls have labels', async ({ page: p }) => {
  test.setTimeout(150000);
  await p.locator('#ds-choose').selectOption('enterprise');
  for (const mode of ['light', 'dark']) {
    await p.evaluate((m) => (document.documentElement.dataset.theme = m), mode);
    for (const t of ['Topology', 'Addressing', 'Costs', 'Failure tests', 'Review', 'Proposal', 'Classroom']) {
      await tab(p, t);
      await fit(p);
      if (mode === 'dark' && t !== 'Topology') continue;
      const audit = await new AxeBuilder({ page: p }).include('#studio').analyze();
      expect(audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([]);
    }
  }
});
test('storage denied preserves in-memory work', async ({ page: p }) => {
  await p.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('disabled');
      },
    }),
  );
  await p.reload();
  await select(p, 'count', '2');
  await expect(p.locator('#ds-save')).toContainText('Download');
  await p.locator('#ds-choose').selectOption('branch');
  await p.locator('#ds-choose').selectOption('startup');
  await expect(p.locator('[data-field=count]')).toHaveValue('2');
});

test('complete a 500-person design, then challenge a common dependency', async ({ page: p }) => {
  await p.locator('#ds-choose').selectOption('enterprise');
  await p.locator('[data-node="primary"] text').click();
  await expect(p.locator('[data-field=primary]')).toBeFocused();
  await select(p, 'routing', 'EIGRP');
  await select(p, 'architecture', 'Local breakout');
  for (const [i, n] of [8, 3, 3, 2].entries()) {
    await p.locator('[data-site="' + i + '"]').click();
    await select(p, 'model', '1');
    await select(p, 'count', String(n));
    await select(p, 'pair', '1');
    await select(p, 'edge', i ? '1' : '2');
    await select(p, 'primary', i ? '4' : '5');
    await select(p, 'backup', i ? '4' : '5');
    await select(p, 'core', 'Stack');
    await select(p, 'power', '1');
    await select(p, 'placement', 'Separate racks');
    await tab(p, 'Addressing');
    if (!i) {
      await p.locator('[data-cidr=staff]').fill('10.1.0.0/23');
      await p.locator('[data-cidr=guest]').fill('10.1.8.0/25');
    }
    await select(p, 'policy', 'Internet only');
    await tab(p, 'Topology');
  }
  await expect(p.locator('#ds-metrics')).toContainText('100 / 100');
  await tab(p, 'Failure tests');
  await expect(p.locator('tr').filter({ hasText: 'Primary rack lost' })).toContainText('Pass');
  await tab(p, 'Topology');
  await select(p, 'placement', 'Shared rack');
  await expect(p.locator('#ds-metrics')).toContainText('Review needed');
  await tab(p, 'Failure tests');
  await expect(p.locator('tr').filter({ hasText: 'Primary rack lost' })).toContainText('Branch C');
  await tab(p, 'Review');
  await expect(p.locator('#ds-work')).toContainText('A rack outage');
});

test('invalid storage recovers and Studio cleanup preserves unrelated keys', async ({ page: p }) => {
  await p.evaluate(() => {
    localStorage.setItem('netwaypoint-studio:v1:startup', '{');
    localStorage.setItem('studio-unrelated', 'untouched');
  });
  await p.reload();
  await expect(p.locator('#ds-message')).toContainText('Could not restore');
  await select(p, 'count', '3');
  await click(p, 'files');
  await click(p, 'checkpoint');
  await expect(p.locator('#ds-dialog')).toContainText('Revision 1');
  p.once('dialog', (dlg) => dlg.accept());
  await click(p, 'clear');
  await expect(p.locator('[data-field=count]')).toHaveValue('1');
  expect(await p.evaluate(() => localStorage.getItem('studio-unrelated'))).toEqual('untouched');
  expect(await p.evaluate(() => localStorage.getItem('netwaypoint-studio:v1:startup'))).toBeNull();
});

test('a stale Studio tab cannot replace a newer draft', async ({ page, context }) => {
  const other = await context.newPage();
  await other.goto(path);
  await expect(other.locator('#ds-work')).toContainText('HQ equipment');
  await select(page, 'count', '6');
  await select(other, 'count', '3');
  await expect(other.locator('#ds-save')).toContainText('another tab');
  await page.reload();
  await expect(page.locator('[data-field=count]')).toHaveValue('6');
});
test('the generated CSP permits the interactive studio and export', async ({ page }) => {
  const headers = await readFile('dist/_headers', 'utf8');
  const csp = /Content-Security-Policy: (.+)/.exec(headers)![1].replace('upgrade-insecure-requests', '');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (/Content Security Policy|Refused to/i.test(msg.text())) errors.push(msg.text());
  });
  await page.route('**/design-studio/', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } });
  });
  await page.reload();
  await select(page, 'count', '2');
  await click(page, 'files');
  const exportFile = page.waitForEvent('download');
  await click(page, 'nwp');
  await exportFile;
  expect(errors).toEqual([]);
});

test('prefix and VLAN changes update other hints and persist without another edit', async ({ page }) => {
  await tab(page, 'Addressing');
  await page.locator('[data-cidr=staff]').fill('10.1.0.0/16');
  await expect(page.locator('#ds-hint-guest')).toContainText('Overlaps HQ staff');
  await page.locator('[data-cidr=staff]').fill('172.31.16.0/26');
  await expect(page.locator('#ds-hint-staff')).toContainText('172.31.16.1');
  await page.locator('[data-zone=guest]').fill('10');
  await expect(page.locator('#ds-hint-staff')).toContainText('distinct VLANs');
  await page.locator('[data-zone=guest]').fill('33');
  await page.reload();
  await tab(page, 'Addressing');
  await expect(page.locator('[data-zone=guest]')).toHaveValue('33');
  await expect(page.locator('[data-cidr=staff]')).toHaveValue('172.31.16.0/26');
});
