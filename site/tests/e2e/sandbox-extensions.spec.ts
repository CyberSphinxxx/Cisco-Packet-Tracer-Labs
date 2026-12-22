import { test, expect, type Page } from '@playwright/test';
async function open(page: Page, number: string, device: string, params: Record<string, string> = {}) {
  await page.goto('/sandbox/?lab=PTL-' + number + '&temporary=1');
  await expect(page.locator('#lab-id')).toHaveText('PTL-' + number);
  for (const [name, value] of Object.entries(params))
    await page.locator('#parameters select[name=' + name + ']').selectOption(value);
  await page.locator('#device').selectOption({ label: device });
}
const modal = (page: Page) => page.locator('#modal');
const button = (page: Page, name: string) => modal(page).getByRole('button', { name, exact: true }).click();
const choose = (page: Page, name: string, value: string) =>
  modal(page).getByRole('combobox', { name, exact: true }).selectOption(value);
const field = (page: Page, name: string, value: string) => modal(page).getByLabel(name, { exact: true }).fill(value);
async function command(page: Page, line: string) {
  const input = page.locator('#command');
  await input.fill(line);
  await input.press('Enter');
}
test('two PCs can share an ARP lookup and retry over the same learned path', async ({ page }) => {
  await open(page, '0022', 'PC-1', {
    client: '192.168.20.50',
    dns: 'On',
    record: '192.168.20.80',
    alias: 'www.corp.local',
    http: 'On',
  });
  const send = async (cold: boolean) => {
    await page.locator('#ping').click();
    await field(page, 'Destination IPv4 or IPv6', '192.168.20.80');
    await modal(page).getByLabel('Also ping from').selectOption({ label: 'PC-2' });
    await expect(modal(page).getByRole('combobox', { name: 'Second PC starts' })).toHaveValue('auto');
    await button(page, 'Send ping');
    await expect(page.locator('#event')).toContainText('PC-1 → 192.168.20.80 · ' + (cold ? 3 : 4) + '/4 replies');
    await expect(page.locator('#event')).toContainText('PC-2 → 192.168.20.80 · 4/4 replies');
  };
  await send(true);
  await send(false);
});
test('paired pings use the activity order by default and honor a manual simultaneous start', async ({ page }) => {
  for (const manual of [false, true]) {
    await open(page, '0022', 'PC-1');
    await page.locator('#ping').click();
    await field(page, 'Destination IPv4 or IPv6', '192.168.20.80');
    await modal(page).getByLabel('Also ping from').selectOption({ label: 'PC-2' });
    const timing = modal(page).getByRole('combobox', { name: 'Second PC starts' });
    await expect(timing.locator('option:checked')).toContainText('PC-2 first by 50 ms');
    await field(page, 'Second IPv4 destination', '192.168.20.50');
    await expect(timing.locator('option:checked')).toContainText('together');
    await field(page, 'Second IPv4 destination', '');
    if (manual) await timing.selectOption('0');
    await button(page, 'Send ping');
    await expect(page.locator('#event')).toContainText('PC-1 → 192.168.20.80 · ' + (manual ? 3 : 4) + '/4 replies');
    await expect(page.locator('#event')).toContainText('PC-2 → 192.168.20.80 · 3/4 replies');
  }
});
test('two clients starting on the same tick keep their own results in the trace', async ({ page }) => {
  await open(page, '0047', 'PC-Eng1', {
    Engineering: '26',
    Sales: '27',
    DMZ: '28',
    WAN: '30',
    host: '192.168.100.10',
  });
  await page.locator('#ping').click();
  await field(page, 'Destination IPv4 or IPv6', '192.168.100.98');
  await modal(page).getByLabel('Also ping from').selectOption({ label: 'PC-Sales1' });
  await expect(modal(page).getByRole('combobox', { name: 'Second PC starts' }).locator('option:checked')).toContainText(
    'PC-Sales1 first in queue',
  );
  await button(page, 'Send ping');
  await expect(page.locator('#event')).toContainText('PC-Eng1 → 192.168.100.98 · 3/4 replies');
  await expect(page.locator('#event')).toContainText('PC-Sales1 → 192.168.100.98 · 2/4 replies');
});
test('the default ping starts IKE and retries without any clock controls', async ({ page }) => {
  await open(page, '0076', 'PC-HQ', {
    peer: '203.0.113.10',
    profile: 'Matching',
    binding: 'Gi0/0',
    traffic: 'Private LANs',
  });
  for (const replies of [0, 2, 4]) {
    await page.locator('#ping').click();
    await field(page, 'Destination IPv4 or IPv6', '192.168.200.10');
    await expect(modal(page).getByRole('combobox', { name: 'Request timing' })).toHaveValue(
      replies === 0 ? 'startup' : 'spaced',
    );
    await button(page, 'Send ping');
    await expect(page.locator('#event')).toContainText('192.168.200.10 · ' + replies + '/4 replies');
  }
});
test('the IPsec ping recovers during a spaced retry and stays up on the next burst', async ({ page }) => {
  await open(page, '0076', 'PC-HQ', {
    peer: '203.0.113.10',
    profile: 'Matching',
    binding: 'Gi0/0',
    traffic: 'Private LANs',
  });
  const send = async (count: number, spaced = false) => {
    await page.locator('#ping').click();
    await field(page, 'Destination IPv4 or IPv6', '192.168.200.10');
    if (spaced) await choose(page, 'Request timing', 'spaced');
    await button(page, 'Send ping');
    await expect(page.locator('#event')).toContainText('192.168.200.10 · ' + count + '/4 replies');
  };
  await page.locator('#protocols').click();
  await button(page, 'Start timers');
  await page.locator('#close').click();
  await send(0);
  await page.locator('#protocols').click();
  await button(page, 'Advance 1 s');
  await button(page, 'Advance 1 s');
  await page.locator('#close').click();
  await send(2, true);
  await send(4);
});
test('observe convergence, pause one speaker and route around the silent neighbor', async ({ page }) => {
  await open(page, '0068', 'R1', { a: '100', b: '100', orig: 'On' });
  await page.locator('#protocols').click();
  const table = page.locator('#protocol-table');
  await button(page, 'Start timers');
  await expect(table).toContainText('INIT');
  await button(page, 'Advance 1 s');
  await expect(table).toContainText('2WAY');
  await button(page, 'Advance 10 s');
  await expect(table).toContainText('FULL');
  await page.locator('#close').click();
  await page.locator('#device').selectOption({ label: 'R2' });
  await page.locator('#console-tab').click();
  for (const line of ['enable', 'simulation pause ospf', 'simulation advance 40']) await command(page, line);
  await page.locator('#device').selectOption({ label: 'R1' });
  await page.locator('#protocols').click();
  await expect(table).toContainText('10.30.0.0/24  [110/101] via 10.0.13.2');
  await button(page, 'Stop timers');
  await choose(page, 'Table', 'routes');
  await expect(table).toContainText('10.30.0.0/24  [110/21] via 10.0.12.2');
});
test('change the key profile on a laptop and repair the association', async ({ page }) => {
  await open(page, '0035', 'Laptop-1', { ssid: 'Office', auth: 'WPA2-Personal', profile: 'Matching', dhcp: 'On' });
  await page.locator('#protocols').click();
  await button(page, 'Wireless');
  await expect(modal(page).getByRole('list', { name: 'Nearby access points' })).toBeVisible();
  expect(await modal(page).evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await field(page, 'Key profile', 'wrong');
  await button(page, 'Apply wireless');
  await choose(page, 'Table', 'wireless');
  await expect(page.locator('#protocol-table')).toContainText('key confirmation failed');
  await button(page, 'Wireless');
  await button(page, 'Reset wireless');
  await choose(page, 'Table', 'wireless');
  await expect(page.locator('#protocol-table')).toContainText(/Laptop-1[^\n]+Associated/);
  await expect(page.locator('#protocol-table')).toContainText(/Laptop-2[^\n]+key confirmation failed/);
  await field(page, 'Address or name', '192.168.10.100');
  await button(page, 'Send');
  await expect(page.locator('#transaction-result')).toContainText('Return traffic received');
  await expect(page.locator('#wires line[stroke-dasharray]')).toHaveCount(1);
});
test('serve a custom HTTPS page through a DNS record and inspect cache expiry', async ({ page }) => {
  await open(page, '0022', 'DNS-Server', {
    client: '192.168.20.50',
    dns: 'On',
    record: '192.168.20.80',
    alias: 'www.corp.local',
    http: 'On',
  });
  await page.locator('#protocols').click();
  await button(page, 'Services');
  await choose(page, 'Settings', 'zone');
  await field(page, 'Record name', 'example.test');
  await field(page, 'Record value', '192.168.20.80');
  await field(page, 'TTL (seconds)', '5');
  await button(page, 'Save record');
  await button(page, 'Back to protocols');
  await modal(page).getByRole('combobox', { name: 'Device', exact: true }).selectOption({ label: 'Web-Server' });
  await button(page, 'Services');
  await choose(page, 'Settings', 'pages');
  await field(page, 'Certificate name', 'example.test');
  await field(page, 'Page text', '<b>Lab page</b>');
  await button(page, 'Save page');
  await choose(page, 'Settings', 'servers');
  await choose(page, 'HTTPS', 'on');
  await button(page, 'Save listeners');
  await modal(page).getByRole('combobox', { name: 'Device', exact: true }).selectOption({ label: 'PC-1' });
  await choose(page, 'Test', 'https');
  await field(page, 'Address or name', 'example.test');
  await button(page, 'Send');
  await expect(page.locator('#transaction-result')).toContainText('200 OK · <b>Lab page</b>');
  await expect(page.locator('#transaction-result b')).toHaveCount(0);
  await choose(page, 'Table', 'dns');
  await expect(page.locator('#protocol-table')).toContainText('example.test');
  await button(page, 'Advance 10 s');
  await expect(page.locator('#protocol-table')).toContainText('No cached records');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
test('a remote SSH console changes the actual switch and returns to the PC', async ({ page }) => {
  await open(page, '0003', 'PC-Admin', { svi: 'On', ssh: '2', vty: 'SSH', login: 'Local' });
  await page.locator('#console-tab').click();
  await command(page, 'ssh -l admin 192.168.1.2');
  await expect(page.locator('#prompt')).toHaveText('S1>');
  for (const line of ['enable', 'conf t', 'hostname Branch', 'end', 'show run | include hostname', 'exit'])
    await command(page, line);
  await expect(page.locator('#prompt')).toHaveText('C:\\>');
  await expect(page.locator('#device option', { hasText: 'Branch' })).toHaveCount(1);
  await expect(page.locator('#log')).toContainText('SSH session closed.');
});
test('a configured SSH account challenges the client before opening a privileged console', async ({ page }) => {
  await open(page, '0003', 'S1', { svi: 'On', ssh: '2', vty: 'SSH', login: 'Local' });
  await page.locator('#console-tab').click();
  for (const line of ['en', 'conf t', 'ip domain-name lab.local', 'crypto key generate rsa']) await command(page, line);
  await expect(page.locator('#prompt')).toContainText('modulus');
  for (const line of ['1024', 'username admin privilege 15 secret adminpass123', 'end']) await command(page, line);
  await page.locator('#device').selectOption({ label: 'PC-Admin' });
  await page.locator('#console-tab').click();
  await command(page, 'ssh -l admin 192.168.1.2');
  await expect(page.locator('#prompt')).toHaveText('Password:');
  await expect(page.locator('#command')).toHaveAttribute('type', 'password');
  await command(page, 'incorrect-example');
  await expect(page.locator('#prompt')).toHaveText('Password:');
  await command(page, 'adminpass123');
  await expect(page.locator('#prompt')).toHaveText('S1#');
  await command(page, 'sh ip int br');
  await expect(page.locator('#log')).toContainText('FastEthernet0/1');
  await expect(page.locator('#log')).not.toContainText(/incorrect-example|adminpass123/);
});
test('saved laptop settings fail, cipher mismatch prevents a lease and a repaired radio rejoins', async ({ page }) => {
  await open(page, '0035', 'Laptop-1', { ssid: 'Office', auth: 'WPA2-Personal', profile: 'Matching', dhcp: 'On' });
  await page.locator('#protocols').click();
  await button(page, 'Wireless');
  await button(page, 'Use completed radio settings');
  await choose(page, 'Table', 'wireless');
  await expect(page.locator('#protocol-table')).toContainText('No matching beacon');
  await button(page, 'Wireless');
  await button(page, 'Reset wireless');
  await button(page, 'Wireless');
  await choose(page, 'Encryption', 'TKIP');
  await button(page, 'Apply wireless');
  await choose(page, 'Table', 'wireless');
  await expect(page.locator('#protocol-table')).toContainText('cipher mismatch');
  await button(page, 'Wireless');
  await choose(page, 'Encryption', 'AES');
  await button(page, 'Apply wireless');
  await choose(page, 'Table', 'wireless');
  await expect(page.locator('#protocol-table')).toContainText(/Laptop-1[^\n]+Associated/);
});
