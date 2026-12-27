import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { IngredientDto } from '../../contracts/recipe-detail.dto';

@Component({
  selector: 'app-recipe-ingredients',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
  },
  template: `
    <section class="space-y-4" aria-labelledby="recipe-ingredients-heading">
      <div class="space-y-1">
        <h2 id="recipe-ingredients-heading" class="section-title">
          {{ t().recipe.ingredients }}
        </h2>
      </div>

      @if (ingredients().length === 0) {
        <p class="text-soft">
          {{ t().recipe.noIngredients }}
        </p>
      } @else {
        <ul class="divide-y divide-line">
          @for (ingredient of ingredients(); track ingredient.name + '-' + $index) {
            <li class="flex items-baseline justify-between gap-4 py-3">
              <span class="text-lg">{{ ingredient.name }}</span>
              <span class="shrink-0 text-lg font-medium">
                {{ formatQuantity(ingredient.quantityValue)
                }}{{ ingredient.unit ? ' ' + ingredient.unit : '' }}
              </span>
            </li>
          }
        </ul>
      }
    </section>
  `,
})
export class RecipeIngredients {
  protected readonly t = inject(I18nService).t;

  ingredients = input<IngredientDto[]>([]);

  protected formatQuantity(value: number): string {
    return new Intl.NumberFormat('en-US').format(value);
  }
}
