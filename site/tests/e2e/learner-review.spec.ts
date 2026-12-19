import { expect, test, type Page } from '@playwright/test';

test('the featured ticket starts with a symptom and keeps help optional', async ({ page, request }) => {
  await page.goto('/');
  const featured = page.locator('.field-case');
  await expect(featured).toContainText('Ticket 108');
  const starter = await featured.locator('a[download]').getAttribute('href');
  expect(starter).toMatch(/ticket-108-.*\/assets\/starter\.pkt$/);
  expect((await request.get(starter!)).ok()).toBe(true);
  await expect(page.locator('a[href*="/projects/school-computer-lab-network/"]').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);

  await featured.getByRole('link', { name: 'Investigate the outage' }).click();
  const help = page.locator('details.ticket-help');
  await expect(help).toHaveCount(2);
  await expect(help.locator('pre').first()).toBeHidden();
  await help.first().locator('summary').click();
  await expect(help.first()).toContainText('10.80.10.1');
  await expect(help.last()).not.toHaveAttribute('open', '');
  await help.last().locator('summary').click();
  await expect(help.last().locator('pre').first()).toBeVisible();
  await expect(help.last()).toContainText('ip nat outside');
});

test('the diagnostic checklist and assessment preview fit their subjects', async ({ page }) => {
  await page.goto('/troubleshoot/gre-tunnel-up-down/');
  const steps = page.locator('[data-ts-check]');
  await expect(steps).toHaveCount(3);
  await steps.first().check();
  await expect(page.locator('[data-ts-progress-label]')).toContainText('1 / 3');
  await page.locator('[data-ts-reset]').click();
  await expect(steps.first()).not.toBeChecked();
  await page.goto('/practice/sets/ccna-v1-1-domain-6/');
  const preview = page.locator('[aria-labelledby="sample-concept-title"]');
  await expect(preview).toContainText('operStatus');
  await expect(preview.getByRole('link')).toHaveAttribute('href', '/tools/json-yaml-rest-inspector/');
  await expect(preview).not.toContainText('/27');
  await page.goto('/privacy/');
  for (const key of ['ptl-cert-tracker:v1', 'ptl-labs:progress:v1']) {
    await expect(page.locator('main')).toContainText(key);
  }
});

test('school guide and application evidence stay readable on phones', async ({ page }, testInfo) => {
  const project = '/projects/school-computer-lab-network/';
  const sizes = testInfo.project.name === 'mobile' ? [320, 390, 430] : [768, 1280];
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 820 });
    for (const route of [project, project + 'verification/']) {
      await page.goto(route);
      await page.evaluate(() => document.fonts.ready);
      const main = page.locator('main');
      await expect(main).toContainText('exam.school.local');
      await expect(main).toContainText('10.10.30.10');
      await expect(main).not.toContainText('no recorded application result yet');
      if (route === project) {
        await expect(main).toContainText('PTL-0006');
        await expect(main).toContainText('nslookup exam.school.local');
        await main.locator('.dl-solution summary').click();
        await expect(main.locator('[data-download="completed"]')).toBeVisible();
        await main.locator('.dl-checksums summary').click();
      } else {
        await expect(main).toContainText('10.10.20.11');
        await expect(main).toContainText('Cisco Packet Tracer');
      }
      const tables = main.locator('article table[data-project-rows]');
      expect(await tables.count()).toBeGreaterThan(0);
      const field = tables.first().locator('.project-field').first();
      if (width < 640) {
        await expect(field).toBeVisible();
        expect(await tables.evaluateAll((items) => items.every((table) =>
          table.parentElement!.scrollWidth <= table.parentElement!.clientWidth + 1 &&
          table.parentElement!.scrollHeight <= table.parentElement!.clientHeight + 1 &&
          [...table.querySelectorAll('td')].every((cell) => cell.scrollWidth <= cell.clientWidth + 1),
        ))).toBe(true);
      } else {
        await expect(field).toBeHidden();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    }
  }
});

async function expectPhoneFit(page: Page, width: number) {
  const sizes = await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const root = document.documentElement;
    return [root.clientWidth, root.scrollWidth];
  });
  expect(sizes, page.url()).toEqual([width, width]);
}

test.describe('small touch screens', () => {
  test.use({ isMobile: true, hasTouch: true, viewport: { width: 320, height: 640 } });
  test.beforeEach(({}, info) => test.skip(info.project.name !== 'mobile', 'one real mobile layout pass'));

  test('short landscape menu lets a learner reach and open the last link', async ({ page }) => {
    for (const [width, height] of [[568, 320], [667, 375], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await page.locator('.menu-toggle').tap();
      const nav = page.locator('#site-nav');
      await nav.evaluate((el) => { el.scrollTop = el.scrollHeight; });
      const last = nav.locator('.sheet-actions a').last();
      await expect(last).toBeInViewport({ ratio: 1 });
      const href = await last.getAttribute('href');
      expect(href).toMatch(/labs\//);
      await last.tap();
      await expect(page).toHaveURL(new URL(href!, page.url()).href);
    }
  });

  test('long examples reflow and generated CLI lines scroll inside their panels', async ({ page }) => {
    test.setTimeout(120_000);
    for (const route of [
      '/commands/show-interfaces-trunk/', '/topics/ipv6/', '/practice/sets/ccna-v1-1-domain-6/',
      '/troubleshoot/vlans-cannot-ping/', '/troubleshoot/nat-pat-not-translating/',
      '/tools/ios-config-fault-linter/', '/tools/ios-config-sanitizer-diff/', '/tools/switch-hardening-ssh-generator/',
      '/tools/ipv6-address-converter/', '/tools/binary-to-dotted-decimal/',
    ]) {
      await page.goto(route);
      if (route.startsWith('/tools/')) await expect(page.locator('[data-tool-workspace][data-ready="true"]')).toBeVisible();
      await page.locator('main details').evaluateAll((nodes) => nodes.forEach((el) => { (el as HTMLDetailsElement).open = true; }));
      for (const width of [320, 390, 430]) {
        await page.setViewportSize({ width, height: 720 });
        await expectPhoneFit(page, width);
      }
      if (/linter|sanitizer|hardening/.test(route)) {
        await expect(page.locator('pre.tool-code').first()).toHaveCSS('overflow-x', 'auto');
      }
    }
  });

  test('long generated IPv6 prompts and feedback fit without horizontal scrolling', async ({ page }) => {
    // Pick a full address, then an expansion question, without a random test outcome.
    await page.addInitScript(() => { Math.random = () => 0; });
    await page.goto('/tools/ipv6-addressing-practice/');
    const tool = page.locator('[data-tool-workspace]');
    const prompt = tool.locator('.tool-practice-prompt');
    await expect(prompt).toContainText('Compress 2001:0db8:');
    await expectPhoneFit(page, 320);
    await page.evaluate(() => { Math.random = () => 0.3; });
    await tool.getByRole('button', { name: 'New prompt' }).tap();
    await expect(prompt).toContainText('Expand ');
    await tool.getByRole('button', { name: 'Hint' }).tap();
    await expectPhoneFit(page, 320);
    await tool.getByRole('button', { name: 'Check', exact: true }).tap();
    await expect(tool).toContainText('Expanded 128-bit form');
    await expectPhoneFit(page, 320);
  });

  test('populated search results and long status text wrap on phones', async ({ page }) => {
    for (const query of ['IPv6', 'network automation', '2001:0db8:0000:0000:0000:0000:0000:0001']) {
      await page.goto('/search/?q=' + encodeURIComponent(query));
      const search = page.locator('.search-page');
      await expect(search.locator('[data-search-status]')).toContainText(query, { timeout: 15_000 });
      if (!query.includes(':')) await expect(search.locator('.search-result-excerpt').first()).toBeVisible();
      await expectPhoneFit(page, 320);
    }
  });

  test('annotated output preserves the EIGRP address and changes the explanation on tap', async ({ page }) => {
    await page.goto('/commands/show-ip-eigrp-neighbors/');
    const terminal = page.locator('.cmd-terminal');
    await expect(terminal).toContainText('10.1.12.2');
    const label = page.locator('[data-active-field-label]');
    for (const [id, title] of [['eig-q', 'Queue Count'], ['eig-hold', 'Hold Timer']]) {
      const token = terminal.locator('[data-field-id="' + id + '"]');
      await token.tap();
      await expect(label).toContainText(title);
      await expect(token).toHaveAttribute('aria-pressed', 'true');
    }
    await expectPhoneFit(page, 320);
  });

  test('IPv6 and REST questions stay inside the study card', async ({ page }) => {
    for (const [slug, position] of [['ccna-v1-1-domain-1', 7], ['ensa-practice-2', 13], ['topic-ipv6-addressing', 1]] as const) {
      await page.goto('/practice/sets/' + slug + '/');
      await page.locator('input[name="launch-mode"][value="study"]').check();
      await page.locator('[data-opt-shuffle-q]').uncheck();
      await page.locator('[data-launch-start]').tap();
      await expect(page.locator('.prac-q-title')).toBeVisible();
      if (position > 1) {
        await page.locator('[data-mobile-nav-open]').tap();
        await page.locator('[data-nav-dialog-grid] .prac-nav-num').nth(position - 1).tap();
      }
      await expect(page.locator('.prac-q-title')).toContainText(slug === 'ensa-practice-2' ? 'role=ACCESS' : '2001:0db8');
      await expectPhoneFit(page, 320);
    }
  });
});
