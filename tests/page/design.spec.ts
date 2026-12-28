import { existsSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { ad, ADS, category, expect, jobs, open, test } from './sample';

/** Finds anything that sticks out of the page, or has text cut off inside it. */
const broken = (page: Page) => page.evaluate(() => {
  const faults: string[] = [];
  const width = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > width) faults.push(`the page scrolls sideways (${document.documentElement.scrollWidth} > ${width})`);
  for (const element of document.querySelectorAll<HTMLElement>('body *:not(script, option, .unseen)')) {
    if (element.closest('svg') || !element.checkVisibility()) continue;
    const name = `${element.tagName.toLowerCase()}.${element.className || element.id} "${(element.textContent ?? '').trim().slice(0, 30)}"`;
    const { left, right } = element.getBoundingClientRect();
    if (left < -1 || right > width + 1) faults.push(`${name} sticks out`);
    if (!/SELECT|INPUT/.test(element.tagName) && element.clientWidth && element.scrollWidth > element.clientWidth + 4) faults.push(`${name} is cut off`);
  }
  return faults;
});

const LONG = 'Donaudampfschifffahrtselektrizitätenhauptbetriebswerkbauunterbeamtengesellschaft';
const extreme = [
  ad({ id: '1', title: `${LONG}${LONG}`, company: LONG, city: 'Upplands Väsby', text: `Fluent Swedish is required ${LONG}${LONG}` }),
  ad({ id: '2', title: 'Senior utvecklare med ansvar för test, drift, förvaltning och allt annat som ett litet team kan behöva i vardagen '.repeat(2), text: '' }),
  ad({ id: '3', title: 'X', company: '', city: '', deadline: '', text: '' }),
];

for (const width of [320, 390, 600, 768, 1024, 1280, 1920]) {
  test(`fits a screen ${width} pixels wide`, async ({ page, jobSearch }, { project }) => {
    test.skip((width < 768) !== (project.name === 'phone'), 'Checked in the other project');
    await page.setViewportSize({ width, height: 900 });
    await open(page, '/?q=developer&city=Göteborg');
    expect(await broken(page)).toEqual([]);
    jobSearch.ads = extreme;
    await open(page, `/?q=${LONG}&city=Upplands Väsby`);
    await expect(jobs(page)).toHaveCount(3);
    expect(await broken(page)).toEqual([]);
  });
}

test('survives text at twice the size', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 450 }); // what a 1280 by 900 window shows at 200% zoom
  await open(page);
  expect(await broken(page)).toEqual([]);
});

test('puts things in the right order without overlaps', async ({ page }) => {
  await open(page);
  const box = async (selector: string) => (await page.locator(selector).first().boundingBox())!;
  const order = await Promise.all(['.name', '.board', '#categories', '.bar', '#results', '.source'].map(box));
  order.slice(1).forEach((next, n) => expect(next.y, `block ${n + 1} starts below block ${n}`).toBeGreaterThanOrEqual(order[n].y + order[n].height));
  const all = await Promise.all((await jobs(page).all()).map(async (job) => (await job.boundingBox())!));
  all.slice(1).forEach((next, n) => expect(next.y - (all[n].y + all[n].height), 'space between two jobs').toBeGreaterThanOrEqual(12));
});

test('shows the job and the reason side by side on a computer, stacked on a phone', async ({ page }, { project }) => {
  await open(page);
  const about = (await page.locator('.about').first().boundingBox())!;
  const why = (await page.locator('.why').first().boundingBox())!;
  if (project.name === 'phone') expect(why.y).toBeGreaterThanOrEqual(about.y + about.height);
  else expect([why.y, why.x >= about.x + about.width]).toEqual([about.y, true]);
});

test('has controls big enough to tap', async ({ page }) => {
  await open(page);
  await category(page, 'Swedish is a plus').click();
  for (const control of await page.locator('button:visible, select, #query, .bar label, .job').all()) {
    const { width, height } = (await control.boundingBox())!;
    expect(Math.min(width, height), await control.evaluate((element) => element.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44);
  }
});

test('uses the chosen colours, letters and sizes', async ({ page }) => {
  await open(page);
  const style = (selector: string, property: string) => page.locator(selector).first().evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
  expect(await style('.board', 'background-color')).toBe('rgb(0, 80, 143)');
  expect(await style('.why', 'background-color')).toBe('rgb(220, 234, 246)');
  expect(await style('.category.go', 'background-color')).toBe('rgb(10, 122, 70)');
  expect(await style('.category.quiet', 'background-color')).toBe('rgb(255, 255, 255)');
  expect(await style('.category.plus', 'background-color')).toBe('rgb(255, 205, 0)');
  expect(await style('.category.must', 'background-color')).toBe('rgb(200, 30, 38)');
  expect(await page.evaluate(() => [document.fonts.check('400 16px Overpass'), document.fonts.check('800 16px Overpass')])).toEqual([true, true]);
  const sizes = await page.evaluate(() => [...new Set([...document.querySelectorAll('body *')].filter((element) => element.checkVisibility() && element.textContent?.trim()).map((element) => parseFloat(getComputedStyle(element).fontSize)))]);
  expect(sizes.filter((size) => ![48, 30, 24, 18, 16].includes(size))).toEqual([]);
});

test('gives each category its own sign shape', async ({ page }) => {
  await open(page);
  const signs = await page.locator('.category .sign').evaluateAll((all) => all.map((sign) => sign.innerHTML));
  expect(new Set(signs).size).toBe(4);
});

test.describe('looks the same as the saved pictures', () => {
  // Letters are drawn a little differently on each computer, so the pictures are taken and compared on GitHub only.
  test.beforeEach(({}, testInfo) => {
    test.skip(!process.env.CI, 'The saved pictures are from GitHub');
    const saving = ['all', 'changed'].includes(testInfo.config.updateSnapshots);
    test.skip(!saving && !existsSync(testInfo.snapshotPath('results.png', { kind: 'screenshot' })), 'No pictures saved yet: run "Save design pictures" on GitHub');
  });
  const picture = { fullPage: true, maxDiffPixelRatio: 0.01 };

  test('results', async ({ page }) => {
    await open(page, '/?q=developer');
    await expect(page).toHaveScreenshot('results.png', picture);
  });
  test('one category', async ({ page }) => {
    await open(page);
    await category(page, 'No Swedish needed').click();
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot('one-category.png', picture);
  });
  test('no jobs', async ({ page, jobSearch }) => {
    jobSearch.ads = [];
    await open(page);
    await expect(page).toHaveScreenshot('no-jobs.png', picture);
  });
  test('job search down', async ({ page, jobSearch }) => {
    jobSearch.fails = 500;
    await open(page);
    await expect(page).toHaveScreenshot('down.png', picture);
  });
});

test('has sample ads in every category', () => {
  expect(new Set(ADS.map(({ id }) => id[0])).size).toBe(4);
});
