import { ad, ADS, expect, jobs, open, test } from './sample';

test('every job links to its own Platsbanken page, in a new tab', async ({ page }) => {
  await open(page);
  for (const { id, headline } of ADS) {
    const link = page.getByRole('link', { name: `${headline} (opens in a new tab)`, exact: true });
    await expect(link).toHaveAttribute('href', `https://arbetsformedlingen.se/platsbanken/annonser/${id}`);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener');
  }
});

test('the whole box opens the job, not only the title', async ({ page, context }) => {
  await context.route('https://arbetsformedlingen.se/**', (route) => route.fulfill({ contentType: 'text/html', body: '<h1>Job page</h1>' }));
  await open(page);
  const box = jobs(page).filter({ hasText: 'Lead Developer' });
  const { width, height } = (await box.boundingBox())!;
  for (const position of [{ x: 8, y: 8 }, { x: width - 10, y: height - 10 }]) {
    const [opened] = await Promise.all([page.waitForEvent('popup'), box.click({ position })]);
    await expect(opened).toHaveURL('https://arbetsformedlingen.se/platsbanken/annonser/1001');
    await opened.close();
  }
  await expect(jobs(page)).toHaveCount(ADS.length); // the results are still there to come back to
});

test('an ad with a strange address still links to Platsbanken', async ({ page, jobSearch }) => {
  jobSearch.ads = [ad({ id: '77', title: 'Tester', text: '', url: 'javascript:alert(1)' })];
  await open(page);
  await expect(jobs(page).getByRole('link')).toHaveAttribute('href', 'https://arbetsformedlingen.se/platsbanken/annonser/77');
});

test('the footer links to Platsbanken', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('link', { name: 'Platsbanken', exact: true })).toHaveAttribute('href', 'https://arbetsformedlingen.se/platsbanken/');
});
