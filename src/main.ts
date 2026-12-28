import '@fontsource/overpass/latin-400.css';
import '@fontsource/overpass/latin-800.css';
import '@fontsource/overpass/latin-ext-400.css';
import '@fontsource/overpass/latin-ext-800.css';
import './style.css';
import { MAX_OFFSET, PAGE_SIZE, SearchError, searchJobs, type Job, type Search } from './api';
import type { Label } from './labels';
import { chooseCity, chooseCounty, citiesIn, counties, countyOfCity, findCounty } from './places';
import { sign } from './signs';
import { CATEGORIES, el, jobList, labels, message, PROBLEMS } from './view';

const get = <Type extends HTMLElement>(id: string) => document.getElementById(id) as Type;
const query = get<HTMLInputElement>('query');
const county = get<HTMLSelectElement>('county');
const city = get<HTMLSelectElement>('city');
const heading = get('summary-heading');
const summary = get('summary');
const showAll = get<HTMLButtonElement>('show-all');
const hideQuiet = get<HTMLInputElement>('hide-quiet');
const hideMust = get<HTMLInputElement>('hide-must');
const results = get('results');
const more = get<HTMLButtonElement>('more');

let search: Search = { query: '', county: '', city: '' };
let jobs: Job[] = [];
let total = 0;
/** Where the next page of ads starts. */
let next = 0;
let only: Label | undefined;
let state: 'loading' | 'ready' | 'problem' = 'loading';
let running: AbortController | undefined;

const tiles = labels.map((label) => {
  const count = el('span', { className: 'count' });
  const button = el('button', { type: 'button', className: `category ${label}`, onclick: () => { only = only === label ? undefined : label; draw(); } },
    sign(label), el('span', { className: 'title' }, CATEGORIES[label]), ' ', count);
  get('categories').append(button);
  return { label, button, count };
});

function drawMenus() {
  const fill = (menu: HTMLSelectElement, first: string, names: string[], chosen: string) => {
    menu.replaceChildren(el('option', { value: '' }, first), ...names.map((name) => el('option', { value: name }, name)));
    menu.value = chosen;
  };
  fill(county, 'All counties', counties.map(({ name }) => name), search.county);
  fill(city, 'All cities', citiesIn(search.county).map(({ name }) => name), search.city);
}

const number = (value: number) => value.toLocaleString('en-GB');

function summaryText(shown: number): string {
  const place = search.city || (search.county && `${search.county} county`);
  const about = (search.query ? ` for “${search.query}”` : '') + (place ? ` in ${place}` : '');
  // With more ads still to load, the counts only cover the ones on the page, so say so.
  if (shown === jobs.length && jobs.length < total) return `${search.query ? 'First' : 'Newest'} ${number(shown)} of ${number(total)} jobs${about}`;
  return `${number(shown)} ${shown === 1 ? 'job' : 'jobs'}${about}`;
}

function draw() {
  const shown = jobs.filter(({ label }) => only ? label === only : !(label === 'quiet' && hideQuiet.checked) && !(label === 'must' && hideMust.checked));
  for (const { label, button, count } of tiles) {
    count.textContent = state === 'ready' ? number(jobs.filter((job) => job.label === label).length) : '';
    button.setAttribute('aria-pressed', String(only === label));
  }
  showAll.hidden = !only;
  more.hidden = state !== 'ready' || next >= total || next > MAX_OFFSET;
  results.setAttribute('aria-busy', String(state === 'loading'));
  if (state !== 'ready') return;

  summary.textContent = summaryText(shown.length);
  if (shown.length) results.replaceChildren(...jobList(shown, search));
  else if (jobs.length) results.replaceChildren(message('Nothing to show in this view', 'There are jobs for this search, but the category or the checkboxes hide them.', 'Show every job', showEverything));
  else results.replaceChildren(message('No jobs match that search', 'Try a shorter job title, or remove the place. Most ads are written in Swedish, so the Swedish job title can find more.', 'Clear the search', clearSearch));
}

function showEverything() {
  only = undefined;
  hideQuiet.checked = hideMust.checked = false;
  draw();
  heading.focus();
}

function clearSearch() {
  query.value = '';
  start({ query: '', county: '', city: '' });
  query.focus();
}

function showProblem(error: unknown, retry: () => void) {
  if (!(error instanceof SearchError)) console.error(error);
  const [title, text] = PROBLEMS[error instanceof SearchError ? error.problem : 'down'];
  return message(title, text, 'Try again', retry);
}

async function start(wanted: Search) {
  running?.abort();
  const mine = running = new AbortController();
  search = { ...wanted, query: wanted.query.trim() };
  jobs = [];
  total = next = 0;
  state = 'loading';
  drawMenus();
  saveToAddress();
  summary.textContent = 'Looking for jobs…';
  results.replaceChildren();
  draw();
  try {
    const found = await searchJobs(search, 0, mine.signal);
    ({ jobs, total } = found);
    next = PAGE_SIZE;
    state = 'ready';
    draw();
  } catch (error) {
    if (mine.signal.aborted) return;
    state = 'problem';
    summary.textContent = 'The search didn’t work';
    results.replaceChildren(showProblem(error, () => { start(search); heading.focus(); }));
    draw();
  }
}

async function loadMore() {
  const mine = running!;
  document.querySelector('.more-problem')?.remove();
  more.disabled = true;
  more.textContent = 'Loading…';
  try {
    const found = await searchJobs(search, next, mine.signal);
    // Ads published in the meantime push others onto the next page, so skip the ones already here.
    const known = new Set(jobs.map(({ id }) => id));
    jobs = [...jobs, ...found.jobs.filter(({ id }) => !known.has(id))];
    total = found.total;
    next += PAGE_SIZE;
    draw();
    heading.focus();
  } catch (error) {
    if (mine.signal.aborted) return;
    const problem = showProblem(error, loadMore);
    problem.classList.add('more-problem');
    more.before(problem);
  } finally {
    more.disabled = false;
    more.textContent = 'Load more jobs';
  }
}

/** Keeps the search in the page's address, so it can be bookmarked or shared. */
function saveToAddress() {
  const params = new URLSearchParams();
  if (search.query) params.set('q', search.query);
  if (search.county) params.set('county', search.county);
  if (search.city) params.set('city', search.city);
  history.replaceState(null, '', params.size ? `?${params}` : location.pathname);
}

function readFromAddress(): Search {
  const params = new URLSearchParams(location.search);
  const wantedCity = params.get('city') ?? '';
  const cityCounty = countyOfCity(wantedCity)?.name;
  return {
    query: params.get('q') ?? '',
    county: cityCounty ?? findCounty(params.get('county') ?? '')?.name ?? '',
    city: cityCounty ? wantedCity : '',
  };
}

get('search').addEventListener('submit', (event) => { event.preventDefault(); start({ ...search, query: query.value }); });
county.addEventListener('change', () => start({ query: query.value, ...chooseCounty(search, county.value) }));
city.addEventListener('change', () => start({ query: query.value, ...chooseCity(search, city.value) }));
hideQuiet.addEventListener('change', draw);
hideMust.addEventListener('change', draw);
showAll.addEventListener('click', () => { only = undefined; draw(); heading.focus(); });
more.addEventListener('click', loadMore);

const first = readFromAddress();
query.value = first.query;
start(first);
