import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DrinkSummaryDto } from '../../contracts/search-results.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { CatalogApiService } from '../search/catalog-api.service';
import { AreaPick } from './area-pick';
import { DrinkAnswer } from './drink-answer';
import { WhereService } from './where.service';

/** Where to have the drink of a recipe. */
@Component({
  selector: 'app-drink-cafes',
  imports: [AreaPick, DrinkAnswer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block max-w-2xl scroll-mt-4 text-[1.0625rem] leading-[1.45]' },
  template: `
    <h2 class="section-title mb-5">{{ drink().name }}, {{ where.choice() ? t().find.bestNear : t().find.bestIn }}<app-area-pick /></h2>
    <app-drink-answer [found]="places.hasValue() ? places.value() : undefined" [hasFailed]="!!places.error()" (retry)="places.reload()" />
  `,
})
export class DrinkCafes {
  private readonly catalogApi = inject(CatalogApiService);
  protected readonly where = inject(WhereService);
  protected readonly t = inject(I18nService).t;

  readonly drink = input.required<DrinkSummaryDto>();
  protected readonly places = rxResource({
    params: () => ({ slug: this.drink().slug, where: this.where.where() }),
    stream: ({ params }) => this.catalogApi.findForDrink(params.slug, params.where),
  });
}
