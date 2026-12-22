import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const routes = {
  '0008': 'ios-navigation-and-initial-config',
  '0014': 'default-gateway-troubleshooting',
  '0016': 'mac-learning-and-arp',
};
const base = '/labs/network-fundamentals/';
async function launch(page: Page, id: keyof typeof routes) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const path = base + routes[id] + '/';
  await page.goto(path);
  await page.getByRole('link', { name: 'Launch in Sandbox' }).click();
  await expect(page.locator('#workspace')).toBeVisible();
  await expect(page.locator('#lab-id')).toHaveText('PTL-' + id);
  await expect(page.locator('#starter')).toHaveAttribute('href', path + 'assets/starter.pkt');
}
async function select(page: Page, id: number, settings = false) {
  await page.locator('[data-node="' + id + '"]').click();
  await page.locator(settings ? '#settings-tab' : '#console-tab').click();
}
async function cmd(page: Page, ...commands: string[]) {
  const line = page.locator('#command');
  for (const command of commands) {
    await line.fill(command);
    await line.press('Enter');
  }
}
async function ping(page: Page, ip: string, result: string) {
  await page.locator('#console-tab').click();
  await cmd(page, 'ping ' + ip);
  await expect(page.locator('#trace')).toBeVisible();
  await expect(page.locator('#event')).toContainText(result);
}
async function score(page: Page, text: string) {
  await page.locator('#check').click();
  await expect(page.locator('#results')).toContainText(text);
}
async function paste(page: Page, text: string) {
  await page.locator('#command').evaluate((node, text) => {
    const data = new DataTransfer();
    data.setData('text/plain', text);
    node.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
}
test('PTL-0008 serial cabling, real config text, save, reload, password prompts and isolated drafts', async ({
  page,
}) => {
  await launch(page, '0008');
  await expect(page.locator('#wires .serial')).toHaveCount(1);
  await page.locator('#wire').click();
  await page.getByRole('button', { name: 'Disconnect console' }).click();
  await select(page, 1);
  await expect(page.locator('#command')).toBeDisabled();
  await page.locator('#wire').click();
  await page.getByRole('button', { name: 'Connect console' }).click();
  await select(page, 2, true);
  await page.locator('#serial-open').click();
  await page.getByRole('button', { name: 'Open terminal' }).click();
  await expect(page.locator('#prompt')).toHaveText('Switch>');
  await cmd(page, 'configure terminal');
  await expect(page.locator('#log')).toContainText('Unsupported');
  await page.locator('#help').click();
  await page.locator('#command').fill('en');
  await page.locator('#command').press('Tab');
  await expect(page.locator('#command')).toHaveValue('enable ');
  await page.locator('#command').press('Escape');
  await paste(page, readFileSync('..' + base + routes['0008'] + '/configs/S1.txt', 'utf8').trimEnd() + '\n');
  await expect(page.locator('#log')).toContainText('Startup configuration saved.');
  await cmd(page, 'show running-config | include password|secret', 'show startup-config');
  await expect(page.locator('#log')).toContainText('password 7 [masked');
  await cmd(page, 'conf t', 'hostname Lost', 'end', 'reload', '', '');
  await expect(page.locator('#prompt')).toHaveText('Password:');
  await expect(page.locator('#command')).toHaveAttribute('type', 'password');
  await expect(page.locator('#log')).toContainText('Authorized Access Only!');
  await cmd(page, 'wrong-attempt', 'cisco', 'enable', 'bad-attempt');
  await expect(page.locator('#log')).toContainText('Bad secrets');
  await cmd(page, 'class');
  await expect(page.locator('#prompt')).toHaveText('S1#');
  await expect(page.locator('#log')).not.toContainText('wrong-attempt');
  await expect(page.locator('#log')).not.toContainText('cisco');
  await score(page, '7 of 7');
  await expect(page.locator('#results')).not.toContainText('Try ·');
  await expect(page.locator('#storage')).toContainText('Saved');
  const event = page.waitForEvent('download');
  await page.locator('#save').click();
  const project = await event;
  const buffer = readFileSync(await project.path());
  expect(buffer.toString()).not.toMatch(/class|cisco|wrong-attempt/);
  await page.locator('#choose-lab').click();
  await page.locator('#body a').filter({ hasText: 'PTL-0009' }).click();
  await expect(page.locator('#nodes button')).toHaveCount(5);
  await expect(page.locator('#prompt')).toHaveText('S1>');
  await score(page, 'Review · Broadcast isolation');
  page.on('dialog', (d) => d.accept());
  await page.locator('#upload').setInputFiles({ name: 'console.nwp', mimeType: 'application/json', buffer });
  await expect(page.locator('#lab-id')).toHaveText('PTL-0008');
  await expect(page.locator('#storage')).toContainText('Saved');
  await page.reload();
  await expect(page.locator('#storage')).toContainText('Restored');
  await page.locator('#serial-open').click();
  await page.getByRole('button', { name: 'Open terminal' }).click();
  await expect(page.locator('#prompt')).toHaveText('Password:');
  await score(page, '7 of 7');
});
test('PTL-0016 observes cold ARP, four learned MACs, unused IP, flooding, relearning and aging', async ({ page }) => {
  await launch(page, '0016');
  await cmd(page, 'arp -a');
  await expect(page.locator('#log')).toContainText('No ARP entries');
  await select(page, 2);
  await cmd(page, 'en', 'show mac address-table dynamic');
  await select(page, 3);
  await ping(page, '192.168.1.20', '4/4 replies');
  await expect(page.locator('#event')).toContainText('ARP request');
  await page.locator('#console-tab').click();
  await cmd(page, 'arp -a');
  await expect(page.locator('#log')).toContainText('192.168.1.20  0200.0000.0004');
  await ping(page, '192.168.1.1', 'TTL=255');
  await select(page, 5);
  await ping(page, '192.168.1.10', 'TTL=128');
  await select(page, 2);
  await cmd(page, 'show mac address-table');
  await expect(page.locator('#log')).toContainText('Gi0/1');
  await select(page, 3);
  await ping(page, '192.168.1.99', 'No ARP reply');
  await page.locator('#console-tab').click();
  await cmd(page, 'arp -a');
  await expect(page.locator('#log')).not.toContainText('192.168.1.99  0200');
  await select(page, 2);
  await cmd(page, 'clear mac address-table dynamic');
  await select(page, 3);
  await ping(page, '192.168.1.20', 'Echo request');
  await expect(page.locator('#event')).toContainText('unknown unicast');
  await page.locator('#next').click();
  await expect(page.locator('#event')).toContainText('PC-B');
  await page.locator('#age').click();
  await expect(page.locator('#time-state')).toContainText('2 expired');
  await page.locator('#console-tab').click();
  await cmd(page, 'arp -a', 'arp -d');
  await score(page, '9 of 9');
  await expect(page.locator('#storage')).toContainText('Saved');
  await page.reload();
  await score(page, '9 of 9');
});
test('PTL-0014 repairs missing and wrong gateways and a router outage, local ping survives', async ({ page }) => {
  await launch(page, '0014');
  const local = '192.168.10.11',
    remote = '192.168.20.10',
    correct = '192.168.10.1';
  const gateway = async (value: string) => {
    await page.locator('#settings-tab').click();
    await page.getByLabel('Gateway (optional)').fill(value);
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
  };
  await cmd(page, 'ipconfig');
  await expect(page.locator('#log')).toContainText('0.0.0.0');
  await ping(page, local, 'TTL=128');
  await ping(page, remote, 'No default gateway');
  await score(page, 'Review · Round trip');
  await gateway(correct);
  await ping(page, correct, 'TTL=255');
  await ping(page, '192.168.20.1', 'TTL=255');
  await ping(page, remote, 'TTL=127');
  await page.locator('#console-tab').click();
  await cmd(page, 'arp -a');
  await expect(page.locator('#log')).toContainText(correct + '  0200');
  await expect(page.locator('#log')).not.toContainText(remote + '  0200');
  await gateway('192.168.10.254');
  await ping(page, remote, 'No ARP reply from 192.168.10.254');
  await ping(page, local, '4/4 replies');
  await gateway(correct);
  await select(page, 1);
  await cmd(page, 'enable', 'conf t', 'int gi0/0/0', 'shut', 'do show ip int br', 'do show ip route');
  await expect(page.locator('#log')).toContainText('administratively down');
  await expect(page.locator('#network-status')).toContainText('4/5 links up');
  await select(page, 3);
  await ping(page, remote, '0/4 replies');
  await ping(page, local, '4/4 replies');
  await select(page, 1);
  await cmd(page, 'no shutdown', 'end', 'show ip route');
  await expect(page.locator('#log')).toContainText('192.168.10.0/24');
  await select(page, 3);
  await ping(page, remote, 'TTL=127');
  await score(page, '6 of 6');
  await expect(page.locator('#results')).not.toContainText('Try ·');
  await expect(page.locator('#storage')).toContainText('Saved');
  await page.reload();
  await score(page, '6 of 6');
});
test('free practice router settings share the CLI configuration and reject overlapping LANs', async ({ page }) => {
  await page.goto('/sandbox/?lab=free');
  await page.locator('#add').click();
  await page.locator('#body button').filter({ hasText: 'Router ·' }).click();
  await page.locator('#settings-tab').click();
  const ip = page.getByLabel('Interface IPv4', { exact: true });
  const apply = page.getByRole('button', { name: 'Apply interface' });
  await ip.fill('10.0.0.1');
  await page.getByRole('combobox', { name: 'Admin state' }).selectOption('on');
  await apply.click();
  await page.locator('#router-port').selectOption('1');
  await ip.fill('10.0.0.2');
  await apply.click();
  await expect(page.locator('#settings').getByRole('alert')).toHaveText('Overlapping interface subnets.');
  await ip.fill('10.0.1.1');
  await apply.click();
  await expect(page.locator('#router-port')).toHaveValue('1');
  await page.getByRole('button', { name: 'Save startup' }).click();
  await page.locator('#console-tab').click();
  await cmd(page, 'en', 'show startup-config');
  await expect(page.locator('#log')).toContainText('ip address 10.0.0.1');
  await expect(page.locator('#log')).toContainText('ip address 10.0.1.1');
});
test('new starters are accessible, fit narrow screens and open in their own workspaces', async ({ page }) => {
  for (const id of ['0008', '0016', '0014']) {
    await page.goto('/sandbox/?lab=PTL-' + id);
    await expect(page.locator('#workspace')).toBeVisible();
    const scan = await new AxeBuilder({ page }).include('#sandbox').analyze();
    expect(scan.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])).toEqual([]);
    await page.setViewportSize({ width: 320, height: 800 });
    expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(320);
  }
});
test('PTL-0057 separates switch link quality from a router outage', async ({ page }) => {
  await page.goto('/labs/troubleshooting/physical-interface-duplex-link-diagnostics/');
  await page.getByRole('link', { name: 'Launch in Sandbox' }).click();
  await expect(page.locator('#lab-id')).toHaveText('PTL-0057');
  await select(page, 2);
  await cmd(page, 'enable', 'show interfaces Fa0/1');
  await expect(page.locator('#log')).toContainText('Half-duplex, 10Mb/s');
  await select(page, 1);
  await cmd(page, 'enable', 'show ip int brief', 'conf t', 'int Gi0/1', 'no shut', 'end');
  await select(page, 3);
  await ping(page, '172.16.20.10', '4/4 replies');
  await score(page, 'Review · Access port');
  await select(page, 2, true);
  await page.getByRole('combobox', { name: 'Speed', exact: true }).selectOption('100');
  await page.getByRole('combobox', { name: 'Duplex', exact: true }).selectOption('full');
  await page.getByRole('button', { name: 'Apply port' }).click();
  await score(page, '5 of 5');
  await expect(page.locator('#storage')).toContainText('Saved');
  await page.reload();
  await score(page, '5 of 5');
});
test('PTL-0024 follows CDP holdtime and recovers S3', async ({ page }) => {
  await page.goto('/sandbox/?lab=PTL-0024');
  await select(page, 2);
  await cmd(page, 'enable', 'show cdp neighbors detail');
  await expect(page.locator('#log')).toContainText('Total entries: 3');
  await select(page, 3);
  await cmd(page, 'enable', 'conf t', 'int fa0/10', 'no cdp enable', 'end');
  await select(page, 4);
  await cmd(page, 'enable', 'conf t', 'no cdp run', 'end');
  await select(page, 2);
  for (let t = 0; t < 3; t++) await page.locator('#age').click();
  await cmd(page, 'show cdp neighbors');
  await expect(page.locator('#log')).toContainText('Total entries: 2');
  await select(page, 4);
  await cmd(page, 'conf t', 'cdp run', 'end');
  await score(page, '6 of 6');
});
test('PTL-0058 migrates both ends of each cable', async ({ page }) => {
  await page.goto('/sandbox/?lab=PTL-0058');
  for (const id of [1, 2, 3]) {
    await select(page, id);
    await cmd(page, 'enable', 'show cdp neighbors', 'conf t', 'lldp run', 'no cdp run', 'end');
  }
  await cmd(page, 'show lldp neighbors detail');
  await expect(page.locator('#log')).toContainText('SW1-East');
  await score(page, '5 of 5');
});
test('PTL-0056 shows a silent return path and four real hops after repair', async ({ page }) => {
  await page.goto('/labs/troubleshooting/icmp-ping-traceroute-ttl-investigation/');
  await page.getByRole('link', { name: 'Launch in Sandbox' }).click();
  await select(page, 4);
  await cmd(page, 'tracert 192.168.30.10');
  await expect(page.locator('#log')).toContainText('3 *');
  await select(page, 1);
  await cmd(page, 'ping 192.168.30.10 source 10.1.12.1', 'ping 192.168.30.10 source 192.168.10.1');
  await expect(page.locator('#log')).toContainText('5/5 replies');
  await expect(page.locator('#log')).toContainText('0/5 replies');
  await select(page, 3);
  await cmd(page, 'enable', 'conf t', 'ip route 192.168.10.0 255.255.255.0 10.1.23.1', 'end', 'show ip route');
  await select(page, 4);
  await cmd(page, 'tracert 192.168.30.10');
  await expect(page.locator('#log')).toContainText('4 192.168.30.10');
  await ping(page, '192.168.30.10', 'TTL=125');
  await score(page, '4 of 4');
});
test('PTL-0048 repairs the PC, branch default and third HQ interface route', async ({ page }) => {
  await page.goto('/labs/routing/multi-site-routing-with-branch-networks/');
  await page.getByRole('link', { name: 'Launch in Sandbox' }).click();
  await select(page, 5, true);
  await page.getByLabel('Gateway (optional)').fill('10.20.0.1');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await select(page, 2);
  await cmd(
    page,
    'enable',
    'conf t',
    'no ip route 0.0.0.0 0.0.0.0 172.16.12.5',
    'ip route 0.0.0.0 0.0.0.0 172.16.12.1',
    'end',
  );
  await select(page, 5);
  await ping(page, '10.10.0.10', '4/4 replies');
  await ping(page, '10.30.0.10', '0/4 replies');
  await select(page, 1);
  await cmd(page, 'enable', 'conf t', 'ip route 10.30.0.0 255.255.255.0 172.16.13.2', 'end', 'show ip route static');
  await expect(page.locator('#log')).toContainText('GigabitEthernet0/0/2');
  await select(page, 5);
  await ping(page, '10.30.0.10', '4/4 replies');
  await score(page, '6 of 6');
});
