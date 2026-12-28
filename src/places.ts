/** The 21 counties and 290 cities (municipalities), with the ids the job search uses for them. */
import data from './places.json' with { type: 'json' };

export interface City { name: string; id: string }
export interface County { name: string; id: string; cities: City[] }

export const counties: County[] = data;

export const findCounty = (name: string) => counties.find((county) => county.name === name);
export const countyOfCity = (city: string) => counties.find(({ cities }) => cities.some(({ name }) => name === city));

const inSwedishOrder = new Intl.Collator('sv').compare;

/** Cities for the menu: those in the chosen county, or all of them. */
export function citiesIn(county: string): City[] {
  const chosen = findCounty(county);
  return chosen ? chosen.cities : counties.flatMap(({ cities }) => cities).sort((a, b) => inSwedishOrder(a.name, b.name));
}

export interface Place { county: string; city: string }

/** Keeps the two menus in step: a city fills in its county, and a new county clears a city outside it. */
export function chooseCounty(place: Place, county: string): Place {
  const stillInside = !county || countyOfCity(place.city)?.name === county;
  return { county, city: stillInside && county ? place.city : '' };
}
export const chooseCity = (place: Place, city: string): Place => ({ county: city ? countyOfCity(city)?.name ?? '' : place.county, city });
