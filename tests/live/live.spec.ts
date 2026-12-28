/** Checks the real job search and the real job pages, so a change on their side is noticed. */
import { expect, test } from '@playwright/test';
import { counties } from '../../src/places';

const API = 'https://jobsearch.api.jobtechdev.se/search';
const JOB_PAGE = 'https://arbetsformedlingen.se/platsbanken/annonser/';

test.describe('the job search', () => {
  test('still sends every field the page reads', async ({ request }) => {
    const response = await request.get(`${API}?q=developer&limit=20`, { headers: { origin: 'https://example.github.io' } });
    expect(response.status()).toBe(200);
    expect(response.headers()['access-control-allow-origin']).toBe('*'); // or browsers would refuse the answer
    const { total, hits } = await response.json();
    expect(total.value).toBeGreaterThan(0);
    for (const ad of hits) {
      expect(ad).toMatchObject({
        id: expect.any(String), headline: expect.any(String), webpage_url: JOB_PAGE + ad.id, employer: { name: expect.anything() },
        description: { text: expect.any(String) }, must_have: { languages: expect.any(Array) }, nice_to_have: { languages: expect.any(Array) },
      });
      expect(ad.workplace_address).toHaveProperty('municipality');
      expect(ad).toHaveProperty('application_deadline');
    }
  });

  test('still knows every county by the same id', async ({ request }) => {
    const { stats } = await (await request.get(`${API}?limit=0&stats=region&stats.limit=30`)).json();
    const live = new Map(stats[0].values.map(({ concept_id, term }: { concept_id: string; term: string }) => [concept_id, term]));
    for (const { id, name } of counties) expect.soft(live.get(id), name).toContain(name);
  });

  test('still filters by city', async ({ request }) => {
    const solna = counties.flatMap(({ cities }) => cities).find(({ name }) => name === 'Solna')!;
    const { hits } = await (await request.get(`${API}?limit=20&municipality=${solna.id}`)).json();
    expect(hits.length).toBeGreaterThan(0);
    // An ad can name several cities, so Solna only has to be one of them.
    for (const ad of hits) expect(ad.workplace_addresses.map(({ municipality }: { municipality: string }) => municipality)).toContain('Solna');
  });
});

test.describe('the page with real jobs', () => {
  test('finds and labels jobs, and their links open the right ad', async ({ page, context }) => {
    await page.goto('/?q=developer');
    await expect(page.locator('.job').first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('#summary')).toHaveText(/\d+ jobs for “developer”/);

    const links = page.locator('.job a');
    const count = await links.count();
    const picks = [0, 0.25, 0.5, 0.75, 1].map((part) => Math.round(part * (count - 1)));
    await Promise.all([...new Set(picks)].map(async (n) => {
      const url = (await links.nth(n).getAttribute('href'))!;
      const title = (await links.nth(n).textContent())!.replace(' (opens in a new tab)', '');
      const job = await context.newPage();
      await job.goto(url);
      // Platsbanken answers 200 even for a job that doesn't exist, so look for the title.
      await expect(job.locator('h1').first(), url).toContainText(title, { timeout: 30_000, ignoreCase: true });
    }));
  });

  test('a job that does not exist is told apart from a real one', async ({ page }) => {
    await page.goto(`${JOB_PAGE}99999999`);
    await expect(page.getByText('Vi kan inte hitta sidan').first()).toBeVisible({ timeout: 30_000 });
  });
});
