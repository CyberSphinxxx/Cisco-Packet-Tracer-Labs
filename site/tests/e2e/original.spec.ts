import { createRequire } from 'node:module';
import { expect, test, type Locator } from '@playwright/test';
import type { AxeResults } from 'axe-core';
import { IMPLEMENTED_TOOLS } from '../../src/lib/tools/registry';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const original = IMPLEMENTED_TOOLS.filter((tool) => Number(tool.id.slice(1)) <= 51);

test('exact original tool names lead to their own pages in site search', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'Pagefind uses one static index for all viewports.');
  test.setTimeout(120000);
  await page.goto('/search/');
  const search = page.locator('.search-page [data-search-input]');
  const first = page.locator('.search-page .search-result-title').first();
  for (const tool of original) {
    await search.fill(tool.name);
    await expect.soft(first, tool.name).toHaveAttribute('href', '/tools/' + tool.slug + '/');
  }
});

// An edit, an optional submit action, and evidence from the re-rendered output.
// Special interactions below also cover drills, resets and sensitive output.
type Vector = [string, string, string, string | RegExp];
const cases: Record<string, Vector> = {
  T01: ['t01-address', '192.168.1.130/30', 'Calculate', '192.168.1.128/30'],
  T02: ['t02-value', '0.0.0.255', 'Convert', '00000000.00000000.00000000.11111111'],
  T03: ['t03-o0', '00001010', 'Convert', '10.168.'],
  T04: ['t04-subnets', '8', 'Calculate', '192.168.1.224/27'],
  T05: ['vlsm-name-r1', 'NorthWing', 'Allocate VLSM', 'NorthWing'],
  T06: ['t06-val', '/22', 'Calculate', '0.0.3.255'],
  T07: ['t07-routes', '10.1.0.0/25\n10.1.0.128/25', 'Summarize', '10.1.0.0/24'],
  T08: ['t08-end', '192.0.2.5', 'Convert range', '192.0.2.5/32'],
  T09: ['t09-address', '3fff::1', 'Classify', '3fff::/20'],
  T10: ['ov-c-o2', '172.16.0.0/16', 'Check overlaps', 'No overlaps'],
  T11: ['', '', '::1/128', '::1/128'],
  T12: ['t12-val', '2001:0db8:0:0:1:0:0:2', 'Normalize', '2001:db8::1:0:0:2'],
  T13: ['t13-target', '50', 'Calculate', '2001:db8:0:c000::/50'],
  T14: ['t14-mac', '00:11:22:33:44:55', 'Generate EUI-64', '0211:22ff:fe33:4455'],
  T15: ['t15-name', 'LAB_WEB', 'Generate ACL', 'ip access-list extended LAB_WEB'],
  T16: ['input', 'BLUE', 'Generate VLAN config', 'name BLUE'],
  T17: ['t17-pool', 'BRANCH_12', 'Generate DHCP config', 'ip dhcp pool BRANCH_12'],
  T18: ['t18-ad', '222', 'Generate route', /ip route .+ 222/],
  T19: ['', '', 'Set 10 Gbps reference', /10,?000 Mbps|reference-bandwidth 10000/],
  T20: ['t20-vlan', '17', 'Evaluate root bridge', '24593'],
  T21: ['t21-rif', 'Gi0/2', 'Generate ROAS config', 'Gi0/2.10'],
  T22: ['t22-cnt', '1', 'Generate passwords', 'Generated 1 password'],
  T23: ['t23-mac', '02-12-34-56-78-90', 'Convert', '0212.3456.7890'],
  T24: ['t24-val', '165', 'Convert', '10100101'],
  T25: ['t25-size', '2', 'Calculate time', '160 s'],
  T26: ['t26-q', '443', '', /HTTPS/],
  T27: ['', '', 'Reveal solution', 'Solution revealed'],
  T28: ['', '', 'Reveal worked solution', 'solution revealed'],
  T29: ['', '', 'Reveal', 'Solution revealed'],
  T30: ['t30-p1-label', 'West Annex', 'Validate & summarize', 'West Annex'],
  T31: ['t31-pid', '37', 'Generate OSPF config', 'router ospf 37'],
  T32: ['t32-acl', 'EDGE_LAN', 'Generate NAT configuration', 'ip nat inside source list EDGE_LAN'],
  T33: ['t33-acl', 'deny ip any any', 'Evaluate packet & scan shadows', 'DENY — Matched Rule #1'],
  T34: ['t34-dst', '203.0.113.8', 'Simulate route lookup', /0\.0\.0\.0\/0.{0,60}AD 1/],
  T35: ['t35-grp', '8', 'Check compatibility & generate CLI', 'channel-group 8'],
  T36: ['t36-grp', '42', 'Compute election & generate CLI', '0000.0c9f.f02a'],
  T37: ['t37-sec', 'esp-tunnel', 'Calculate MTU & MSS', 'ip tcp adjust-mss 1374'],
  T38: ['t38-proto', 'ethernet2', '', '64 bytes'],
  T39: ['t39-ch-2', '3', 'Analyze channel plan', 'Detected 1 co-channel'],
  T40: ['t40-ta', '{"id":"010","name":"A # B"}', 'Validate & convert', 'id: "010"'],
  T41: ['t41-ntpk', 'LabKey123', 'Generate monitoring config', /ntp server .+ key 1/],
  T42: ['t42-name', 'BRANCH_IN', 'Generate IPv6 ACL', 'ipv6 traffic-filter BRANCH_IN in'],
  T43: ['t43-running', 'hostname TEST\nusername ops secret TestOnly123', 'Sanitize & diff', 'REDACTED_USER_SECRET'],
  T44: ['t44-host', 'SW-AUDIT', 'Generate hardening CLI', 'hostname SW-AUDIT'],
  T45: ['input', 'invalid', 'Check answer', 'Score: 0 / 1'],
  T46: ['input', 'invalid', 'Check', 'Score: 0 / 1'],
  T47: ['', '', 'Select R-DEFAULT (0.0.0.0/0)', /Score: [01] \/ 1/],
  T48: ['input', 'invalid', 'Check command', 'Score: 0 / 1'],
  T49: ['t49-vlan', '12', '', 'Root Bridge for VLAN 12'],
  T50: ['t50-cfg', 'hostname AUDIT\nline vty 0 4\n transport input telnet\nend', 'Analyze config', 'AUDIT:'],
  T51: ['t51-cidr', '10.88.0.0/25', 'Initialize block', '10.88.0.0/25'],
};

for (let start = 1; start <= 51; start += 6) {
  const group = original.slice(start - 1, start + 5);
  test('original tools ' + group[0].id + ' through ' + group.at(-1)!.id, async ({ page }) => {
    test.setTimeout(180000);
    const problems: string[] = [];
    page.on('pageerror', (err) => problems.push(err.message));
    page.on('response', (res) => {
      if (res.status() >= 400) problems.push(res.status() + ' ' + res.url());
    });
    const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
    const press = (control: Locator) => (touch ? control.tap({ timeout: 5000 }) : control.click({ timeout: 5000 }));
    expect(original).toHaveLength(51);
    for (const { id, slug, name } of group)
      await test.step(id + ' ' + name, async () => {
        await page.goto('/tools/' + slug + '/');
        const panel = page.locator('[data-tool-workspace]');
        await expect(panel).toHaveAttribute('data-ready', 'true');
        await expect(page.locator('h1')).toHaveText(name);
        await expect(page.locator('.tool-worked-out').first()).toBeVisible();
        await expect(page.locator('.tool-faq-item').first()).toBeVisible();
        await expect(page.locator('#companion-tools + ul a').first()).toHaveAttribute('href', /^\/tools\//);
        const [field, value, action, expected] = cases[id];
        const button = (name: string) => panel.getByRole('button', { name, exact: true }).first();
        if (field) {
          const input =
            id === 'T16'
              ? panel.locator('input[type=text], input:not([type])').first()
              : panel.locator(field === 'input' ? 'input:visible' : '#' + field).first();
          if (await input.evaluate((el) => el.tagName === 'SELECT')) await input.selectOption(value);
          else await input.fill(value, { timeout: 5000 });
          await input.blur();
        }
        if (action) await press(button(action));
        await expect.soft(panel, id).toContainText(expected, { timeout: 1800, useInnerText: true });
        if (id === 'T22') await expect(panel.locator('code.tool-input-mono')).toHaveCount(1);
        if (id === 'T43')
          for (const output of await panel.locator('pre').all()) await expect(output).not.toContainText('TestOnly123');
        if (['T45', 'T46', 'T47', 'T48'].includes(id)) {
          await expect.soft(button(action), id).toBeDisabled();
          await press(
            button(
              (
                { T45: 'New question', T46: 'New prompt', T47: 'New routing table', T48: 'Next command' } as Record<
                  string,
                  string
                >
              )[id],
            ),
          );
          await expect.soft(button(action), id).toBeEnabled();
        }
        if (id === 'T49') {
          await panel.locator('#t49-vlan').fill('4095');
          await panel.locator('#t49-vlan').blur();
          await expect.soft(panel).not.toContainText('Root Bridge for VLAN 12');
          await press(button('Reset'));
          await expect.soft(panel).toContainText('Root Bridge for VLAN 10');
        }
        if (id === 'T50') {
          expect(page.url()).not.toContain('AUDIT');
          await expect(button('Copy share link')).toHaveCount(0);
        }
        if (id === 'T51') {
          await press(button('Split'));
          await expect.soft(panel).toContainText('10.88.0.64/26');
          await press(button('Join'));
          await expect.soft(panel).toContainText('1 non-overlapping');
        }
        const badControls = await panel.evaluate((el) => {
          const issues: string[] = [];
          if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('page overflow');
          for (const control of el.querySelectorAll('input,select,textarea,button')) {
            const r = control.getBoundingClientRect();
            if (r.width && (r.left < -1 || r.right > innerWidth + 1) && !control.closest('.tool-table-wrap'))
              issues.push(control.id || control.textContent || control.tagName);
          }
          return issues;
        });
        expect.soft(badControls, id).toEqual([]);
        // A submit button can be far below the fold. Check the previously
        // clipped fields while interacting, then audit from a stable scroll
        // position so the sticky site header cannot bisect another target.
        if (id === 'T15' || id === 'T19') {
          const label = id === 'T15' ? 'Rule 1 destination IP' : 'Interface label';
          const field = panel.getByLabel(label, { exact: true }).first();
          await press(field);
          await expect(field).toBeFocused();
          expect(
            await field.evaluate((el) => {
              const { x, y, width, height } = el.getBoundingClientRect();
              return document.elementFromPoint(x + width / 2, y + height / 2) === el;
            }),
          ).toBe(true);
        }
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await page.addScriptTag({ path: axePath });
        const violations = await page.evaluate(async () => {
          const axe = (
            window as typeof window & { axe: { run: (root: Document, opts: unknown) => Promise<AxeResults> } }
          ).axe;
          const results = await axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
          });
          const landmarks = await axe.run(document, { runOnly: { type: 'rule', values: ['landmark-unique'] } });
          return [...results.violations, ...landmarks.violations].map((v) => [
            v.id,
            v.nodes[0].target,
            v.nodes[0].failureSummary,
          ]);
        });
        expect.soft(violations, id).toEqual([]);
      });
    expect(problems).toEqual([]);
  });
}
