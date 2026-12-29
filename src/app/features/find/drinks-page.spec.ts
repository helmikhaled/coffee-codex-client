import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { DrinksPage } from './drinks-page';

describe('DrinksPage', () => {
  it('should link every drink, by kind', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    const fixture = TestBed.createComponent(DrinksPage);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiBaseUrl}/drinks`)
      .flush([
        { id: '1', slug: 'kopi-o', name: 'Kopi O', category: 'Kopitiam', aliases: [] },
        { id: '2', slug: 'piccolo', name: 'Piccolo', category: 'EspressoMilk', aliases: [] },
        { id: '3', slug: 'latte', name: 'Latte', category: 'EspressoMilk', aliases: [] },
      ]);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    const texts = (selector: string) =>
      [...page.querySelectorAll(selector)].map((element) => element.textContent?.trim());
    expect(texts('h2')).toEqual(['Espresso and milk', 'Kopitiam']);
    expect([...page.querySelectorAll('a')].map((link) => link.getAttribute('href'))).toEqual([
      '/drinks/piccolo',
      '/drinks/latte',
      '/drinks/kopi-o',
    ]);
  });
});
