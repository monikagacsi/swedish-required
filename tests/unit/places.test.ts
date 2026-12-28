import { describe, expect, it } from 'vitest';
import { chooseCity, chooseCounty, citiesIn, counties, countyOfCity } from '../../src/places';

describe('the list of places', () => {
  it('has all 21 counties and 290 cities', () => {
    expect(counties).toHaveLength(21);
    expect(citiesIn('')).toHaveLength(290);
  });
  it('has no name or id twice', () => {
    const cities = citiesIn('');
    expect(new Set(cities.map(({ name }) => name)).size).toBe(290);
    expect(new Set([...cities, ...counties].map(({ id }) => id)).size).toBe(311);
  });
  it('sorts å, ä and ö last, as Swedish does', () => {
    expect(citiesIn('').at(-1)?.name).toBe('Övertorneå');
    expect(citiesIn('')[0].name).toBe('Ale');
  });
  it('lists only the cities in the chosen county', () => {
    expect(citiesIn('Gotland').map(({ name }) => name)).toEqual(['Gotland']);
    expect(citiesIn('Skåne')).toHaveLength(33);
  });
});

describe('choosing a county or a city', () => {
  it('fills in the county of a city', () => {
    expect(chooseCity({ county: '', city: '' }, 'Göteborg')).toEqual({ county: 'Västra Götaland', city: 'Göteborg' });
    expect(countyOfCity('Solna')?.name).toBe('Stockholm');
  });
  it('keeps the county when the city is cleared', () => {
    expect(chooseCity({ county: 'Skåne', city: 'Malmö' }, '')).toEqual({ county: 'Skåne', city: '' });
  });
  it('clears a city outside the new county, and keeps one inside it', () => {
    expect(chooseCounty({ county: 'Skåne', city: 'Malmö' }, 'Stockholm')).toEqual({ county: 'Stockholm', city: '' });
    expect(chooseCounty({ county: 'Skåne', city: 'Malmö' }, 'Skåne')).toEqual({ county: 'Skåne', city: 'Malmö' });
  });
  it('clears both for "All counties"', () => {
    expect(chooseCounty({ county: 'Skåne', city: 'Malmö' }, '')).toEqual({ county: '', city: '' });
  });
});
