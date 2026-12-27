import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { DrinkGlass } from '../../features/find/drink-glass';
import { glassLook } from '../../features/find/glass-look';

/** The first four show on a phone. */
const drinks = [
  ['espresso', 'Espresso'],
  ['flat-white', 'Flat White'],
  ['matcha-latte', 'Matcha Latte'],
  ['espresso-tonic', 'Espresso Tonic'],
  ['piccolo', 'Piccolo'],
  ['dirty-latte', 'Dirty Latte'],
  ['strawberry-matcha', 'Strawberry Matcha'],
  ['cappuccino', 'Cappuccino'],
].map(([slug, name]) => ({ slug, name, look: glassLook({ id: slug, slug, name }, null) }));

/** Drinks on the counter of the footer, poured when they come into view. Each opens its page. */
@Component({
  selector: 'app-drink-row',
  imports: [DrinkGlass, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <ul class="grid grid-cols-4 gap-x-2 md:grid-cols-8 lg:gap-x-4">
      @for (drink of drinks; track drink.slug) {
        <li [class]="$index < 4 ? '' : 'hidden md:block'">
          <a
            [routerLink]="i18n.link('/drinks/' + drink.slug)"
            class="block text-center text-[0.8125rem] font-medium leading-tight text-[#f6eee7] hover:underline lg:text-[0.9375rem]"
          >
            <!-- The table of the drawing is at 440 of 480, which is where the counter starts. -->
            <app-drink-glass
              class="-mb-[10%] aspect-[400/480] w-full"
              aria-hidden="true"
              [look]="drink.look"
              [name]="drink.name"
            />
            <span class="flex h-14 justify-center pt-4">{{ drink.name }}</span>
          </a>
        </li>
      }
    </ul>
  `,
})
export class DrinkRow {
  protected readonly i18n = inject(I18nService);
  protected readonly drinks = drinks;
}
