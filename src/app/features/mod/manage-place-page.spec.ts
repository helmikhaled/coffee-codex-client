import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AddressCheckDto, PlaceDetailDto, PlaceOverviewDto } from '../../contracts/overview.dto';
import { ManagePlacePage } from './manage-place-page';

const place = (id: string, more: Partial<PlaceOverviewDto> = {}): PlaceOverviewDto => ({
  id,
  name: 'Kopi Twin',
  area: 'Bangsar',
  address: '1 Jalan Telawi',
  drinks: 0,
  cups: 0,
  hasPosition: true,
  status: 'Active',
  createdAt: '2026-12-27T04:00:00Z',
  updatedAt: '2026-12-27T04:00:00Z',
  attention: [],
  ...more,
});
const detail = (more: Partial<PlaceDetailDto> = {}): PlaceDetailDto => ({
  place: place('a'),
  latitude: 3.13,
  longitude: 101.67,
  isStreetPosition: false,
  osmId: null,
  twins: [],
  ...more,
});

describe('ManagePlacePage', () => {
  let http: HttpTestingController;
  let harness: RouterTestingHarness;
  const root = () => harness.routeNativeElement as HTMLElement;
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
  };
  const button = (label: string) =>
    Array.from(root().querySelectorAll('button')).find((item) => item.textContent?.includes(label));
  const answer = async (cafe: PlaceDetailDto) => {
    http.expectOne((request) => request.url.endsWith('/mod/overview/places/a')).flush(cafe);
    await settle();
  };
  /** Answers the one change, and says what it was. */
  const change = async (end: string, status = 204, body: object | null = null) => {
    const request = http.expectOne((candidate) => candidate.url.endsWith(`/mod/places/${end}`));
    expect(request.request.method).toBe('PUT');
    request.flush(body, { status, statusText: 'Answer' });
    await settle();
    return request.request.body;
  };

  async function open(cafe: PlaceDetailDto) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'cafes/:id', component: ManagePlacePage }]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/cafes/a');
    await settle();
    await answer(cafe);
  }

  function standAt(accuracy: number) {
    vi.stubGlobal('navigator', {
      geolocation: {
        getCurrentPosition: (found: PositionCallback) =>
          found({ coords: { latitude: 3.1, longitude: 101.6, accuracy } } as GeolocationPosition),
      },
    });
  }

  afterEach(() => vi.unstubAllGlobals());

  const twins = [
    { place: place('b'), latitude: 3.1301, longitude: 101.67, metres: 11, isRoughly: false },
  ];

  it('should keep this cafe, and hide the other one', async () => {
    await open(detail({ twins }));
    expect(root().textContent).toContain('11 m apart');
    expect(root().querySelector('li a')?.getAttribute('href')).toContain('query=3.1301,101.67');

    button('keep the top one')!.click();
    await settle();
    expect(await change('b/status')).toEqual({ status: 'Hidden', sameAs: 'a' });
    await answer(detail());
    expect(root().querySelector('[role=status]')?.textContent).toContain('This one stays');
    expect(button('Same cafe')).toBeUndefined();
  });

  it('should suggest to keep the one with a menu', async () => {
    const [twin] = twins;
    await open(detail({ twins: [{ ...twin, place: place('b', { drinks: 13 }) }] }));
    expect(button('keep the top one')!.className).toBe('btn-outline');
    expect(button('keep this one')!.className).toBe('btn-primary');

    button('keep this one')!.click();
    await settle();
    expect(await change('a/status')).toEqual({ status: 'Hidden', sameAs: 'b' });
    await answer(detail({ place: place('a', { status: 'Hidden' }) }));
    expect(root().textContent).toContain('The other one stays');
    expect(button('Show it again')).toBeDefined();
  });

  it('should say why it was refused, and offer that both are real', async () => {
    await open(detail({ twins }));
    button('Same cafe')!.click();
    await settle();
    await change('b/status', 409, { detail: 'The other cafe is no longer shown.' });
    expect(root().querySelector('[role=alert]')?.textContent).toContain('no longer shown');

    button('Both are real')!.click();
    await settle();
    await change('a/different/b');
    await answer(detail());
    expect(root().textContent).toContain('Both stay');
  });

  const lost = detail({
    latitude: null,
    longitude: null,
    place: place('a', { hasPosition: false }),
  });
  const type = (selector: string, text: string) => {
    const box = root().querySelector<HTMLInputElement>(selector)!;
    box.value = text;
    box.dispatchEvent(new Event('input'));
    harness.detectChanges();
  };
  const map = () => root().querySelector('iframe')?.getAttribute('src');
  const check = async (found: Partial<AddressCheckDto>) => {
    button('Check it on the map')!.click();
    await settle();
    const request = http.expectOne((item) => item.url.endsWith('/mod/places/a/address/check'));
    request.flush({
      latitude: null,
      longitude: null,
      found: null,
      unknown: [],
      tooLong: [],
      hasAnswer: true,
      ...found,
    });
    await settle();
    return request.request.body;
  };

  it('should show pasted coordinates on a map before it saves them', async () => {
    await open(lost);
    expect(map()).toBeUndefined();
    type('#coordinates', '(3.1301234567, 101.6712345678)');
    button('Show it')!.click();
    await settle();
    expect(map()).toContain('marker=3.130123%2C101.671235');

    button('Yes, save it')!.click();
    await settle();
    expect(await change('a/position')).toEqual({
      latitude: 3.1301234567,
      longitude: 101.6712345678,
      isTyped: true,
    });
    await answer(detail());
    expect(root().querySelector('[role=status]')?.textContent).toContain('shows for “near me”');
    expect(map()).toContain('marker=3.130000%2C101.670000');
  });

  it.each([
    ['101.6712345, 3.1301234', 'goes first'],
    ['3.13, 101.67', 'all their digits'],
    ['Jalan Telawi 3', 'all their digits'],
  ])('should not take %s', async (text, reason) => {
    await open(lost);
    type('#coordinates', text);
    button('Show it')!.click();
    await settle();
    expect(root().querySelector('[role=alert]')?.textContent).toContain(reason);
    expect(map()).toBeUndefined();
  });

  it('should show what an address leads to, and save both', async () => {
    await open(lost);
    type('#address', ' 5 Jalan Telawi 3 ');
    const street = { latitude: 3.1314, longitude: 101.6709 };
    expect(await check({ ...street, found: 'Jalan Telawi 3' })).toEqual({
      address: '5 Jalan Telawi 3',
    });
    expect(root().textContent).toContain('the middle of Jalan Telawi 3');
    expect(map()).toContain('marker=3.131400%2C101.670900');

    button('Yes, save it')!.click();
    await settle();
    expect(await change('a/address')).toEqual({ address: '5 Jalan Telawi 3', ...street });
    await answer(detail({ isStreetPosition: true }));
    expect(root().querySelector('[role=status]')?.textContent).toContain('shows for “near me”');
  });

  it('should save an address without a look at the map when the exact spot is known', async () => {
    await open(detail());
    type('#address', '5 Jalan Telawi 3');
    button('Save the address')!.click();
    await settle();
    expect(await change('a/address')).toEqual({
      address: '5 Jalan Telawi 3',
      latitude: null,
      longitude: null,
    });
    await answer(detail());
    expect(button('Check it on the map')).toBeUndefined();
  });

  it('should say why an address is not found, and still save it', async () => {
    await open(lost);
    type('#address', '5 Jalan Tiada');
    await check({ hasAnswer: false });
    expect(root().querySelector('[role=alert]')?.textContent).toContain('did not answer');
    await check({ tooLong: ['Jalan Panjang'] });
    expect(root().querySelector('[role=alert]')?.textContent).toContain('too long');
    await check({ unknown: ['Jalan Tiada'] });
    expect(root().querySelector('[role=alert]')?.textContent).toContain('no “Jalan Tiada”');

    button('Save only the address')!.click();
    await settle();
    expect(await change('a/address')).toEqual({
      address: '5 Jalan Tiada',
      latitude: null,
      longitude: null,
    });
    await answer({ ...lost, place: { ...lost.place, address: '5 Jalan Tiada' } });
    expect(root().querySelector('[role=status]')?.textContent).toContain('still needs a spot');
  });

  it('should ask before it saves where the moderator stands', async () => {
    standAt(12);
    await open(lost);
    button('here now')!.click();
    await settle();
    expect(root().textContent).toContain('to within 12 m');
    expect(map()).toContain('marker=3.100000%2C101.600000');
    button('Yes, save it')!.click();
    await settle();
    expect(await change('a/position')).toEqual({
      latitude: 3.1,
      longitude: 101.6,
      isTyped: false,
    });
    await answer(detail());
    expect(button('Yes, save it')).toBeUndefined();
  });

  it('should not take a spot that the phone is unsure about', async () => {
    standAt(900);
    await open(detail());
    button('here now')!.click();
    await settle();
    expect(root().querySelector('[role=alert]')?.textContent).toContain('900 m');
    expect(button('Yes, save it')).toBeUndefined();
  });

  it('should send corrections of a cafe from the map there, and show a hidden one again', async () => {
    await open(detail({ osmId: 'node/1', place: place('a', { status: 'Hidden' }) }));
    expect(root().querySelector('a[href="https://www.openstreetmap.org/node/1"]')).not.toBeNull();
    expect(root().querySelector('form')).toBeNull();
    expect(button('Hide it')).toBeUndefined();
    button('Show it again')!.click();
    await settle();
    expect(await change('a/status')).toEqual({ status: 'Active', sameAs: null });
    await answer(detail());
    expect(button('It has closed')).toBeDefined();
  });
});
