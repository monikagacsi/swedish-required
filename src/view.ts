/** Builds the parts of the page that change. Ad text only ever goes in as text, never as HTML. */
import type { Job, Problem } from './api';
import type { Label } from './labels';
import { countyOfCity, type Place } from './places';
import { sign } from './signs';

export const CATEGORIES: Record<Label, string> = {
  go: 'No Swedish needed',
  quiet: 'Swedish not mentioned',
  plus: 'Swedish is a plus',
  must: 'Swedish required',
};
export const labels = Object.keys(CATEGORIES) as Label[];

type Child = Node | string;
export function el<Tag extends keyof HTMLElementTagNameMap>(tag: Tag, props: Partial<HTMLElementTagNameMap[Tag]> = {}, ...children: Child[]) {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
}

export function deadlineText(deadline: string, today = new Date()): string {
  const [year, month, day] = deadline.split('-').map(Number);
  if (!year || !month || !day) return '';
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(year !== today.getFullYear() && { year: 'numeric' }) });
}

/** "Solna and 2 more cities". Leads with a city that was searched for, not just the first in the ad. */
export function where(cities: string[], { county, city }: Place): string {
  if (!cities.length) return '';
  const lead = cities.find((name) => name === city) ?? cities.find((name) => county && countyOfCity(name)?.name === county) ?? cities[0];
  const others = cities.length - 1;
  return others ? `${lead} and ${others} more ${others === 1 ? 'city' : 'cities'}` : lead;
}

/** "Acme, Solna. Apply by 31 January. Also asks for German." with any missing part left out. */
export function details({ company, cities, deadline, otherLanguages }: Job, place: Place): string {
  const by = deadlineText(deadline);
  return [
    [company, where(cities, place)].filter(Boolean).join(', '),
    by && `Apply by ${by}`,
    otherLanguages.length > 0 && `Also asks for ${new Intl.ListFormat('en-GB').format(otherLanguages)}`,
  ].filter(Boolean).map((part) => `${part}.`).join(' ');
}

function jobBox(job: Job, place: Place): HTMLElement {
  const { quote } = job;
  const why = quote
    ? el('p', { lang: /svensk/i.test(quote.before + quote.mark + quote.after) ? 'sv' : 'en' }, '“' + quote.before, el('strong', {}, quote.mark), quote.after + '”')
    : el('p', {}, job.reason);
  // The link stretches over the whole box in the CSS, but its name stays short: just the job title.
  return el('li', { className: 'job' },
    el('div', { className: 'about' },
      el('h3', {}, el('a', { href: job.url, target: '_blank', rel: 'noopener' }, job.title, el('span', { className: 'unseen' }, ' (opens in a new tab)'))),
      el('p', {}, details(job, place))),
    el('div', { className: 'why' }, why));
}

export function jobList(jobs: Job[], place: Place): HTMLElement[] {
  return labels.flatMap((label) => {
    const group = jobs.filter((job) => job.label === label);
    if (!group.length) return [];
    const list = el('ul', {}, ...group.map((job) => jobBox(job, place)));
    list.setAttribute('role', 'list'); // Safari drops the role when the bullets are hidden
    return [el('section', {}, el('div', { className: 'group' }, sign(label), el('h2', {}, CATEGORIES[label])), list)];
  });
}

export function message(title: string, text: string, button: string, onClick: () => void): HTMLElement {
  return el('div', { className: 'message' }, el('h2', {}, title), el('p', {}, text), el('button', { type: 'button', className: 'solid', onclick: onClick }, button));
}

export const PROBLEMS: Record<Problem, [title: string, text: string]> = {
  offline: ['Can’t reach the job search', 'Check your internet connection, then try again. An ad blocker or a work network can also stop it.'],
  busy: ['Too many searches right now', 'The job search asks everyone to slow down for a moment. Wait a minute, then try again.'],
  down: ['The job search isn’t answering', 'This is a problem at Arbetsförmedlingen, not with your search. Try again in a few minutes.'],
};
