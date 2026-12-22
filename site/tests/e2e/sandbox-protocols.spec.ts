import { test, expect, type Page } from '@playwright/test';

async function command(page: Page, line: string) {
  const input = page.locator('#command');
  await input.fill(line);
  await input.press('Enter');
}
test('a live OSPF cost change, timer mismatch and repair change both the console and the route table', async ({
  page,
}) => {
  await page.goto('/sandbox/?lab=PTL-0068&temporary=1');
  await expect(page.locator('#lab-id')).toHaveText('PTL-0068');
  for (const key of ['a', 'b']) await page.locator('#parameters select[name=' + key + ']').selectOption('100');
  await page.locator('#parameters select[name=orig]').selectOption('On');
  await page.locator('#device').selectOption({ label: 'R1' });
  await page.locator('#console-tab').click();
  for (const line of ['enable', 'show ip ospf neighbor', 'show ip route ospf']) await command(page, line);
  await expect(page.locator('#log')).toContainText('FULL');
  await expect(page.locator('#log')).toContainText('via 10.0.12.2');
  await page.locator('#protocols').click();
  await expect(page.locator('#protocol-table')).toContainText('10.30.0.0/24  [110/21] via 10.0.12.2');
  await page.locator('#close').click();
  for (const line of ['conf t', 'int gi0/1', 'ip ospf hello-interval 15', 'end']) await command(page, line);
  await page.locator('#protocols').click();
  await expect(page.locator('#protocol-table')).toContainText('interval mismatch');
  await expect(page.locator('#protocol-table')).toContainText('10.30.0.0/24  [110/101] via 10.0.13.2');
  await page.locator('#close').click();
  await page.locator('#check').click();
  await expect(page.locator('#results')).toContainText('Review ·');
  await page.locator('#back').click();
  await page.locator('#console-tab').click();
  for (const line of ['conf t', 'int gi0/1', 'ip ospf hello-interval 10', 'end']) await command(page, line);
  await page.locator('#check').click();
  await expect(page.locator('#results')).toContainText('Live reachability');
  await expect(page.locator('#results')).not.toContainText('Review ·');
});

test('lease release, renewal, table inspection and expiration use the same project', async ({ page }) => {
  await page.goto('/sandbox/?lab=PTL-0059&temporary=1');
  await page.locator('#parameters select[name=excluded]').selectOption('10');
  await page.locator('#device').selectOption({ label: 'PC-1' });
  await page.locator('#console-tab').click();
  await command(page, 'ipconfig /release');
  await command(page, 'ipconfig /renew');
  await expect(page.locator('#log')).toContainText('ACK · 192.168.50.11');
  await page.locator('#protocols').click();
  const modal = page.locator('#modal');
  await modal.getByRole('combobox', { name: 'Table', exact: true }).selectOption('leases');
  await expect(page.locator('#protocol-table')).toContainText('192.168.50.11');
  await modal.getByRole('button', { name: 'Advance 1 hour' }).click();
  await expect(page.locator('#protocol-table')).toContainText('No active leases.');
  await modal.getByRole('combobox', { name: 'Test', exact: true }).selectOption('renew');
  await modal.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('#transaction-result')).toContainText('ACK · 192.168.50.11');
  await expect(page.locator('#protocol-table')).toContainText('192.168.50.11');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
