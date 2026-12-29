import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { DrinkCategory } from '../../contracts/cups.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { describePage } from '../../core/page/describe-page';
import { CupsApiService } from '../cups/cups-api.service';
import { tintPage } from './page-tint';

const categories: readonly DrinkCategory[] = [
  'EspressoMilk',
  'Black',
  'Kopitiam',
  'Matcha',
  'Tea',
  'Other',
];

/** Every drink, each with a link to its page. Search engines find the pages here too. */
@Component({
  selector: 'app-drinks-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pb-16">
      <h1 class="question">{{ t().drinks.title }}</h1>
      <p class="mt-4 max-w-[38rem] text-xl leading-snug">{{ t().page.drinks.description }}</p>
      @if (drinks.error()) {
        <p role="alert" class="mt-10">{{ t().search.failed }}</p>
        <button type="button" class="text-link" (click)="drinks.reload()">
          {{ t().search.retry }}
        </button>
      }
      <div class="mt-10 gap-x-14 sm:columns-2 lg:columns-3">
        @for (group of groups(); track group.category) {
          <section class="mb-10 break-inside-avoid" [attr.aria-labelledby]="group.category">
            <h2 [id]="group.category" class="heading mb-3">
              {{ t().drinks.category[group.category] }}
            </h2>
            <ul>
              @for (drink of group.drinks; track drink.slug) {
                <li class="border-t border-line">
                  <a
                    [routerLink]="i18n.link('/drinks/' + drink.slug)"
                    class="block py-3 font-semibold hover:underline"
                    >{{ drink.name }}</a
                  >
                </li>
              }
            </ul>
          </section>
        }
      </div>
    </div>
  `,
})
export class DrinksPage {
  private readonly cupsApi = inject(CupsApiService);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  protected readonly drinks = rxResource({ stream: () => this.cupsApi.getDrinks() });
  protected readonly groups = computed(() => {
    const all = this.drinks.hasValue() ? this.drinks.value() : [];
    return categories
      .map((category) => ({
        category,
        drinks: all.filter((drink) => drink.category === category),
      }))
      .filter((group) => group.drinks.length);
  });

  constructor() {
    tintPage(() => 'flat-white');
    describePage(() => ({ path: '/drinks', ...this.t().page.drinks }));
  }
}
