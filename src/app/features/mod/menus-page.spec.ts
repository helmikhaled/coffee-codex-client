import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { MenusPage } from './menus-page';

describe('MenusPage', () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<MenusPage>;
  const root = () => fixture.nativeElement as HTMLElement;
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  };
  const answerMenus = () =>
    http
      .expectOne((request) => request.url.endsWith('/mod/menus'))
      .flush([
        {
          id: 'z',
          name: 'ZUS Coffee',
          isChain: true,
          outlets: 140,
          drinks: ['l'],
          source: null,
          checkedAt: '2026-12-01T00:00:00Z',
        },
        {
          id: 's',
          name: 'Starbucks',
          isChain: true,
          outlets: 130,
          drinks: [],
          source: null,
          checkedAt: null,
        },
      ]);

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MenusPage);
    fixture.detectChanges();
    await settle();
    answerMenus();
    http
      .expectOne((request) => request.url.endsWith('/drinks'))
      .flush([
        { id: 'l', slug: 'latte', name: 'Latte', category: 'EspressoMilk', aliases: [] },
        { id: 'o', slug: 'kopi-o', name: 'Kopi O', category: 'Kopitiam', aliases: [] },
      ]);
    await settle();
  });

  it('should tick the drinks of a chain and save them', async () => {
    expect(root().textContent).toContain('1 drink, December 2026');
    expect(root().textContent).toContain('Not known yet');
    Array.from(root().querySelectorAll('button'))
      .find((button) => button.textContent?.includes('ZUS'))!
      .click();
    fixture.detectChanges();
    const boxes = Array.from(root().querySelectorAll<HTMLInputElement>('input[type=checkbox]'));
    expect(boxes.map((box) => box.checked)).toEqual([true, false]);

    boxes[1].click();
    fixture.detectChanges();
    root()
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    const request = http.expectOne((candidate) => candidate.url.endsWith('/mod/menus/z'));
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({ drinks: ['l', 'o'], source: null });
    request.flush(null);
    await settle();
    expect(root().textContent).toContain('The menu of ZUS Coffee is saved.');
    answerMenus();
  });
});
