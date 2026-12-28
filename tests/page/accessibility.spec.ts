import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { category, expect, jobs, open, summary, test } from './sample';

const check = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target).join(', ')}`)).toEqual([]);
};

test('results have no accessibility faults', async ({ page }) => {
  await open(page);
  await check(page);
  await category(page, 'Swedish required').click();
  await check(page);
});

test('the empty page and the error page have none either', async ({ page, jobSearch }) => {
  jobSearch.ads = [];
  await open(page);
  await check(page);
  jobSearch.fails = 500;
  await open(page);
  await check(page);
});

test('everything works from the keyboard, in the order it is shown', async ({ page }) => {
  await open(page);
  const names: string[] = [];
  for (let n = 0; n < 11; n++) {
    await page.keyboard.press('Tab');
    names.push(await page.evaluate(() => {
      const element = document.activeElement as HTMLElement;
      return (element.getAttribute('aria-label') ?? (element as HTMLInputElement).labels?.[0]?.textContent ?? element.textContent ?? '').trim();
    }));
  }
  expect(names).toEqual([
    'Job title', 'County', 'City', 'Find jobs',
    'No Swedish needed 3', 'Swedish not mentioned 2', 'Swedish is a plus 2', 'Swedish required 3',
    'Hide ads that don’t mention Swedish', 'Hide Swedish required', 'Lead Developer (opens in a new tab)',
  ]);
});

test('shows where the keyboard is', async ({ page }) => {
  await open(page);
  await page.keyboard.press('Tab');
  const box = page.getByLabel('Job title');
  await expect(box).toHaveCSS('outline-color', 'rgb(255, 205, 0)');
  await expect(box).toHaveCSS('outline-style', 'solid');
  await expect(box).toHaveCSS('outline-width', '4px');
});

test('says out loud how many jobs were found', async ({ page }) => {
  await open(page);
  await expect(summary(page)).toHaveAttribute('role', 'status');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
});

test('marks Swedish quotes as Swedish, so screen readers say them right', async ({ page }) => {
  await open(page);
  await expect(jobs(page).filter({ hasText: 'inbyggda system' }).locator('.why p')).toHaveAttribute('lang', 'sv');
  await expect(jobs(page).filter({ hasText: 'Logistics' }).locator('.why p')).toHaveAttribute('lang', 'en');
});
