import places from '../../data/geo/ro-places.json';

export interface Place { city: string; county: string; lat: number; lng: number; fictional?: boolean }

const PLACES = places as Place[];
const norm = (s: string) => s.trim().toLocaleLowerCase('ro-RO');

export function allPlaces(): Place[] {
  return PLACES;
}

export function findPlace(city: string): Place | null {
  return PLACES.find((p) => norm(p.city) === norm(city)) ?? null;
}

/** Fails loudly on unknown cities (never insert 0,0 — PLAN.md §6.3). */
export function placeFor(city: string): Place {
  const p = findPlace(city);
  if (!p) throw new Error(`Unknown city in data/geo/ro-places.json: "${city}"`);
  return p;
}
