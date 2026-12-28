import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PlaceOverviewDto, RecipeOverviewDto } from '../../contracts/overview.dto';
import { OverviewPage } from './overview-page';

const place = (name: string, more: Partial<PlaceOverviewDto> = {}): PlaceOverviewDto => ({
  id: name,
  name,
  area: 'Bangsar',
  address: '1 Jalan Telawi',
  drinks: 12,
  cups: 1,
  hasPosition: true,
  status: 'Active',
  createdAt: '2026-12-27T04:00:00Z',
  updatedAt: '2026-12-28T04:00:00Z',
  attention: [],
  ...more,
});
const recipe = (name: string, more: Partial<RecipeOverviewDto> = {}): RecipeOverviewDto => ({
  id: name,
  name,
  author: 'Mei',
  brews: 2,
  status: 'Live',
  createdAt: '2026-12-27T04:00:00Z',
  updatedAt: '2026-12-27T04:00:00Z',
  attention: [],
  ...more,
});

describe('OverviewPage', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const root = () => harness.routeNativeElement as HTMLElement;
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  };

  async function open(url: string) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'overview', component: OverviewPage }]),
      ],
    });
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create(url);
    await settle();
  }

  /** Answers the one open question, and says what it was. */
  async function answer(list: string, items: unknown[]) {
    const request = http.expectOne((candidate) => candidate.url.endsWith(`/mod/overview/${list}`));
    request.flush({ items, page: 1, pageSize: 20, totalCount: items.length, attentionCount: 1 });
    await settle();
    return Object.fromEntries(
      request.request.params.keys().map((key) => [key, request.request.params.get(key)]),
    );
  }

  const newest = { sort: 'Added', descending: 'true', attention: 'false', page: '1' };

  it('should show the newest cafes, open them on Google Maps and say what is wrong', async () => {
    await open('/overview');
    expect(
      await answer('places', [
        place('Kopi One'),
        place('Kopi Two', { hasPosition: false, attention: ['NoPosition', 'MaybeTwice'] }),
      ]),
    ).toEqual(newest);

    const rows = Array.from(root().querySelectorAll('tbody tr'), (row) =>
      Array.from(row.children, (cell) => cell.textContent?.replace(/\s+/g, ' ').trim()),
    );
    expect(rows[0]).toEqual([
      'Kopi One (Google Maps)',
      'Bangsar',
      '12',
      '1',
      'Yes',
      'Open',
      '27 Dec 2026',
      '28 Dec 2026',
      'Manage Kopi One',
    ]);
    expect(root().querySelector('td a')?.getAttribute('href')).toBe('/overview/cafes/Kopi%20One');
    expect(rows[1][0]).toContain('Not in “near me”, Maybe listed twice');
    expect(root().querySelector('tbody a')?.getAttribute('href')).toBe(
      'https://www.google.com/maps/search/?api=1&query=Kopi%20One%2C%201%20Jalan%20Telawi',
    );
    expect(root().querySelector('ul')?.textContent).toContain(
      'Bangsar, 12 drinks on the menu, 1 cup',
    );
    expect(root().querySelector('[aria-pressed]')?.textContent).toContain('(1)');
  });

  it('should sort by a column, and the other way when asked again', async () => {
    await open('/overview?page=3&search=kopi');
    expect(await answer('places', [place('Kopi One')])).toEqual({
      ...newest,
      search: 'kopi',
      page: '3',
    });
    const header = (label: string) =>
      Array.from(root().querySelectorAll('th')).find((cell) => cell.textContent?.includes(label))!;

    header('Cups').querySelector('a')!.click();
    await settle();
    expect(root().textContent).toContain('Kopi One');
    expect(await answer('places', [place('Kopi One')])).toEqual({
      ...newest,
      search: 'kopi',
      sort: 'Cups',
    });
    expect(header('Cups').getAttribute('aria-sort')).toBe('descending');

    header('Cups').querySelector('a')!.click();
    await settle();
    expect(await answer('places', [])).toMatchObject({ sort: 'Cups', descending: 'false' });
    expect(root().textContent).toContain('Nothing matches that search.');
  });

  it('should show only what needs attention', async () => {
    await open('/overview?page=2');
    await answer('places', [place('Kopi One')]);
    root().querySelector<HTMLButtonElement>('[aria-pressed]')!.click();
    await settle();
    expect(await answer('places', [])).toEqual({ ...newest, attention: 'true' });
    expect(TestBed.inject(Router).url).toBe('/overview?attention=yes');
    expect(root().textContent).toContain('Nothing needs attention here.');
  });

  it('should show recipes, and open those that are not live in the form', async () => {
    await open('/overview?search=kopi');
    await answer('places', [place('Kopi One')]);
    Array.from(root().querySelectorAll('nav a'))
      .find((link) => link.textContent?.includes('Recipes'))!
      .dispatchEvent(new MouseEvent('click', { cancelable: true, bubbles: true }));
    await settle();
    expect(root().textContent).not.toContain('Kopi One');
    expect(
      await answer('recipes', [
        recipe('Latte'),
        recipe('Dirty', { status: 'Pending', author: '', attention: ['WaitsForApproval'] }),
      ]),
    ).toEqual(newest);

    expect(
      Array.from(root().querySelectorAll('tbody a'), (link) => link.getAttribute('href')),
    ).toEqual(['/r/Latte', '/brew/Dirty/edit']);
    expect(root().querySelector('tbody')?.textContent).toContain('Waits for approval');
    expect(root().querySelector('tbody')?.textContent).toContain('Deleted account');
  });

  it('should offer to try again', async () => {
    await open('/overview');
    http
      .expectOne((request) => request.url.endsWith('/mod/overview/places'))
      .flush(null, { status: 500, statusText: 'Broken' });
    await settle();
    expect(root().querySelector('[role=alert]')).not.toBeNull();
    Array.from(root().querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Try again'))!
      .click();
    await settle();
    await answer('places', [place('Kopi One')]);
    expect(root().textContent).toContain('Kopi One');
  });
});
