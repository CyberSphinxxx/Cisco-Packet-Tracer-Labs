import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { workshops } from '../../src/lib/sandbox/workshops/catalog';
import { defaults, type Scenario } from '../../src/lib/sandbox/workshops/core';

function solve(s: Scenario) {
  const entries = Object.entries(s.fields);
  const values = defaults(s);
  function tryOption(i: number): boolean {
    if (i === entries.length) return s.run(values).every((x) => x.pass);
    const [k, f] = entries[i];
    for (const value of f.options) {
      values[k] = value;
      if (tryOption(i + 1)) return true;
    }
    return false;
  }
  if (!tryOption(0)) throw new Error('Unsolvable exercise');
  return values;
}

test('open a lab, diagnose DHCP, compare, save, restore and switch back to VLANs', async ({ page }) => {
  await page.goto('/sandbox/?lab=PTL-0009');
  await page.locator('#choose-lab').click();
  await page.getByRole('searchbox').fill('0059');
  await page.locator('#body a').click();
  await expect(page.locator('#score')).toHaveText('0 of 3 checks passed');
  await page.locator('select[name=excluded]').selectOption('253');
  await expect(page.locator('#score')).toHaveText('1 of 3 checks passed');
  await page.locator('#mark').click();
  await page.locator('select[name=excluded]').selectOption('10');
  await page.locator('#check').click();
  await expect(page.locator('#score')).toHaveText('3 of 3 checks passed');
  await expect(page.locator('#observations')).toContainText('192.168.50.12');
  await page.locator('#undo').click();
  await expect(page.locator('#score')).toHaveText('1 of 3 checks passed');
  await page.locator('#redo').click();
  await page.locator('#comparison summary').click();
  await expect(page.locator('#comparison-body')).toContainText('253 → 10');
  await page.locator('summary').filter({ hasText: 'Lab notes' }).click();
  await page.locator('#journal').fill('Renewed both leases.');
  await expect(page.locator('#storage')).toHaveText('Saved on this device');
  await page.reload();
  await expect(page.locator('#journal')).toHaveValue('Renewed both leases.');
  const saving = page.waitForEvent('download');
  await page.locator('#save').click();
  const copy = await saving;
  expect(copy.suggestedFilename()).toBe('PTL-0059.nwp');
  const data = await readFile(await copy.path());
  const network = JSON.parse(data.toString());
  expect(network.devices).toHaveLength(5);
  expect(network.exercise.notes).toBe('Renewed both leases.');
  const notes = page.waitForEvent('download');
  await page.locator('#notes').click();
  expect(await readFile(await (await notes).path(), 'utf-8')).toContain('Renewed both leases.');
  await page.locator('#new').click();
  await page.getByRole('button', { name: 'Reset settings' }).click();
  await expect(page.locator('#score')).toHaveText('0 of 3 checks passed');
  page.once('dialog', (dialog) => dialog.accept());
  await page
    .locator('#upload')
    .setInputFiles({ name: copy.suggestedFilename(), mimeType: 'application/json', buffer: data });
  await expect(page.locator('#score')).toHaveText('3 of 3 checks passed');
  await expect(page.locator('#storage')).toHaveText('Saved on this device');
  await page.locator('#choose-lab').click();
  await page.locator('#body a').filter({ hasText: 'PTL-0009' }).click();
  await expect(page.locator('#nodes button')).toHaveCount(5);
});

test('project launch, temporary draft isolation and unsupported file recovery', async ({ page }) => {
  await page.goto('/projects/school-computer-lab-network/');
  await page.getByRole('link', { name: 'Launch in Sandbox' }).click();
  await expect(page.locator('#lab-id')).toHaveText('Capstone');
  await page.goto('/sandbox/?lab=school-computer-lab-network&temporary=1');
  await page.locator('select[name=uplink]').selectOption('Both');
  await page
    .locator('#upload')
    .setInputFiles({ name: 'invalid.nwp', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.locator('#notice')).toContainText('focused exercise');
  await expect(page.locator('select[name=uplink]')).toHaveValue('Both');
  const other = await page.context().newPage();
  await other.goto('/sandbox/?lab=school-computer-lab-network');
  await expect(other.locator('select[name=uplink]')).toHaveValue('Neither');
});

const all = [...workshops];
for (let i = 0; i < all.length; i += 16) {
  test(
    'edit, break, restore and complete networks ' + (i + 1) + '–' + Math.min(i + 16, all.length),
    async ({ page, request }, info) => {
      test.setTimeout(180000);
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));
      for (const [id, s] of all.slice(i, i + 16)) {
        await test.step(id, async () => {
          await page.goto('/sandbox/?lab=' + id, { waitUntil: 'domcontentloaded' });
          await expect(page.locator('#score')).toBeVisible();
          const nodes = page.locator('#nodes button');
          const deviceCount = await nodes.count();
          expect(deviceCount).toBeGreaterThan(1);
          await expect(page.locator('#wire')).toBeVisible();
          await expect(page.locator('#ping')).toBeEnabled();
          await page.locator('#settings-tab').click();
          const name = page.locator('#settings').getByLabel('Device name');
          const original = await name.inputValue();
          await name.fill('EditedDevice');
          await page.locator('#settings').getByRole('button', { name: 'Apply', exact: true }).click();
          await expect(nodes.filter({ hasText: 'EditedDevice' })).toHaveCount(1);
          await page.locator('#undo').click();
          await expect(name).toHaveValue(original);
          const guide = await page.locator('#guide').getAttribute('href');
          if (info.project.name === 'desktop') {
            const response = await request.get(guide!);
            expect(response.ok()).toBe(true);
            expect(await response.text()).toContain('/sandbox/?lab=' + id);
          }
          await expect(page.locator('#starter')).toHaveAttribute('href', guide + 'assets/starter.pkt');
          await expect(page.locator('#topology')).toBeVisible();
          await expect
            .poll(() => page.locator('#topology').evaluate((img: HTMLImageElement) => img.naturalWidth))
            .toBeGreaterThan(0);
          expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
          const solution = solve(s);
          await page.locator('#parameters').evaluate((form, values) => {
            for (const input of form.querySelectorAll('select')) {
              input.value = values[input.name];
              input.dispatchEvent(new Event('change', { bubbles: true }));
            }
          }, solution);
          await expect(page.locator('#observations .good')).toHaveCount(s.run(solution).length);
          await page.locator('#wire').click();
          await page.locator('#body').getByRole('button', { name: 'Disconnect', exact: true }).first().click();
          await page.locator('#check').click();
          await expect(page.locator('#results')).toContainText('Review · Cables');
          await page.locator('#undo').click();
          await page.locator('#check').click();
          await expect(page.locator('#results')).toContainText('Live reachability');
          await expect(page.locator('#results')).not.toContainText('Review ·');
          await expect(nodes).toHaveCount(deviceCount);
          await page.locator('#back').click();
          await expect(page.locator('#storage')).toHaveText('Saved on this device');
        });
      }
      expect(errors).toEqual([]);
    },
  );
}
test('import a legacy exercise from PTL-0009 and edit the live tagged path through the CLI', async ({ page }) => {
  const id = 'PTL-0010',
    s = workshops.get(id)!;
  const file = {
    format: 'netwaypoint',
    kind: 'workshop',
    version: 1,
    lesson: id,
    values: solve(s),
    baseline: defaults(s),
    notes: 'Before migration',
  };
  await page.goto('/sandbox/?lab=PTL-0009');
  await expect(page.locator('#lab-id')).toHaveText('PTL-0009');
  page.once('dialog', (d) => d.accept());
  await page
    .locator('#upload')
    .setInputFiles({ name: 'legacy.nwp', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(file)) });
  await expect(page.locator('#lab-id')).toHaveText(id);
  await expect(page.locator('#journal')).toHaveValue('Before migration');
  const run = async (line: string) => {
    await page.locator('#command').fill(line);
    await page.locator('#command').press('Enter');
  };
  await page.locator('#device').selectOption({ label: 'S1' });
  for (const line of ['enable', 'configure terminal', 'interface Gi0/1', 'switchport trunk allowed vlan 10'])
    await run(line);
  await expect(page.locator('#parameters [name=trunk]')).toHaveValue('10');
  const send = async (count: number) => {
    await page.locator('#device').selectOption({ label: 'PC-Faculty' });
    await page.locator('#console-tab').first().click();
    await run('ping 192.168.20.10');
    await expect(page.locator('#event')).toContainText(count + '/4 replies');
  };
  await send(0);
  await page.locator('#parameters [name=trunk]').selectOption('10,20');
  await send(4);
  await expect(page.locator('#storage')).toHaveText('Saved on this device');
  await page.reload();
  await expect(page.locator('#nodes button')).toHaveCount(4);
  await expect(page.locator('#journal')).toHaveValue('Before migration');
});
test('IPv6 capstone forwarding responds to gateway edits, and a new device survives a reload', async ({ page }) => {
  const id = 'ipv6-dual-stack-enterprise-migration';
  await page.goto('/sandbox/?lab=' + id);
  const solution = solve(workshops.get(id)!);
  for (const [key, value] of Object.entries(solution))
    await page.locator('#parameters select[name="' + key + '"]').selectOption(value);
  const send = async (count: number) => {
    await page.locator('#ping').click();
    await page.locator('#body').getByLabel('Destination IPv4 or IPv6').fill('2001:db8:50::50');
    await page.getByRole('button', { name: 'Send ping', exact: true }).click();
    await expect(page.locator('#event')).toContainText(count + '/4 replies');
  };
  await send(4);
  await page.locator('#settings-tab').click();
  await page.getByLabel('IPv6 gateway').fill('');
  await page.locator('#settings').getByRole('button', { name: 'Apply', exact: true }).click();
  await send(0);
  await page.locator('#undo').click();
  await send(4);
  await page.locator('#add').click();
  await page.locator('#body').getByRole('button', { name: 'Server', exact: true }).click();
  await expect(page.locator('#storage')).toHaveText('Saved on this device');
  await page.reload();
  await expect(page.locator('#nodes button')).toHaveCount(7);
  await expect(page.locator('#nodes')).toContainText('Server7');
});
