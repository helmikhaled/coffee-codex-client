import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { RecipeSummaryDto } from '../../contracts/recipe-summary.dto';
import { CupsFacade } from '../cups/cups.facade';
import { DrinkPage } from './drink-page';
import { answerLists, cafe, found, signedIn } from './find.testing';

describe('DrinkPage', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const root = () => harness.routeNativeElement as HTMLElement;
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  };
  const places = () => http.expectOne((request) => request.url.endsWith('/drinks/cortado/places'));
  const button = (label: string) => Array.from(root().querySelectorAll('button')).find((item) => item.textContent?.includes(label))!;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(
          [
            { path: 'drinks/:slug', component: DrinkPage },
            { path: 'drinks/:slug/near/:area', component: DrinkPage },
            { path: 'ms/drinks/:slug', component: DrinkPage },
          ], withComponentInputBinding()),
        { provide: CupsFacade, useValue: signedIn() },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/drinks/cortado');
    answerLists(http);
  });

  it('should show the cafes and pour the step that is tapped', async () => {
    places().flush(found([cafe('1', { drinkRating: 8.6, drinkRaters: 3 })], { recipes: [{ id: 'r', thumbnailUrl: '' } as RecipeSummaryDto] }));
    await settle();
    http.expectOne((request) => request.url.endsWith('/recipes/r')).flush({
      id: 'r', title: 'Cortado',
      brewSpecs: { coffeeDoseInGrams: 17, coffeeYieldInGrams: 34, cupSizeInMl: 120, timeInMinutes: 4 },
      ingredients: [{ name: 'Milk', quantityValue: 35, unit: 'ml' }],
      steps: [{ order: 1, instruction: 'Pull.' }, { order: 2, instruction: 'Pour.' }],
    });
    await settle();
    expect(root().querySelector('h1')?.textContent).toContain('Cortado');
    expect(root().textContent).toContain('Make it in 4 min');
    expect(root().textContent).toContain('8.6');
    expect(Array.from(root().querySelectorAll('svg text tspan')).map((line) => line.textContent)).toEqual(['34 g', '+ 35 ml']);

    button('Pull.').click();
    await settle();
    expect(button('Pull.').getAttribute('aria-current')).toBe('step');
    // The milk is not in yet, so there is no amount to show.
    expect(root().querySelector('svg text')).toBeNull();
  });

  it('should offer to add a recipe when there is none', async () => {
    places().flush(found([]));
    await settle();
    expect(root().querySelector('a[href="/brew/new"]')).not.toBeNull();
    expect(root().querySelector('svg text')).toBeNull();
  });

  it('should answer questions about a drink that has a guide, in English only', async () => {
    places().flush(found([]));
    await settle();
    expect(root().querySelector('app-drink-guide')).toBeNull();

    await harness.navigateByUrl('/drinks/flat-white');
    await settle();
    const answer = found([]);
    const flatWhite = async () => {
      http
        .expectOne((request) => request.url.endsWith('/drinks/flat-white/places'))
        .flush({ ...answer, drink: { ...answer.drink, slug: 'flat-white', name: 'Flat White' } });
      await settle();
    };
    await flatWhite();
    expect(root().querySelector('app-drink-guide h2')?.textContent).toContain('About the flat white');
    expect(root().querySelector('app-drink-guide')?.textContent).toContain('Flat white or latte?');

    await harness.navigateByUrl('/ms/drinks/flat-white');
    await settle();
    answerLists(http);
    await flatWhite();
    expect(root().querySelector('app-drink-guide')).toBeNull();
  });

  it('should say when it does not know the drink', async () => {
    places().flush(null, { status: 404, statusText: 'Not Found' });
    await settle();
    expect(root().querySelector('h1')?.textContent).toContain('We do not know that drink.');
  });

  it('should show the area of a shared link, and then the own area with one tap', async () => {
    places().flush(found([]));
    localStorage.setItem('coffee-codex-area', '');
    await harness.navigateByUrl('/drinks/cortado/near/ss2');
    await settle();
    const shared = http.match((request) => request.url.endsWith('/drinks/cortado/places')).at(-1)!;
    expect(shared.request.body).toEqual({ area: 'ss2' });
    shared.flush(found([cafe('1', { drinkRating: 8.6, drinkRaters: 3 })]));
    await settle();
    // Looking at someone else's area does not change one's own.
    expect(localStorage.getItem('coffee-codex-area')).toBe('');

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    button('Copy link').click();
    await settle();
    expect(writeText).toHaveBeenCalledWith(`${location.origin}/drinks/cortado/near/ss2?ref=share&c=drink`);

    const getCurrentPosition = vi.fn((done: PositionCallback) =>
      done({ coords: { latitude: 3.1, longitude: 101.6 } } as GeolocationPosition),
    );
    Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition }, configurable: true });
    button('Show the best near me').click();
    await settle();
    expect(TestBed.inject(Router).url).toBe('/drinks/cortado');
    http
      .match((request) => request.url.endsWith('/drinks/cortado/places'))
      .at(-1)!
      .flush(found([cafe('1', { distanceKm: 0.4 })]));
    await settle();
    // The position stays on the device: the link has the area of the closest cafe.
    button('Copy link').click();
    await settle();
    expect(writeText).toHaveBeenLastCalledWith(`${location.origin}/drinks/cortado/near/ss2?ref=share&c=drink`);
  });

  it('should leave an area that it does not know', async () => {
    places().flush(found([]));
    await harness.navigateByUrl('/drinks/cortado/near/atlantis');
    await settle();
    expect(TestBed.inject(Router).url).toBe('/drinks/cortado');
  });
});
