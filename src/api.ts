/** Talks to JobSearch, Arbetsförmedlingen's open API for the ads on Platsbanken. It needs no key. */
import { labelAd, type LabelResult } from './labels';
import { countyOfCity, findCounty, type Place } from './places';

export const API_URL = 'https://jobsearch.api.jobtechdev.se/search';
/** The most ads the API sends at a time. */
export const PAGE_SIZE = 100;
/** The API refuses to start further down the list than this. */
export const MAX_OFFSET = 2000;
const JOB_PAGE = 'https://arbetsformedlingen.se/platsbanken/annonser/';

export interface Search extends Place { query: string }
export interface Job extends LabelResult {
  id: string;
  title: string;
  company: string;
  /** Where the job is. Some ads name several cities. */
  cities: string[];
  /** The last day to apply, such as 2027-01-31. */
  deadline: string;
  url: string;
}
export interface Results { total: number; jobs: Job[] }

/** The parts of an ad this page reads. The API can leave any of them out. */
interface Ad {
  id: string | number;
  headline?: string | null;
  webpage_url?: string | null;
  employer?: { name?: string | null; workplace?: string | null } | null;
  workplace_address?: { municipality?: string | null } | null;
  workplace_addresses?: { municipality?: string | null }[] | null;
  application_deadline?: string | null;
  description?: { text?: string | null } | null;
  must_have?: { languages?: { label: string }[] | null } | null;
  nice_to_have?: { languages?: { label: string }[] | null } | null;
}

export type Problem = 'offline' | 'busy' | 'down';
export class SearchError extends Error {
  constructor(readonly problem: Problem) { super(problem); }
}

export function searchUrl({ query, county, city }: Search, offset = 0): string {
  const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(offset) });
  if (query.trim()) params.set('q', query.trim());
  else params.set('sort', 'pubdate-desc'); // no words to match, so show the newest ads first
  // Given both, the API returns ads that match either one, so a city is sent without its county.
  const cityId = countyOfCity(city)?.cities.find(({ name }) => name === city)?.id;
  const countyId = findCounty(county)?.id;
  if (cityId) params.set('municipality', cityId);
  else if (countyId) params.set('region', countyId);
  return `${API_URL}?${params}`;
}

export function readAd(ad: Ad): Job {
  const id = String(ad.id);
  const languages = (list: { label: string }[] | null | undefined) => (list ?? []).map(({ label }) => label);
  return {
    id,
    title: ad.headline?.trim() || 'Job without a title',
    company: ad.employer?.name?.trim() || ad.employer?.workplace?.trim() || '',
    cities: [...new Set([ad.workplace_address, ...ad.workplace_addresses ?? []].flatMap((place) => place?.municipality ?? []))],
    deadline: ad.application_deadline?.slice(0, 10) ?? '',
    url: ad.webpage_url?.startsWith(JOB_PAGE) ? ad.webpage_url : JOB_PAGE + encodeURIComponent(id),
    ...labelAd({
      text: ad.description?.text ?? '',
      mustHave: languages(ad.must_have?.languages),
      niceToHave: languages(ad.nice_to_have?.languages),
    }),
  };
}

export async function searchJobs(search: Search, offset = 0, signal?: AbortSignal): Promise<Results> {
  const timeout = AbortSignal.timeout(20_000);
  let response: Response;
  try {
    response = await fetch(searchUrl(search, offset), { signal: signal ? AbortSignal.any([signal, timeout]) : timeout });
  } catch (error) {
    if (signal?.aborted) throw error; // a newer search took over
    throw new SearchError(timeout.aborted ? 'down' : 'offline');
  }
  if (response.status === 429) throw new SearchError('busy');
  if (!response.ok) throw new SearchError('down');
  try {
    const body = await response.json() as { total: { value: number }; hits: Ad[] };
    return { total: body.total.value, jobs: body.hits.map(readAd) };
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new SearchError('down');
  }
}
