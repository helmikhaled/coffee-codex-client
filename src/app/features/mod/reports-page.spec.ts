import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ReportedItemDto } from '../../contracts/reports.dto';
import { ReportsPage } from './reports-page';

const recipe: ReportedItemDto = {
  target: 'Recipe',
  targetId: 'r1',
  name: 'Dirty Matcha',
  detail: 'Siti',
  isHidden: true,
  reports: [{ reason: 'Unsafe', note: 'Raw egg', createdAt: '2026-12-26T00:00:00Z' }],
};
const place: ReportedItemDto = {
  ...recipe,
  target: 'Place',
  targetId: 'p1',
  name: 'Kopi One',
  detail: 'Bangsar',
  isHidden: false,
  reports: [],
};

describe('ReportsPage', () => {
  async function render(items: ReportedItemDto[]) {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(ReportsPage);
    const root = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      fixture.detectChanges();
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    };
    await settle();
    http.expectOne((request) => request.url.endsWith('/mod/reports')).flush(items);
    await settle();
    const button = (label: string) =>
      Array.from(root.querySelectorAll('button')).find((item) =>
        item.textContent?.includes(label),
      )!;
    return { http, root, settle, button };
  }

  it('should send a reason to the author of a recipe that is taken down', async () => {
    const { http, root, settle, button } = await render([recipe]);
    expect(root.textContent).toContain('Raw egg');
    expect(root.textContent).toContain('hidden for now');

    button('Take down').click();
    await settle();
    expect(button('Take down and send reason').disabled).toBe(true);
    const box = root.querySelector('input')!;
    box.value = 'Use a cooked egg.';
    box.dispatchEvent(new Event('input'));
    await settle();
    button('Take down and send reason').click();
    const sent = http.expectOne((request) => request.url.endsWith('/mod/reports/Recipe/r1'));
    expect(sent.request.body).toEqual({ decision: 'TakeDown', reason: 'Use a cooked egg.' });
    sent.flush(null);
    await settle();
    expect(root.textContent).toContain('Dirty Matcha is taken down.');
  });

  it('should close a cafe, unless someone else decided first', async () => {
    const { http, root, settle, button } = await render([place]);
    button('It has closed').click();
    http
      .expectOne((request) => request.url.endsWith('/mod/reports/Place/p1'))
      .flush(null, { status: 409, statusText: 'Conflict' });
    await settle();
    expect(root.textContent).toContain('Someone else has already decided.');
  });
});
