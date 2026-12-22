import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const lab = '/labs/switching/vlan-segmentation-and-access-ports/';
const file = readFileSync('../labs/switching/vlan-segmentation-and-access-ports/configs/S1.txt', 'utf8');

async function command(page: Page, cmd: string) {
  const line = page.locator('#command');
  await line.fill(cmd);
  await line.press('Enter');
}
async function paste(page: Page, text: string) {
  await page.locator('#command').evaluate((node, text) => {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    node.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
}
async function open(page: Page) {
  await page.goto('/sandbox/');
  await expect(page.locator('#workspace')).toBeVisible();
}

test('PTL-0009 reference configuration, trace, local draft, portable file and repair', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(lab);
  await expect(page.locator('[data-download=starter]')).toHaveAttribute('href', lab + 'assets/starter.pkt');
  await page.getByRole('link', { name: 'Launch in Sandbox' }).click();
  await expect(page.locator('#nodes button')).toHaveCount(5);
  await page.locator('#check').click();
  await expect(page.locator('#results')).toContainText('Review · Broadcast isolation');
  await page.locator('#back').click();
  await paste(page, file.trimEnd() + '\n');
  await expect(page.locator('#log')).toContainText('Startup configuration saved.');
  await command(page, 'show vlan brief');
  await command(page, 'show interfaces fa0/1 switchport');
  await expect(page.locator('#log')).toContainText('10 (Faculty)');
  await page.locator('.review button').filter({ hasText: 'PC-Faculty-2' }).click();
  await page.locator('#check').click();
  await expect(page.locator('#results')).toContainText('7 of 7');
  await expect(page.locator('#results')).not.toContainText('Try ·');
  const notes = page.waitForEvent('download');
  await page.locator('#notes').click();
  const handoff = await notes;
  expect(handoff.suggestedFilename()).toBe('PTL-0009-setup.txt');
  const text = readFileSync(await handoff.path(), 'utf8');
  expect(text).toContain('PC-Faculty-1 (#2) Fa0 <-> S1 (#1) Fa0/1');
  expect(text).toContain('192.168.20.11 | 255.255.255.0');
  expect(text).toContain('vlan 10\n name Faculty');
  expect(text).toContain('switchport access vlan 20');
  expect(text).toContain('ip address 192.168.99.2');
  await page.locator('#ping').click();
  await page.getByRole('button', { name: 'Send ping' }).click();
  await expect(page.locator('#event')).toContainText('4/4 replies');
  await expect(page.locator('#event')).toContainText('ARP request');
  await page.locator('#next').click();
  await expect(page.locator('#counter')).toContainText('2 /');
  await page.locator('#previous').click();
  await expect(page.locator('#counter')).toContainText('1 /');
  await expect(page.locator('#storage')).toContainText('Saved');
  await page.reload();
  await expect(page.locator('#storage')).toContainText('Restored');
  const download = page.waitForEvent('download');
  await page.locator('#save').click();
  const backup = await download;
  expect(backup.suggestedFilename()).toBe('PTL-0009.nwp');
  await paste(page, 'enable\nconf t\nint fa0/11\nswitchport access vlan 10\nend');
  await command(page, 'show interfaces fa0/11 switchport');
  await page.locator('#check').click();
  await expect(page.locator('#results')).toContainText('Review · Broadcast isolation');
  await page.locator('#undo').click();
  await page.locator('#check').click();
  await expect(page.locator('#results')).toContainText('7 of 7');
  await page.locator('#redo').click();
  await page
    .locator('#upload')
    .setInputFiles({ name: 'bad.nwp', mimeType: 'application/json', buffer: Buffer.from('{"version":99}') });
  await expect(page.locator('#notice')).toContainText('unsupported');
  page.once('dialog', (d) => d.accept());
  await page
    .locator('#upload')
    .setInputFiles({ name: 'lab.nwp', mimeType: 'application/json', buffer: readFileSync(await backup.path()) });
  await expect(page.locator('#notice')).toBeHidden();
  await page.locator('#check').click();
  await expect(page.locator('#results')).toContainText('7 of 7');
  expect(errors).toEqual([]);
});

test('a stale tab can export its edits without overwriting the newer draft', async ({ page, context }) => {
  await open(page);
  const stale = await context.newPage();
  await open(stale);
  await paste(page, 'enable\nconf t\nhostname First');
  await expect(page.locator('#storage')).toContainText('Saved');
  await paste(stale, 'enable\nconf t\nhostname Second');
  await expect(stale.locator('#notice')).toContainText('Another tab');
  const download = stale.waitForEvent('download');
  await stale.locator('#save').click();
  const exported = JSON.parse(readFileSync(await (await download).path(), 'utf8'));
  expect(exported.devices[0].running.name).toBe('Second');
  await stale.close();
  await page.reload();
  await expect(page.locator('#prompt')).toHaveText('First>');
});

test('the generated security policy allows local simulation and checks', async ({ page }) => {
  const headers = readFileSync('dist/_headers', 'utf8');
  const csp = /Content-Security-Policy: (.+)/.exec(headers)![1].replace('upgrade-insecure-requests', '');
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (/Content Security Policy|Refused to/i.test(msg.text())) errors.push(msg.text());
  });
  await page.route('**/sandbox/', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } });
  });
  await open(page);
  await page.locator('#ping').click();
  await page.getByRole('button', { name: 'Send ping' }).click();
  await expect(page.locator('#event')).toContainText('4/4 replies');
  await page.locator('#check').click();
  await expect(page.locator('#results')).toContainText('Review · Broadcast isolation');
  expect(errors).toEqual([]);
});

test('a blank temporary workspace forwards between two new PCs and learns their addresses', async ({ page }) => {
  page.on('dialog', (d) => d.accept());
  await page.goto('/sandbox/?lab=free&temporary=1');
  await expect(page.locator('#empty')).toBeVisible();
  for (const title of ['Access switch', 'PC ·', 'PC ·']) {
    await page.locator('#add').click();
    await page.locator('#body button').filter({ hasText: title }).click();
    if (title === 'Access switch') continue;
    const i = await page.locator('#nodes button').count();
    await page.getByLabel('IPv4 address', { exact: true }).fill('192.168.1.' + i);
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await page.locator('#wire').click();
    await page.getByRole('button', { name: 'Connect', exact: true }).click();
  }
  await expect(page.locator('#network-status')).toContainText('2/2 links up');
  const first = page.locator('[data-node="2"]');
  const rect = (await first.boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width / 2 + 48, rect.y + rect.height / 2 + 45, { steps: 8 });
  await page.mouse.up();
  expect((await first.boundingBox())!.x - rect.x).toBeCloseTo(48, 0);
  await page.locator('#ping').click();
  await page.getByRole('button', { name: 'Send ping' }).click();
  await expect(page.locator('#event')).toContainText('4/4 replies');
  await page.locator('#next').click();
  await expect(page.locator('#play')).toHaveText('Play');
  await page.locator('#console-tab').click();
  await command(page, 'arp -a');
  await expect(page.locator('#log')).toContainText('192.168.1.3  0200.0000.0003');
  await page.locator('[data-node="1"]').click();
  await command(page, 'enable');
  await command(page, 'show mac address-table');
  await expect(page.locator('#log')).toContainText('0200.0000.0002  Fa0/1');
  await expect(page.locator('#log')).toContainText('0200.0000.0003  Fa0/2');
  await page.goto('/sandbox/?lab=free');
  await expect(page.locator('#empty')).toBeVisible();
  await expect(page.locator('#storage')).toContainText('Autosave');
});

test('cable repair, editing PC settings, keyboard movement and fresh workspace', async ({ page }) => {
  await open(page);
  await page.locator('#wire').click();
  await page.getByRole('button', { name: 'Disconnect' }).first().click();
  await expect(page.locator('#wires line')).toHaveCount(3);
  await page.locator('#wire').click();
  await page.getByRole('button', { name: 'Connect', exact: true }).click();
  await expect(page.locator('#wires line')).toHaveCount(4);
  const pc = page.locator('[data-node="2"]');
  await pc.press('Enter');
  await page.getByLabel('IPv4 address', { exact: true }).fill('192.168.10.40');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(pc).toContainText('192.168.10.40');
  await page.locator('#move').click();
  await page.getByLabel('Horizontal %').fill('30');
  await page.locator('#body button').click();
  expect(await pc.evaluate((node) => (node as HTMLElement).style.left)).toBe('30%');
  await page.locator('#console-tab').click();
  await command(page, 'ping 192.168.20.11');
  await expect(page.locator('#event')).toContainText('No default gateway');
  await page.locator('#new').click();
  await page.getByRole('button', { name: 'Blank workspace' }).click();
  await expect(page.locator('#empty')).toBeVisible();
  for (const title of ['Access switch', 'PC ·']) {
    await page.locator('#add').click();
    await page.locator('#body button').filter({ hasText: title }).click();
  }
  await expect(page.locator('#nodes button')).toHaveCount(2);
  await page.locator('#wire').click();
  await page.getByRole('button', { name: 'Connect', exact: true }).click();
  await expect(page.locator('#network-status')).toContainText('1/1 links up');
});

test('assemble PTL-0009 from the unwired starter and inspect the saved switch', async ({ page }) => {
  await open(page);
  page.on('dialog', (d) => d.accept());
  await page.locator('#new').click();
  await page.getByRole('button', { name: /unwired PCs/ }).click();
  await expect(page.locator('#wires line')).toHaveCount(0);
  const ports = [1, 2, 11, 12];
  for (const [i, port] of ports.entries()) {
    await page.locator('[data-node="' + (i + 2) + '"]').click();
    const ip = page.getByLabel('IPv4 address', { exact: true });
    if (i === 0) {
      await ip.fill('192.168.10.255');
      await page.getByRole('button', { name: 'Apply', exact: true }).click();
      await expect(page.locator('#settings .form-error')).toContainText('host address');
    }
    await ip.fill('192.168.' + (i < 2 ? '10' : '20') + '.' + (11 + (i % 2)));
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await page.locator('#wire').click();
    await page.getByRole('combobox', { name: 'To port', exact: true }).selectOption(String(port - 1));
    await page.getByRole('button', { name: 'Connect', exact: true }).click();
  }
  await page.locator('[data-node="1"]').click();
  await paste(page, file.trimEnd());
  await expect(page.locator('#prompt')).toContainText('Destination filename');
  await command(page, '');
  await expect(page.locator('#port-tags')).toContainText('VLAN 20');
  await page.locator('#check').click();
  await expect(page.locator('#results')).toContainText('7 of 7');
  await page.locator('#settings-tab').click();
  await page.getByRole('combobox', { name: 'Switch port', exact: true }).selectOption('10');
  await page.getByLabel('Access VLAN', { exact: true }).fill('10');
  await page.getByRole('button', { name: 'Apply port' }).click();
  await expect(page.locator('#switch-port')).toHaveValue('10');
  await page.locator('#console-tab').click();
  await command(page, 'show interfaces fa0/11 switchport');
  await expect(page.locator('#log')).toContainText('10 (Faculty)');
  await page.locator('#settings-tab').click();
  await page.getByRole('button', { name: 'Reload switch' }).click();
  await page.locator('#check').click();
  await expect(page.locator('#results')).toContainText('7 of 7');
});

test('light and dark layout, accessibility, storage failure and standalone downloads', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'indexedDB', {
      get() {
        throw new Error('disabled');
      },
    }),
  );
  await open(page);
  await expect(page.locator('#notice')).toContainText('temporarily');
  await expect(page.locator('#starter')).toHaveAttribute('href', lab + 'assets/starter.pkt');
  const download = page.waitForEvent('download');
  await page.locator('#starter').click();
  const starter = await download;
  expect(starter.suggestedFilename()).toBe('starter.pkt');
  expect(readFileSync(await starter.path()).equals(readFileSync('..' + lab + 'assets/starter.pkt'))).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((el, theme) => el.setAttribute('data-theme', theme), theme);
    const scan = await new AxeBuilder({ page }).include('#sandbox').analyze();
    expect(scan.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual([]);
  }
  for (const width of [1280, 768, 640, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
