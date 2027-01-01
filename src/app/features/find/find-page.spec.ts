import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { routes } from '../../app.routes';
import { DrinkPlacesDto } from '../../contracts/search-results.dto';
import { CupsFacade } from '../cups/cups.facade';
import { answerLists, cafe, found, signedIn } from './find.testing';

describe('FindPage', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  let cups: ReturnType<typeof signedIn>;
  const root = () => harness.routeNativeElement as HTMLElement;
  const text = () => root().textContent!.replace(/\s+/g, ' ');
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  };
  const answer = async (value: DrinkPlacesDto) => {
    answerLists(http);
    const request = http.expectOne((candidate) => candidate.url.endsWith('/places'));
    request.flush(value);
    await settle();
    return { url: request.request.url, body: request.request.body };
  };
  const click = async (label: string) => {
    Array.from(root().querySelectorAll('button')).find((button) => button.textContent?.trim() === label)!.click();
    await settle();
  };
  const pick = async (label: string, value: string) => {
    const field = root().querySelector(`select[aria-label="${label}"]`) as HTMLSelectElement;
    field.value = value;
    field.dispatchEvent(new Event('change'));
    await settle();
  };
  const open = async (url = '/') => {
    harness = await RouterTestingHarness.create(url);
  };

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('coffee-codex-drink', 'cortado');
    cups = signedIn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes, withComponentInputBinding()),
        { provide: CupsFacade, useValue: cups },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('should go to the first drink when the remembered one is not on the list anymore', async () => {
    localStorage.setItem('coffee-codex-drink', 'babyccino');
    await open();
    http.expectOne((request) => request.url.endsWith('/drinks/babyccino/places')).flush({}, { status: 404, statusText: 'Not Found' });
    await vi.waitFor(() => http.expectOne((request) => request.url.endsWith('/drinks/dirty-latte/places')));
    expect(localStorage.getItem('coffee-codex-drink')).toBe('dirty-latte');
  });

  it('should ask one question and answer it with the best cafe first', async () => {
    await open();
    await answer(found([cafe('1', { drinkRating: 9.1, drinkRaters: 24, lastHadAt: new Date().toISOString() }), cafe('2', { menuCheckedAt: '2026-12-01T00:00:00Z' })]));
    expect(root().querySelector('h1')?.textContent).toContain('Where’s the best cortado');
    expect(root().querySelectorAll('ol li')[0].textContent).toMatch(/1\s*Cafe 1.*24 ratings · someone had it this minute.*9\.1/s);
    expect(root().querySelectorAll('ol li')[1].textContent).toContain('on the menu, checked December 2026');
    expect(text()).not.toContain('No winner');
    expect(root().querySelector('a[href="/drinks/cham"]')?.textContent).toContain('Kopi One');
  });

  it('should remember the drink and the area, but never the position', async () => {
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: (done: (at: unknown) => void) => done({ coords: { latitude: 3.13, longitude: 101.67 } }) } });
    await open();
    expect((await answer(found([]))).body).toEqual({ area: undefined });
    await settle();
    await pick('Area', 'ss2');
    expect((await answer(found([cafe('1', { hadBy: 1 })]))).body).toEqual({ area: 'ss2' });
    expect(text()).toContain('No winner near SS2 yet');
    expect(root().querySelectorAll('.small-cup.is-full').length).toBe(1);

    await pick('Area', 'me');
    expect((await answer(found([cafe('1', { distanceKm: 0.4 })]))).body).toEqual({ latitude: 3.13, longitude: 101.67 });
    expect(text()).toContain('0.4 km');
    await pick('Drink', 'latte');
    expect((await answer(found([]))).url).toContain('/drinks/latte/places');
    expect({ ...localStorage }).toMatchObject({ 'coffee-codex-area': 'ss2', 'coffee-codex-drink': 'latte' });
    expect(JSON.stringify({ ...localStorage })).not.toContain('3.13');
  });

  it('should go through the listed drinks with the buttons, and leave the others out', async () => {
    await open();
    await answer(found([]));
    await settle();
    const options = () => Array.from(root().querySelectorAll('select[aria-label="Drink"] option')).map((option) => option.textContent?.trim());
    const step = async (label: string) => {
      (root().querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement).click();
      await settle();
      return localStorage.getItem('coffee-codex-drink');
    };
    expect(options()).toEqual(['Cortado', 'Latte']);
    expect(await step('Next drink')).toBe('latte');
    expect(await step('Next drink')).toBe('cortado');
    expect(await step('Previous drink')).toBe('latte');
  });

  it('should ask about a cafe it does not know, and save the answer', async () => {
    await open();
    await answer(found([], { ask: [cafe('7').place, cafe('8').place] }));
    expect(root().querySelector('ol')).toBeNull();
    expect(text()).toContain('Do they serve a cortado?');
    await click('Yes');
    const request = http.expectOne((candidate) => candidate.url.endsWith('/me/serves'));
    expect(request.request.body).toEqual({ placeId: '7', drinkId: 'c', serves: true });
    request.flush(null);
    await settle();
    expect(text()).toContain('Thanks, that helps');
    expect(text()).toContain('Cafe 8');

    cups.isGuest.set(true);
    await click('No');
    http.expectNone((candidate) => candidate.url.endsWith('/me/serves'));
    expect(text()).toContain('each person counts once');
  });

  it('should show a drink that someone typed, without a link', async () => {
    await open();
    http.expectOne((request) => request.url.endsWith('/cups/latest')).flush([
      { drink: 'Mont Blanc', drinkSlug: null, placeId: 'p', place: 'Thinking Coffee', area: 'SS2', recipeId: null, recipe: null, reaction: 'Fine', loggedAt: '2027-01-01T10:22:23Z' },
      { drink: 'Latte', drinkSlug: 'latte', placeId: 'p', place: 'Thinking Coffee', area: 'SS2', recipeId: null, recipe: null, reaction: 'Fine', loggedAt: '2027-01-01T10:00:00Z' },
    ]);
    await settle();
    const rows = Array.from(root().querySelectorAll('app-latest-cups li'));
    expect(rows.map((row) => row.querySelector('.font-semibold')?.textContent)).toEqual(['Mont Blanc', 'Latte']);
    expect(rows.map((row) => row.querySelector('a')?.getAttribute('href'))).toEqual([undefined, '/drinks/latte']);
  });

  it('should rate a cup in two taps, and then offer to compare it', async () => {
    await open();
    await answer(found([cafe('1')]));
    cups.log.mockResolvedValueOnce({ compareWith: { id: 'x', drink: 'Kopi', place: 'Old Shop', area: 'SS2' }, acceptedComparisons: 0, saved: { id: 'new', score: 9.2 }, listCount: 2 });
    await click('Loved it');
    expect(Array.from(root().querySelectorAll('a')).map((link) => link.getAttribute('href'))).toContain('/log?drink=cortado&reaction=Loved');
    await click('Cafe 1');
    expect(cups.log).toHaveBeenLastCalledWith(expect.objectContaining({ reaction: 'Loved', isPrivate: false }));
    expect(text()).toContain('Cafe 1 gets 9.2 on your list');
    expect(text()).toContain('Which was better?');
    expect(root().querySelectorAll('.small-cup.is-full').length).toBe(1);

    cups.compare.mockResolvedValueOnce({ compareWith: null, acceptedComparisons: 1, saved: { id: 'new', score: 8.7 }, listCount: 2 });
    await click('Cortado, Cafe 1');
    expect(cups.compare).toHaveBeenLastCalledWith('new', [{ otherId: 'x', result: 'Better' }]);
    expect(text()).toContain('Cafe 1 gets 8.7 on your list');
    expect(root().querySelectorAll('.small-cup.is-full').length).toBe(1);
  });

  it('should say when the cafes do not load, and try again', async () => {
    await open();
    answerLists(http);
    http.expectOne((request) => request.url.endsWith('/places')).flush(null, { status: 500, statusText: 'Error' });
    await settle();
    expect(root().querySelector('[role=alert]')).not.toBeNull();
    await click('Try again');
    await answer(found([cafe('1')]));
    expect(text()).toContain('Cafe 1');
  });

  it('should send older links with a search or filter to the recipes', async () => {
    await open('/?search=latte');
    expect(TestBed.inject(Router).url).toBe('/recipes?search=latte');
    await harness.navigateByUrl('/ms?tag=matcha');
    expect(TestBed.inject(Router).url).toBe('/ms/recipes?tag=matcha');
  });
});
