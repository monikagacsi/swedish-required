/** Made-up ads in the shape the job search sends, and a stand-in for the job search itself. */
import { test as base, expect, type Page, type Request } from '@playwright/test';

export { expect };
export const API = 'https://jobsearch.api.jobtechdev.se/search';
const ENGLISH = 'We are looking for a new colleague to join the team. You will work with our products and with people from all over the world. ';
const SWEDISH = 'Vi söker en ny kollega som vill vara med och utveckla våra produkter. Du kommer att arbeta i ett team med stort eget ansvar. ';

interface Sample { id: string; title: string; company?: string; city?: string; alsoIn?: string[]; deadline?: string; text: string; must?: string[]; nice?: string[]; url?: string }
export const ad = ({ id, title, company = 'Exempel AB', city = 'Göteborg', alsoIn = [], deadline = '2027-01-31', text, must = [], nice = [], url }: Sample) => ({
  id,
  headline: title,
  webpage_url: url ?? `https://arbetsformedlingen.se/platsbanken/annonser/${id}`,
  employer: { name: company },
  workplace_address: { municipality: city },
  workplace_addresses: [city, ...alsoIn].map((municipality) => ({ municipality })),
  application_deadline: `${deadline}T23:59:59`,
  description: { text },
  must_have: { languages: must.map((label) => ({ label })) },
  nice_to_have: { languages: nice.map((label) => ({ label })) },
});
export type Ad = ReturnType<typeof ad>;

export const ADS: Ad[] = [
  ad({ id: '1001', title: 'Lead Developer', company: 'Norra Data', city: 'Solna', text: ENGLISH }),
  ad({ id: '1002', title: 'Test Engineer', company: 'Kvarnen Teknik', city: 'Mölndal', deadline: '2026-12-31', text: ENGLISH + 'You do not need to speak Swedish.' }),
  ad({ id: '1003', title: 'Support Developer', company: 'Bryggan', city: 'Malmö', text: ENGLISH, must: ['Tyska', 'Engelska'] }),
  ad({ id: '2001', title: 'Systemutvecklare', company: 'Ängen Affärssystem', city: 'Borlänge', deadline: '2027-04-26', text: SWEDISH }),
  ad({ id: '2002', title: 'Frontendutvecklare', company: 'Fyren', city: 'Stockholm', text: SWEDISH }),
  ad({ id: '3001', title: 'Embedded Developer', company: 'Strömmen', text: ENGLISH + 'Fluent in English (Swedish is a plus).' }),
  ad({ id: '3002', title: 'Software Developer', company: 'Udden', text: ENGLISH, nice: ['Svenska'] }),
  ad({ id: '4001', title: 'Logistics Developer', company: 'Hamnen', city: 'Eskilstuna', text: ENGLISH + 'Excellent communication skills in Swedish and English, both written and spoken.' }),
  ad({ id: '4002', title: 'Utvecklare inom inbyggda system', company: 'Verket', text: SWEDISH + 'God kommunikativ förmåga på både svenska och engelska.' }),
  ad({ id: '4003', title: 'Backend Developer', company: 'Lotsen', text: ENGLISH, must: ['Svenska'] }),
];

/** Answers in place of the job search, and keeps a list of what the page asked for. */
export class FakeJobSearch {
  ads: Ad[] = ADS;
  total?: number;
  /** An HTTP status to fail with, or "offline" for no connection at all. */
  fails?: number | 'offline';
  /** Holds answers back until this settles. */
  wait?: Promise<unknown>;
  asked: URLSearchParams[] = [];

  async answer(request: Request) {
    const params = new URL(request.url()).searchParams;
    this.asked.push(params);
    const { ads, total, fails, wait } = this;
    await wait;
    if (fails) return fails;
    const offset = Number(params.get('offset'));
    return { total: { value: total ?? ads.length }, hits: ads.slice(offset, offset + Number(params.get('limit'))) };
  }
  get last() { return Object.fromEntries(this.asked.at(-1)!); }
}

export const test = base.extend<{ jobSearch: FakeJobSearch }>({
  jobSearch: [async ({ page, baseURL }, use) => {
    const jobSearch = new FakeJobSearch();
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(String(error)));
    page.on('console', (entry) => { if (entry.type() === 'error' && !entry.text().startsWith('Failed to load resource')) problems.push(entry.text()); });
    await page.clock.setFixedTime('2026-12-28T12:00:00+01:00');
    await page.route((url) => url.origin !== baseURL, async (route) => {
      if (!route.request().url().startsWith(API)) {
        problems.push(`Unexpected request to ${route.request().url()}`);
        return route.abort();
      }
      const answer = await jobSearch.answer(route.request());
      if (answer === 'offline') return route.abort('internetdisconnected');
      const headers = { 'access-control-allow-origin': '*' };
      await route.fulfill(typeof answer === 'number' ? { status: answer, headers } : { json: answer, headers }).catch(() => {}); // the page may have cancelled it
    });
    await use(jobSearch);
    expect(problems, 'errors in the page').toEqual([]);
  }, { auto: true }],
});

export const summary = (page: Page) => page.locator('#summary');
export const jobs = (page: Page) => page.locator('.job');
export const category = (page: Page, name: string) => page.getByRole('group', { name: 'Show one category' }).getByRole('button', { name });
export async function open(page: Page, address = '/?q=developer') {
  await page.goto(address);
  await expect(page.locator('#results')).toHaveAttribute('aria-busy', 'false');
  await page.evaluate(() => document.fonts.ready);
}
