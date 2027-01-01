import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { CupDto } from '../../contracts/cups.dto';
import { PlaceSummaryDto } from '../../contracts/search-results.dto';
import { AuthFacade } from '../../core/auth/auth.facade';
import { UserFacade } from '../../core/user/user.facade';
import { PhotosService, UnreadablePhotoError } from '../photos/photos.service';
import { AddPlacePage } from './add-place-page';
import { LogPage } from './log-page';
import { MyListPage } from './my-list-page';

const place: PlaceSummaryDto = {
  id: 'p1',
  slug: 'one',
  name: 'Kopi One',
  aliases: [],
  kind: 'Kopitiam',
  area: 'Bangsar',
  address: null,
  latitude: null,
  longitude: null,
  isPending: false,
  prices: [],
};
const cup = (id: string, rank: number, over: Partial<CupDto> = {}): CupDto => ({
  id,
  placeId: 'p2',
  place: 'Kopi Two',
  area: 'SS2',
  drink: 'Kopi O',
  drinkCategory: 'Kopitiam',
  addOns: [],
  quickNotes: [],
  reaction: 'Loved',
  score: 9,
  rank,
  note: null,
  isPrivate: false,
  createdAt: '2026-12-26T00:00:00Z',
  price: null,
  recipeId: null,
  photoId: null,
  ...over,
});

// Whole journeys take a while on a busy computer.
vi.setConfig({ testTimeout: 20_000 });

describe('Cup pages', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;

  const isAuthenticated = signal(true);
  const isModerator = signal(false);
  const login = vi.fn();
  beforeEach(() => {
    localStorage.removeItem('coffee-codex-guest-cups');
    isAuthenticated.set(true);
    isModerator.set(false);
    login.mockReset();
  });

  async function open(url: string, component: Type<unknown>): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: '**', component }], withComponentInputBinding()),
        { provide: AuthFacade, useValue: { isLoading: signal(false), isAuthenticated, login } },
        {
          provide: UserFacade,
          useValue: { profile: signal({ id: 'me' }), status: signal('loaded'), isModerator },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    await settle();
  }

  const root = () => harness.routeNativeElement as HTMLElement;
  const text = () => root().textContent ?? '';
  const button = (label: string) => {
    const found = Array.from(root().querySelectorAll('button')).find((item) =>
      item.textContent?.includes(label),
    );
    if (!found) {
      throw new Error(`No button "${label}"`);
    }
    return found;
  };
  async function settle(): Promise<void> {
    harness.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  }
  async function click(label: string): Promise<void> {
    button(label).click();
    await settle();
  }
  async function answer(method: string, path: string, body: unknown, status = 200) {
    const request = http.expectOne((item) => item.method === method && item.url.endsWith(path));
    request.flush(body as object, { status, statusText: String(status) });
    await settle();
    return request.request.body;
  }

  async function enterPrice(value: string): Promise<void> {
    (root().querySelector('#cup-price') as HTMLInputElement).value = value;
    root()
      .querySelector('app-price-form form')
      ?.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();
  }

  async function fillLogForm(): Promise<void> {
    await open('/log?place=p1', LogPage);
    await answer('GET', '/me/places/p1', place);
    await answer('GET', '/drinks', [
      { id: 'd1', slug: 'cham', name: 'Cham', category: 'Kopitiam', aliases: ['yuen yeung'] },
    ]);
    const drink = root().querySelector('#log-drink') as HTMLInputElement;
    drink.value = 'Yuen';
    drink.dispatchEvent(new Event('input'));
    await settle();
    expect(button('Save').disabled).toBe(true);
    await click('Cham');
    await click('Loved it');
  }

  it('should offer quick notes once it is rated, up to 4, without opposites', async () => {
    await fillLogForm();
    const noteButtons = () =>
      Array.from(
        root().querySelectorAll<HTMLButtonElement>('[aria-describedby=quick-notes-help] button'),
      );
    const pressed = () =>
      noteButtons()
        .filter((item) => item.getAttribute('aria-pressed') === 'true')
        .map((item) => item.textContent?.trim());
    expect(noteButtons()[0].textContent).toContain('well balanced');

    await click('too strong');
    await click('too weak');
    expect(pressed()).toEqual(['too weak']);
    for (const label of ['too sweet', 'smooth', 'too hot']) {
      await click(label);
    }
    expect(button('too bitter').disabled).toBe(true);
    expect(button('too strong').disabled).toBe(false);

    await click('Not for me');
    expect(noteButtons()[0].textContent).toContain('too sweet');
    await click('Save');
    const sent = await answer('POST', '/me/cups', {
      compareWith: null,
      acceptedComparisons: 0,
      saved: cup('c1', 1),
      listCount: 1,
    });
    expect(sent.quickNotes).toEqual(['TooWeak', 'TooSweet', 'Smooth', 'TooHot']);
  });

  it('should save the cup first, and then offer to compare it', async () => {
    await fillLogForm();
    await click('Save');
    const first = await answer('POST', '/me/cups', {
      compareWith: cup('c1', 1),
      acceptedComparisons: 0,
      saved: cup('c4', 1, { score: 9.6, drink: 'Cham', place: 'Kopi One' }),
      listCount: 4,
    });
    expect(first).toMatchObject({
      placeId: 'p1',
      drinkId: 'd1',
      customDrink: null,
      reaction: 'Loved',
      saveFirst: true,
    });
    expect(root().querySelector('h1')?.textContent).toBe('Saved');
    expect(text()).toContain('9.6');
    expect(text()).toContain('Which was better?');

    await click('Kopi Two');
    await answer('PUT', '/me/cups/c4/comparisons', {}, 500);
    expect(text()).toContain('Your answer was not saved, but your cup is.');

    await click('Kopi Two');
    const second = await answer('PUT', '/me/cups/c4/comparisons', {
      compareWith: cup('c2', 2),
      acceptedComparisons: 1,
      saved: cup('c4', 3, { score: 7, drink: 'Cham', place: 'Kopi One' }),
      listCount: 4,
    });
    expect(second.comparisons).toEqual([{ otherId: 'c1', result: 'Worse' }]);

    await click('Too close to call');
    const third = await answer('PUT', '/me/cups/c4/comparisons', {
      compareWith: null,
      acceptedComparisons: 2,
      saved: cup('c4', 2, { score: 8 }),
      listCount: 4,
    });
    expect(third.comparisons).toEqual([
      { otherId: 'c1', result: 'Worse' },
      { otherId: 'c2', result: 'Tie' },
    ]);
    expect(text()).not.toContain('Which was better?');
    expect(text()).toContain('8.0');
    expect(text()).toContain('Number 2 of 4 on your list');

    await enterPrice('1300');
    http.expectNone((item) => item.method === 'PUT');
    expect(text()).toContain('Enter a price from RM 0.50 to RM 200');
    await enterPrice('12,50');
    expect(await answer('PUT', '/me/cups/c4/price', null)).toEqual({ price: 12.5 });
    expect(text()).toContain('You paid RM\u00a012.50.');
  });

  it('should rank cups on the phone without signing in, then move them into the account', async () => {
    isAuthenticated.set(false);
    await open('/log?place=p1', LogPage);
    await answer('GET', '/places/p1', place);
    await answer('GET', '/drinks', [
      { id: 'd1', slug: 'cham', name: 'Cham', category: 'Kopitiam', aliases: [] },
      { id: 'd2', slug: 'latte', name: 'Latte', category: 'EspressoMilk', aliases: [] },
    ]);
    await click('Cham');
    await click('Loved it');
    await click('Save');
    expect(text()).toContain('8.4');
    await enterPrice('3.5');
    expect(text()).toContain('You paid RM\u00a03.50.');
    await click('Make it count');
    expect(login).toHaveBeenCalledWith('/my-list');

    await click('Log another cup');
    await click('Latte');
    await click('Loved it');
    await click('Save');
    // Saved already, whether or not the question is answered.
    expect(localStorage.getItem('coffee-codex-guest-cups')).toContain('Latte');
    await click('Cham');
    expect(text()).toContain('Number 2 of 2 on your list');
    expect(text()).not.toContain('Which was better?');

    // Signing in sends both, best first, and only then forgets them here.
    isAuthenticated.set(true);
    await settle();
    expect(localStorage.getItem('coffee-codex-guest-cups')).toContain('Cham');
    const sent = await answer('POST', '/me/cups/import', { imported: 2, remaining: [] });
    expect(sent.cups.map((item: { drinkId: string }) => item.drinkId)).toEqual(['d1', 'd2']);
    expect(sent.cups.map((item: { price: number | null }) => item.price)).toEqual([3.5, null]);
    expect(localStorage.getItem('coffee-codex-guest-cups')).toBe('[]');
  });

  it('should keep the cups on the phone when they cannot be moved', async () => {
    isAuthenticated.set(false);
    await open('/log?place=p1', LogPage);
    await answer('GET', '/places/p1', place);
    await answer('GET', '/drinks', [
      { id: 'd1', slug: 'cham', name: 'Cham', category: 'Kopitiam', aliases: [] },
    ]);
    await click('Cham');
    await click('It was fine');
    await click('Save');
    TestBed.resetTestingModule();

    isAuthenticated.set(true);
    await open('/my-list', MyListPage);
    await answer('POST', '/me/cups/import', {}, 500);
    await answer('GET', '/me/cups', []);
    expect(text()).toContain('could not be added to your account yet');
    await click('Try again');
    await answer('POST', '/me/cups/import', { imported: 1, remaining: [] });
    await answer('GET', '/me/cups', [cup('c1', 1)]);
    expect(text()).toContain('1 cup from this device is now in your account.');
  });

  it('should show when each cup was logged, and sort by it', async () => {
    await open('/my-list?page=2', MyListPage);
    await answer('GET', '/me/cups', [
      cup('c1', 1, { drink: 'Older', createdAt: '2026-12-26T00:00:00Z' }),
      cup('c2', 2, { drink: 'Newer', createdAt: '2027-01-01T10:22:23Z' }),
    ]);
    const drinks = () =>
      Array.from(root().querySelectorAll('li .text-2xl')).map((item) => item.textContent);
    expect(drinks()).toEqual(['Older', 'Newer']);
    expect(root().querySelectorAll('li time')[1].getAttribute('datetime')).toContain('2027-01-01');
    expect(root().querySelectorAll('li time')[1].textContent).toContain('2027');

    await click('Newest first');
    expect(drinks()).toEqual(['Newer', 'Older']);
    expect(button('Newest first').getAttribute('aria-pressed')).toBe('true');
    await click('Best first');
    expect(drinks()).toEqual(['Older', 'Newer']);
  });

  it('should add, show and remove a photo of a cup', async () => {
    const createObjectURL = vi.fn(() => 'blob:photo');
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() }));
    await open('/my-list', MyListPage);
    await answer('GET', '/me/cups', [cup('c1', 1)]);
    const small = new Blob(['small'], { type: 'image/webp' });
    const shrink = vi.spyOn(TestBed.inject(PhotosService), 'shrink').mockResolvedValue(small);

    const pick = async () => {
      const field = root().querySelector<HTMLInputElement>('input[type=file]')!;
      Object.defineProperty(field, 'files', {
        configurable: true,
        value: [new File(['x'], 'cup.png')],
      });
      field.dispatchEvent(new Event('change'));
      await settle();
    };
    await pick();
    await answer('PUT', '/me/cups/c1/photo', {}, 503);
    expect(text()).toContain('The photo was not saved');

    await pick();
    expect(await answer('PUT', '/me/cups/c1/photo', { id: 'f1' })).toBe(small);
    http.expectOne((item) => item.url.endsWith('/me/photos/f1')).flush(small);
    await settle();
    expect(root().querySelector('img')?.getAttribute('src')).toBe('blob:photo');

    shrink.mockRejectedValueOnce(new UnreadablePhotoError());
    await pick();
    expect(text()).toContain('cannot be opened as a photo');

    await click('Remove photo');
    await answer('DELETE', '/me/cups/c1/photo', null);
    expect(root().querySelector('img')).toBeNull();
  });

  it('should log a home brew without a place, drink or price', async () => {
    await open('/log?recipe=r1', LogPage);
    await answer('GET', '/drinks', []);
    await answer('GET', '/recipes/r1', { id: 'r1', title: 'Dirty Matcha' });
    expect(root().querySelector('#log-place')).toBeNull();
    await click('Loved it');
    await click('Save');
    const brew = cup('c9', 1, {
      placeId: null,
      place: null,
      area: null,
      drink: 'Dirty Matcha',
      drinkCategory: null,
      recipeId: 'r1',
    });
    const sent = await answer('POST', '/me/cups', {
      compareWith: null,
      acceptedComparisons: 0,
      saved: brew,
      listCount: 1,
    });
    expect(sent).toMatchObject({ recipeId: 'r1', placeId: null, drinkId: null, customDrink: null });
    expect(text()).toContain('Brewed at home');
    expect(root().querySelector('#cup-price')).toBeNull();
  });

  it('should keep home brews of someone signed out apart from cafe cups', async () => {
    isAuthenticated.set(false);
    await open('/log?recipe=r1', LogPage);
    await answer('GET', '/drinks', []);
    await answer('GET', '/recipes/r1', { id: 'r1', title: 'Dirty Matcha' });
    await click('Loved it');
    await click('Save');
    expect(text()).toContain('8.4');

    isAuthenticated.set(true);
    await settle();
    const sent = await answer('POST', '/me/cups/import', { imported: 1, remaining: [] });
    expect(sent.cups[0]).toMatchObject({
      recipeId: 'r1',
      placeId: null,
      drinkId: null,
      customDrink: null,
    });
  });

  it('should take what was added from the typed name, and let one kind of milk replace another', async () => {
    isAuthenticated.set(false);
    await open('/log?place=p1', LogPage);
    await answer('GET', '/places/p1', place);
    await answer('GET', '/drinks', [
      {
        id: 'd1',
        slug: 'dirty-latte',
        name: 'Dirty Latte',
        category: 'EspressoMilk',
        aliases: ['dirty'],
      },
    ]);
    await answer('GET', '/add-ons', [
      { id: 'Iced', group: 'Temperature', words: ['iced', 'ais'] },
      { id: 'OatMilk', group: 'Milk', words: ['oat milk', 'oat'] },
      { id: 'SoyMilk', group: 'Milk', words: ['soy'] },
      { id: 'ExtraMilo', group: 'Topping', words: ['dinosaur'] },
    ]);
    const drink = root().querySelector('#log-drink') as HTMLInputElement;
    drink.value = 'iced oat dirty latte';
    drink.dispatchEvent(new Event('input'));
    await settle();
    expect(text()).not.toContain('Use “');
    await click('Dirty Latte');
    expect(root().querySelector('summary')?.textContent).toContain('iced, oat milk');
    expect(text()).not.toContain('Milo');
    await click('soy milk');
    await click('Loved it');
    await click('Save');
    expect(text()).toContain('iced, soy milk');

    isAuthenticated.set(true);
    await settle();
    const sent = await answer('POST', '/me/cups/import', { imported: 1, remaining: [] });
    expect(sent.cups[0]).toMatchObject({
      drinkId: 'd1',
      customDrink: 'Dirty Latte',
      addOns: ['Iced', 'SoyMilk'],
    });
  });

  it('should offer the closest drink names first', async () => {
    await open('/log', LogPage);
    const names = ['Chai Latte', 'Latte Macchiato', 'Latte'];
    await answer(
      'GET',
      '/drinks',
      names.map((name) => ({ id: name, slug: name, name, category: 'EspressoMilk', aliases: [] })),
    );
    const drink = root().querySelector('#log-drink') as HTMLInputElement;
    drink.value = 'latte';
    drink.dispatchEvent(new Event('input'));
    await settle();
    const chips = Array.from(root().querySelectorAll('.chip')).map((chip) =>
      chip.textContent?.trim(),
    );
    expect(chips).toEqual(['Latte', 'Latte Macchiato', 'Chai Latte']);
  });

  it('should explain the daily limit and keep the form', async () => {
    await fillLogForm();
    await click('Save');
    await answer('POST', '/me/cups', {}, 429);
    expect(text()).toContain('daily limit');
    expect(text()).toContain('Kopi One');
  });

  it('should filter the list and ask before removing a cup', async () => {
    await open('/my-list', MyListPage);
    await answer('GET', '/me/cups', [
      cup('c1', 1),
      cup('c2', 2, { drink: 'Latte', drinkCategory: 'EspressoMilk' }),
    ]);
    await click('Milk coffee');
    expect(root().querySelectorAll('ol li').length).toBe(1);

    await click('Remove cup');
    http.expectNone((item) => item.method === 'DELETE');
    await click('Remove');
    await answer('DELETE', '/me/cups/c2', null);
    await answer('GET', '/me/cups', [cup('c1', 1)]);
    expect(text()).not.toContain('Latte');
    expect(text()).toContain('Kopi O');
  });

  it('should show 10 cups at a time, and start over for another kind', async () => {
    await open('/my-list?page=2', MyListPage);
    await answer(
      'GET',
      '/me/cups',
      Array.from({ length: 12 }, (_, index) =>
        cup(`c${index}`, index + 1, index ? {} : { drink: 'Latte', drinkCategory: 'EspressoMilk' }),
      ),
    );
    const ranks = () =>
      Array.from(root().querySelectorAll('ol li > span:first-child'), (item) => item.textContent);
    expect(ranks()).toEqual(['11', '12']);

    await click('Kopitiam');
    expect(ranks()).toEqual(['2', '3', '4', '5', '6', '7', '8', '9', '10', '11']);
    expect(TestBed.inject(Router).url).toBe('/my-list');
  });

  const areas = [
    { slug: 'bangsar', name: 'Bangsar' },
    { slug: 'ss2', name: 'SS2' },
  ];
  const submitPlace = () =>
    root()
      .querySelectorAll('form')[1]
      .dispatchEvent(new Event('submit', { cancelable: true }));
  const placeForm = () =>
    Array.from(
      root()
        .querySelectorAll('form')[1]
        .querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select'),
    )
      .slice(0, 4)
      .map((field) => field.value);
  async function paste(link: string): Promise<void> {
    const event = new Event('paste', { cancelable: true });
    Object.assign(event, { clipboardData: { getData: () => link } });
    root().querySelector('input')?.dispatchEvent(event);
    await settle();
  }

  it('should fill in a place from a pasted Google link, and save only when asked', async () => {
    await open('/add-place', AddPlacePage);
    await answer('GET', '/areas', areas);

    await paste('Coffee Stain Bangsar\nhttps://share.google/abc');
    const sent = await answer('POST', '/me/places/from-link', {
      name: 'Coffee Stain Bangsar',
      kind: 'Other',
      areaSlug: 'bangsar',
      address: 'Jalan Telawi 3',
    });
    expect(sent.link).toContain('https://share.google/abc');
    expect(placeForm()).toEqual(['Coffee Stain Bangsar', 'Other', 'bangsar', 'Jalan Telawi 3']);
    expect(text()).toContain('Check it, then add the place.');
    http.expectNone((item) => item.url.endsWith('/me/places'));

    // Another link replaces all of it, also after changes by hand.
    (root().querySelectorAll('select')[1] as HTMLSelectElement).value = 'ss2';
    await paste('https://share.google/def');
    await answer('POST', '/me/places/from-link', {
      name: 'Kopitiam Two',
      kind: 'Kopitiam',
      areaSlug: 'bangsar',
    });
    expect(placeForm()).toEqual(['Kopitiam Two', 'Kopitiam', 'bangsar', '']);
    await paste('https://share.google/ghi');
    await answer('POST', '/me/places/from-link', {
      name: 'Kopi Three',
      kind: 'Other',
      areaSlug: null,
    });
    expect(placeForm()).toEqual(['Kopi Three', 'Other', '', '']);
    expect(text()).toContain('Choose the area');

    (root().querySelectorAll('select')[1] as HTMLSelectElement).value = 'ss2';
    submitPlace();
    const added = await answer('POST', '/me/places', {
      added: { ...place, id: 'new' },
      similar: [],
      isSame: false,
    });
    expect(added).toMatchObject({ name: 'Kopi Three', kind: 'Other', areaSlug: 'ss2' });
  });

  it('should say who sees a new place', async () => {
    await open('/add-place', AddPlacePage);
    expect(text()).toContain('once 2 other members log a cup there');
    isModerator.set(true);
    await settle();
    expect(text()).toContain('It shows to everyone at once');
  });

  it('should keep what was typed when a link cannot be read', async () => {
    await open('/add-place?name=Kopi%20One', AddPlacePage);
    await answer('GET', '/areas', areas);
    await paste('https://example.com');
    await answer('POST', '/me/places/from-link', null, 400);
    expect(root().querySelector('[role=alert]')?.textContent).toContain(
      'We could not read a place from that link.',
    );
    expect(placeForm()[0]).toBe('Kopi One');
  });

  it('should read a link that was typed into a search, even before the areas are there', async () => {
    await open('/add-place?name=https:%2F%2Fshare.google%2Fabc', AddPlacePage);
    await answer('POST', '/me/places/from-link', {
      name: 'Coffee Stain',
      kind: 'Other',
      areaSlug: 'bangsar',
    });
    await answer('GET', '/areas', areas);
    expect(placeForm()).toEqual(['Coffee Stain', 'Other', 'bangsar', '']);
  });

  it('should say that a link is of a place outside Klang Valley, and leave the form as it is', async () => {
    await open('/add-place?name=https:%2F%2Fshare.google%2Fabc', AddPlacePage);
    await answer('POST', '/me/places/from-link', {
      name: 'Kopi Penang',
      kind: 'Other',
      areaSlug: null,
      isOutside: true,
    });
    await answer('GET', '/areas', areas);
    expect(root().querySelector('[role=alert]')?.textContent).toContain('outside Klang Valley');
    expect(placeForm()[0]).toBe('');
  });

  it('should warn about similar places before adding one', async () => {
    await open('/add-place?name=Kopi%20One', AddPlacePage);
    await answer('GET', '/areas', [{ slug: 'bangsar', name: 'Bangsar' }]);
    (root().querySelectorAll('select')[1] as HTMLSelectElement).value = 'bangsar';
    submitPlace();
    await settle();
    const first = await answer('POST', '/me/places', {
      added: null,
      similar: [place],
      isSame: false,
    });
    expect(first).toMatchObject({
      name: 'Kopi One',
      areaSlug: 'bangsar',
      isDifferent: false,
      latitude: null,
    });
    expect(text()).toContain('Is it one of these?');

    await click('No, add mine');
    const second = await answer('POST', '/me/places', {
      added: { ...place, id: 'new' },
      similar: [],
      isSame: false,
    });
    expect(second.isDifferent).toBe(true);
    expect(TestBed.inject(Router).url).toBe('/log?place=new');
  });

  it('should not add a place that is already listed', async () => {
    await open('/add-place?name=Kopi%20One', AddPlacePage);
    await answer('GET', '/areas', [{ slug: 'bangsar', name: 'Bangsar' }]);
    (root().querySelectorAll('select')[1] as HTMLSelectElement).value = 'bangsar';
    submitPlace();
    await settle();
    await answer('POST', '/me/places', { added: null, similar: [place], isSame: true });

    expect(text()).toContain('It is already listed');
    expect(text()).toContain(place.name);
    expect(text()).not.toContain('No, add mine');
  });
});
