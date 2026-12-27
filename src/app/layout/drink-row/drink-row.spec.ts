import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { drinkSlug } from '../../features/find/glass-look';
import { DrinkRow } from './drink-row';

describe('DrinkRow', () => {
  it('links each drink to its own page', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(DrinkRow);
    await fixture.whenStable();

    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')];

    expect(links).toHaveLength(8);
    for (const link of links) {
      const slug = drinkSlug(link.textContent!.trim());
      expect(slug).not.toBeNull();
      expect(link.getAttribute('href')).toBe(`/drinks/${slug}`);
    }
  });
});
