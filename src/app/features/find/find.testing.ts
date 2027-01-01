import { signal } from '@angular/core';
import { vi } from 'vitest';
import { HttpTestingController } from '@angular/common/http/testing';
import { DrinkPlaceDto, DrinkPlacesDto } from '../../contracts/search-results.dto';

/** A cafe for tests, with nothing known about it unless given. */
export const cafe = (id: string, known: Partial<DrinkPlaceDto> = {}): DrinkPlaceDto => ({
  place: {
    id,
    slug: id,
    name: `Cafe ${id}`,
    aliases: [],
    kind: 'Other',
    area: 'SS2',
    address: null,
    latitude: 3.1,
    longitude: 101.6,
    isPending: false,
    prices: [],
  },
  drinkRating: null,
  drinkRaters: 0,
  distanceKm: null,
  lastHadAt: null,
  hadBy: 0,
  saidYes: 0,
  menuCheckedAt: null,
  ...known,
});

export const cortado = { id: 'c', slug: 'cortado', name: 'Cortado' };
export const found = (
  places: DrinkPlaceDto[],
  more: Partial<DrinkPlacesDto> = {},
): DrinkPlacesDto => ({ drink: cortado, about: null, places, ask: [], recipes: [], ...more });

export const signedIn = () => ({
  isGuest: signal<boolean | undefined>(false),
  log: vi.fn(),
  compare: vi.fn(),
  signIn: vi.fn(),
});

/** Answers what every page with a drink asks for, except the cafes. */
export function answerLists(http: HttpTestingController): void {
  http
    .match((request) => request.url.endsWith('/areas'))
    .forEach((request) => request.flush([{ slug: 'ss2', name: 'SS2' }]));
  http
    .match((request) => request.url.endsWith('/drinks'))
    .forEach((request) =>
      request.flush([
        { ...cortado, category: 'EspressoMilk', aliases: [] },
        { id: 'k', slug: 'kopi-o', name: 'Kopi O', category: 'Kopitiam', aliases: [] },
        { id: 'l', slug: 'latte', name: 'Latte', category: 'EspressoMilk', aliases: [] },
      ]),
    );
  http
    .match((request) => request.url.endsWith('/recipes'))
    .forEach((request) =>
      request.flush({
        items: [{ id: 'r', drink: cortado, drinks: [cortado] }],
        page: 1,
        pageSize: 50,
        totalCount: 1,
        totalPages: 1,
      }),
    );
  http
    .match((request) => request.url.endsWith('/cups/latest'))
    .forEach((request) =>
      request.flush([
        {
          drink: 'Cham',
          drinkSlug: 'cham',
          placeId: 'p',
          place: 'Kopi One',
          area: 'SS2',
          recipeId: null,
          recipe: null,
          reaction: 'Loved',
          loggedAt: new Date().toISOString(),
        },
      ]),
    );
}
