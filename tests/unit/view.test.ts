import { describe, expect, it } from 'vitest';
import { deadlineText, details } from '../../src/view';

const today = new Date(2026, 11, 28);
const job = { id: '1', title: 'Tester', url: '', label: 'go', reason: '', company: 'Acme', cities: ['Solna'], deadline: '', otherLanguages: [] as string[] } as const;
const anywhere = { county: '', city: '' };

describe('the last day to apply', () => {
  it('names the year only when it is another one', () => {
    expect(deadlineText('2026-12-31', today)).toBe('31 December');
    expect(deadlineText('2027-01-31', today)).toBe('31 January 2027');
  });
  it('is left out when the ad has none', () => expect(deadlineText('', today)).toBe(''));
});

describe('the line under a job title', () => {
  it('leaves out what is missing', () => {
    expect(details({ ...job, cities: [...job.cities], otherLanguages: [] }, anywhere)).toBe('Acme, Solna.');
    expect(details({ ...job, company: '', cities: [], otherLanguages: [] }, anywhere)).toBe('');
  });
  it('lists other languages', () => {
    expect(details({ ...job, cities: ['Solna', 'Lund'], otherLanguages: ['German', 'Finnish'] }, anywhere)).toBe('Acme, Solna and 1 more city. Also asks for German and Finnish.');
  });
});
