import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import {expect, test} from '@playwright/test';

const vlsm = '/labs/ip-addressing/ipv4-subnetting-and-vlsm/';

for (const theme of ['light', 'dark'] as const) {
  test(`themed picker preserves mouse/keyboard selection and filter behavior in ${theme}`, async ({page}, info) => {
    await page.emulateMedia({colorScheme: theme});
    await page.goto('/labs/');
    const sort = page.locator('#f-sort');
    await sort.selectOption('title');
    await expect(page).toHaveURL(/sort=title/);
    if (await page.evaluate(() => CSS.supports('appearance', 'base-select'))) {
      await sort.click();
      await page.getByRole('option', {name: 'Shortest first', exact: true}).click();
      await expect(sort).toHaveValue('time');
      await expect(page).toHaveURL(/sort=time/);
      await sort.click();
      await page.keyboard.press('Escape');
      await expect(sort).toHaveValue('time');
    }
    if (info.project.name === 'mobile') await page.locator('[data-filters-toggle]').click();
    const checkbox = page.locator('[name=difficulty][value=beginner]');
    await checkbox.focus();
    await page.keyboard.press('Space');
    await expect(checkbox).toBeChecked();
    await expect(page).toHaveURL(/difficulty=beginner/);
    await page.locator('#f-time').selectOption('30');
    await expect(page).toHaveURL(/time=30/);
    const result = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect(result.violations.map(v=>`${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  });
}

test('status badges render without external images under the production CSP', async ({page}) => {
  const headers = fs.readFileSync(path.resolve(fileURLToPath(new URL('../../dist/_headers', import.meta.url))), 'utf8');
  const csp = /Content-Security-Policy: (.+)/.exec(headers)![1].replace('upgrade-insecure-requests','');
  const failures: string[] = [];
  page.on('console',message=>{if(/Content Security Policy|Refused to/i.test(message.text()))failures.push(message.text());});
  await page.route('**/*',async route=>{
    if(route.request().resourceType()!=='document')return route.continue();
    const response=await route.fetch();await route.fulfill({response,headers:{...response.headers(),'content-security-policy':csp}});
  });
  await page.goto(vlsm);
  await expect(page.locator('.content-badge')).toHaveCount(3);
  await expect(page.locator('img[src*="shields.io"]')).toHaveCount(0);
  await page.locator('img').evaluateAll(async nodes=>{await Promise.all((nodes as HTMLImageElement[]).map(img=>{img.loading='eager';return img.complete?null:new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true});});}));});
  expect(await page.locator('img').evaluateAll(nodes=>(nodes as HTMLImageElement[]).every(img=>img.naturalWidth>0))).toBe(true);
  expect(failures).toEqual([]);
});

test('guide paths wrap on desktop and wide tables remain keyboard scrollable on phones', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.setViewportSize({width:1440,height:1000});
  await page.goto('/docs/coverage-matrix/');
  const guideTable=page.locator('[data-guide-matrix]').first();
  expect(await guideTable.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
  await expect(guideTable.locator('..').locator('.table-hint')).toContainText('More rows below');
  await page.setViewportSize({width:390,height:844});
  await expect(guideTable.locator('..').locator('.table-hint')).toContainText('More columns');
  await expect.poll(()=>guideTable.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeGreaterThan(1);
  await guideTable.scrollIntoViewIfNeeded();
  await guideTable.press('ArrowRight');
  await expect.poll(()=>guideTable.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
  // Native keyboard scrolling can animate independently of CSS. Finish the
  // horizontal gesture before starting a different axis; an immediate second
  // key can be consumed by the browser's ongoing scroll on slower CI workers.
  await guideTable.evaluate(el=>new Promise<void>(resolve=>{
    let previous=el.scrollLeft;
    let stableFrames=0;
    const settled=()=>{
      const current=el.scrollLeft;
      stableFrames=current===previous?stableFrames+1:0;
      previous=current;
      if(stableFrames>=4)resolve();
      else requestAnimationFrame(settled);
    };
    requestAnimationFrame(settled);
  }));
  await expect(guideTable).toBeFocused();
  await guideTable.press('ArrowDown');
  await expect.poll(()=>guideTable.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  // Measure both boxes together: focus can still be smoothly scrolling the
  // document, so readings in separate frames can differ even for a sticky head.
  await expect.poll(()=>guideTable.evaluate(el=>Math.abs(el.querySelector('th')!.getBoundingClientRect().top-el.getBoundingClientRect().top))).toBeLessThan(4);
  const paragraphs=page.locator('article.prose > p');
  expect(await paragraphs.first().evaluate(el=>{const next=el.nextElementSibling;return next?parseFloat(getComputedStyle(next).marginTop):16;})).toBeGreaterThanOrEqual(12);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('TOC groups expand by keyboard and section navigation reveals the active subsection', async ({page}, info) => {
  await page.goto(vlsm);
  const outline=info.project.name==='desktop'?page.locator('.toc-sidebar'):page.locator('.toc-inline');
  if(info.project.name==='mobile')await outline.locator('summary').click();
  const button=outline.locator('[data-toc-expand]').first();
  await expect(button).toHaveAttribute('aria-expanded','false');
  await button.focus();await page.keyboard.press('Space');
  await expect(button).toHaveAttribute('aria-expanded','true');
  const group=button.locator('..').locator('..');
  const link=group.locator('[data-toc-children] a').first();
  await expect(link).toBeVisible();
  await link.click();
  if(info.project.name==='desktop')await expect(link).toHaveAttribute('aria-current','true');
  const href=await link.getAttribute('href');
  await expect(page.locator(`[id="${href!.slice(1)}"]`)).toBeInViewport();
});

test('guide groups include every canonical guide once and jump to their sections', async ({page}) => {
  await page.goto('/docs/');
  const expected=fs.readdirSync(path.resolve(fileURLToPath(new URL('../../../docs/',import.meta.url)))).filter(f=>f.endsWith('.md')).map(f=>`/docs/${f.replace(/\.md$/,'')}/`).sort();
  const actual=await page.locator('.docs h3 a').evaluateAll(links=>links.map(link=>link.getAttribute('href')).sort());
  expect(actual).toEqual(expected);
  await page.locator('.guide-jumps a[href="#concepts"]').click();
  await expect(page.locator('#concepts')).toBeInViewport();
});

test('the full nested outline remains available without JavaScript', async ({browser}) => {
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:1440,height:1000}});
  const page=await context.newPage();await page.goto(vlsm);
  await expect(page.locator('.toc-sidebar [data-toc-expand]').first()).toBeHidden();
  const link=page.locator('.toc-sidebar [data-toc-children] a').first();
  await expect(link).toBeVisible();await link.click();
  await expect(page).toHaveURL(/#.+/);
  await context.close();
});
