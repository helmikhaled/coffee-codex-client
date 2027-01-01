import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { LatestCupDto } from '../../contracts/search-results.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { CatalogApiService } from '../search/catalog-api.service';

/** What people logged last. Without any, or when it does not load, nothing shows. */
@Component({
  selector: 'app-latest-cups',
  imports: [NgTemplateOutlet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (cups.hasValue() && cups.value().length) {
      <section aria-labelledby="latest-cups">
        <h2 id="latest-cups" class="heading mb-4">{{ t().latest.title }}</h2>
        <ul>
          @for (cup of cups.value().slice(0, 6); track cup.loggedAt + $index) {
            <li class="border-t border-line">
              <!-- A drink that someone typed has no page of its own. -->
              @if (cup.recipeId || cup.drinkSlug) {
                <a [routerLink]="i18n.link(cup.recipeId ? '/r/' + cup.recipeId : '/drinks/' + cup.drinkSlug)" class="flex items-center justify-between gap-4 py-3 hover:underline">
                  <ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{ $implicit: cup }" />
                </a>
              } @else {
                <p class="flex items-center justify-between gap-4 py-3">
                  <ng-container [ngTemplateOutlet]="row" [ngTemplateOutletContext]="{ $implicit: cup }" />
                </p>
              }
            </li>
          }
        </ul>
      </section>
    }
    <ng-template #row let-cup>
      <span class="min-w-0 [overflow-wrap:anywhere]">
        <span class="font-semibold">{{ cup.drink ?? cup.recipe }}</span>
        <span class="block text-[0.9375rem] text-soft">{{ i18n.where(cup) }}</span>
      </span>
      <span class="shrink-0 text-right text-[0.9375rem] text-soft">{{ reaction(cup) }}<br />{{ i18n.ago(cup.loggedAt) }}</span>
    </ng-template>
  `,
})
export class LatestCups {
  private readonly catalogApi = inject(CatalogApiService);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly cups = rxResource({ stream: () => this.catalogApi.getLatestCups() });

  protected reaction(cup: LatestCupDto): string {
    return this.t().log.reaction[cup.reaction];
  }
}
