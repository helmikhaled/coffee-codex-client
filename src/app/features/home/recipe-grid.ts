import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RecipeSummaryDto } from '../../contracts/recipe-summary.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { RecipeCard } from './recipe-card';

@Component({
  selector: 'app-recipe-grid',
  imports: [RecipeCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
  },
  template: `
    <div class="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 lg:grid-cols-4">
      @for (recipe of recipes(); track recipe.id) {
        <app-recipe-card [recipe]="recipe" [recipeLink]="linkRecipes() ? [i18n.link('/r'), recipe.id] : null" />
      }
    </div>
  `,
})
export class RecipeGrid {
  protected readonly i18n = inject(I18nService);
  recipes = input.required<RecipeSummaryDto[]>();
  linkRecipes = input(false);
}
