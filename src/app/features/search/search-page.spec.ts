import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SearchResultsDto } from '../../contracts/search-results.dto';
import { AuthFacade } from '../../core/auth/auth.facade';
import { I18nService } from '../../core/i18n/i18n.service';
import { SearchPage } from './search-page';

const results: SearchResultsDto = {
  places: [
    {
      id: '1',
      slug: 'seng-huat',
      name: 'Kedai Kopi Seng Huat',
      aliases: ['成发茶室'],
      kind: 'Kopitiam',
      area: 'Bangsar',
      address: null,
      latitude: 3.1,
      longitude: 101.6,
      isPending: false,
      prices: [
        { drink: 'Kopi O', low: 2.5, high: 3 },
        { drink: 'Cham', low: 4, high: 4 },
      ],
    },
  ],
  placeTotal: 40,
  drinks: [{ id: 'd', slug: 'cham', name: 'Cham' }],
  recipes: [{ id: 'r1', title: 'Dirty Matcha' }],
};

describe('SearchPage', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const login = vi.fn();
  const isAuthenticated = signal(false);

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthFacade, useValue: { login, isAuthenticated } },
        provideRouter(
          [
            { path: 'search', component: SearchPage },
            { path: 'ms/search', component: SearchPage },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create();
  });

  const root = () => harness.routeNativeElement as HTMLElement;
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  };
  const open = async (url: string, answer: SearchResultsDto | null = results) => {
    await harness.navigateByUrl(url);
    harness.detectChanges();
    http
      .match((request) => request.url.endsWith('/areas'))
      .forEach((request) => request.flush([{ slug: 'ss2', name: 'SS2' }]));
    const request = http.expectOne((candidate) => candidate.url.endsWith('/search'));
    if (answer) {
      request.flush(answer);
    } else {
      request.flush(null, { status: 500, statusText: 'Down' });
    }
    await settle();
    return request.request;
  };

  it('should search for what the address says and show every kind of result', async () => {
    const request = await open('/search?q=seng%20huat&area=ss2');

    expect(request.params.get('q')).toBe('seng huat');
    expect(request.params.get('area')).toBe('ss2');
    expect(root().textContent).toContain('Kedai Kopi Seng Huat');
    expect(root().textContent).toContain('成发茶室');
    expect(root().textContent).toContain('Showing 1 of 40');
    expect(root().textContent).toContain('Cham');
    expect(root().textContent).toContain('Kopi O, usually RM\u00a02.50\u2060–\u20603');
    expect(root().textContent).toContain('Cham, usually RM\u00a04');
    expect(
      root().querySelector('a[href^="https://www.google.com/maps"]')?.getAttribute('href'),
    ).toBe(
      'https://www.google.com/maps/search/?api=1&query=Kedai%20Kopi%20Seng%20Huat%2C%20Bangsar',
    );
    expect(root().querySelector('a[href="/r/r1"]')?.textContent).toContain('Dirty Matcha');
    expect((root().querySelector('select') as HTMLSelectElement).value).toBe('ss2');
  });

  it('should put a new search in the address', async () => {
    await open('/search');
    (root().querySelector('input') as HTMLInputElement).value = ' zus ';
    root()
      .querySelector('form')
      ?.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle();

    expect(TestBed.inject(Router).url).toBe('/search?q=zus');
  });

  it('should send a report about a cafe', async () => {
    const button = (label: string) =>
      Array.from(root().querySelectorAll('button')).find((item) =>
        item.textContent?.includes(label),
      ) as HTMLButtonElement;
    await open('/search?q=seng');
    button('Report a problem').click();
    expect(login).toHaveBeenCalledOnce();

    isAuthenticated.set(true);
    button('Report a problem').click();
    await settle();
    expect(button('Send').disabled).toBe(true);
    button('It has closed').click();
    await settle();
    button('Send').click();
    const sent = http.expectOne((request) => request.url.endsWith('/me/reports'));
    expect(sent.request.body).toEqual({
      target: 'Place',
      targetId: '1',
      reason: 'Closed',
      note: '',
    });
    sent.flush(null);
    await settle();
    expect(root().textContent).toContain('A moderator will look at it.');
  });

  it('should offer to try again when the search fails', async () => {
    await open('/search?q=zus', null);
    expect(root().textContent).toContain('Search is not working right now.');

    (root().querySelector('[role=alert] button') as HTMLButtonElement).click();
    harness.detectChanges();
    http.expectOne((candidate) => candidate.url.endsWith('/search')).flush(results);
    await settle();
    expect(root().textContent).toContain('Kedai Kopi Seng Huat');
  });

  it('should be in Malay under /ms', async () => {
    await open('/ms/search?q=xyz', { places: [], placeTotal: 0, drinks: [], recipes: [] });
    await TestBed.inject(I18nService).loadTexts();
    await settle();

    expect(root().querySelector('h1')?.textContent).toContain('Cari');
    expect(root().textContent).toContain('Tiada tempat ditemui');
    expect(root().querySelector('a[href="/ms/add-place?name=xyz"]')?.textContent).toContain(
      'Tambah tempat ini',
    );
  });
});
