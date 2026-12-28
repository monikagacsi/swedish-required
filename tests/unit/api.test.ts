import { afterEach, describe, expect, it, vi } from 'vitest';
import { readAd, searchJobs, searchUrl } from '../../src/api';

const nowhere = { county: '', city: '' };
const params = (url: string) => Object.fromEntries(new URL(url).searchParams);
const answer = (body: unknown, status = 200) => vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })));
afterEach(() => vi.unstubAllGlobals());

describe('the search address', () => {
  it('asks for 100 ads that match the words', () => {
    expect(params(searchUrl({ query: '  test automation ', ...nowhere }))).toEqual({ limit: '100', offset: '0', q: 'test automation' });
  });
  it('asks for the newest ads when there are no words', () => {
    expect(params(searchUrl({ query: ' ', ...nowhere }))).toEqual({ limit: '100', offset: '0', sort: 'pubdate-desc' });
  });
  it('sends a county as a region', () => {
    expect(params(searchUrl({ query: 'qa', county: 'Stockholm', city: '' }))).toMatchObject({ region: 'CifL_Rzy_Mku' });
  });
  it('sends only the city when both are chosen, because the API would match either one', () => {
    const sent = params(searchUrl({ query: 'qa', county: 'Stockholm', city: 'Solna' }));
    expect(sent.municipality).toBe('zHxw_uJZ_NJ8');
    expect(sent).not.toHaveProperty('region');
  });
  it('ignores a place that does not exist', () => {
    expect(params(searchUrl({ query: 'qa', county: 'Narnia', city: 'Cair Paravel' }))).toEqual({ limit: '100', offset: '0', q: 'qa' });
  });
  it('handles Swedish letters and symbols', () => {
    expect(params(searchUrl({ query: 'lärare & C#', ...nowhere }, 100))).toMatchObject({ q: 'lärare & C#', offset: '100' });
  });
});

describe('reading an ad', () => {
  const url = 'https://arbetsformedlingen.se/platsbanken/annonser/123';
  it('takes what the page shows', () => {
    expect(readAd({
      id: '123', headline: ' Tester ', webpage_url: url, employer: { name: 'Acme' }, workplace_address: { municipality: 'Solna' },
      application_deadline: '2027-01-31T23:59:59', description: { text: 'Fluent Swedish is required.' }, must_have: { languages: [{ label: 'Tyska' }] },
    })).toMatchObject({ id: '123', title: 'Tester', company: 'Acme', cities: ['Solna'], deadline: '2027-01-31', url, label: 'must', otherLanguages: ['German'] });
  });
  it('lists every city once when an ad has several', () => {
    const places = ['Stockholm', 'Solna', 'Solna', null].map((municipality) => ({ municipality }));
    expect(readAd({ id: '1', workplace_address: places[0], workplace_addresses: places }).cities).toEqual(['Stockholm', 'Solna']);
  });
  it('copes with an ad that has almost nothing in it', () => {
    expect(readAd({ id: 123, headline: null, employer: null, workplace_address: null, description: { text: null }, must_have: null }))
      .toMatchObject({ title: 'Job without a title', company: '', cities: [], deadline: '', url });
  });
  it.each(['javascript:alert(1)', 'https://example.com/123', 'https://arbetsformedlingen.se.example.com/', null])('never links to %s', (webpage_url) => {
    expect(readAd({ id: '123', webpage_url }).url).toBe(url);
  });
});

describe('searching', () => {
  it('returns the total and the labelled jobs', async () => {
    answer({ total: { value: 7 }, hits: [{ id: '1', headline: 'Tester', nice_to_have: { languages: [{ label: 'Svenska' }] } }] });
    expect(await searchJobs({ query: 'qa', ...nowhere })).toMatchObject({ total: 7, jobs: [{ id: '1', label: 'plus' }] });
  });
  it.each([[429, 'busy'], [500, 'down'], [400, 'down']])('calls status %i "%s"', async (status, problem) => {
    answer({}, status);
    await expect(searchJobs({ query: 'qa', ...nowhere })).rejects.toMatchObject({ problem });
  });
  it('calls an answer it can\'t read "down"', async () => {
    answer({ something: 'else' });
    await expect(searchJobs({ query: 'qa', ...nowhere })).rejects.toMatchObject({ problem: 'down' });
  });
  it('calls a failed connection "offline"', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    await expect(searchJobs({ query: 'qa', ...nowhere })).rejects.toMatchObject({ problem: 'offline' });
  });
  it('passes on that a newer search cancelled this one', async () => {
    const cancel = new AbortController();
    vi.stubGlobal('fetch', vi.fn(async (_url: string, { signal }: RequestInit) => { cancel.abort(); signal!.throwIfAborted(); }));
    await expect(searchJobs({ query: 'qa', ...nowhere }, 0, cancel.signal)).rejects.toMatchObject({ name: 'AbortError' });
  });
});
