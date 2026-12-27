import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { BrewSpecsDto } from '../../contracts/recipe-detail.dto';

interface RecipeSpecItem {
  label: string;
  value: string;
}

@Component({
  selector: 'app-recipe-brew-specs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
  },
  template: `
    <section aria-labelledby="recipe-brew-specs-heading">
      <div class="sr-only">
        <h2 id="recipe-brew-specs-heading">
          {{ t().recipe.specs }}
        </h2>
      </div>

      <div class="flex flex-wrap gap-x-7 gap-y-4">
        @for (spec of specItems(); track spec.label) {
          <div class="flex flex-col-reverse">
            <p class="text-soft">{{ spec.label }}</p>
            <p class="text-3xl font-medium leading-tight tracking-[-0.03em]">{{ spec.value }}</p>
          </div>
        }
      </div>
    </section>
  `,
})
export class RecipeBrewSpecs {
  protected readonly t = inject(I18nService).t;

  brewSpecs = input.required<BrewSpecsDto>();

  readonly specItems = computed<RecipeSpecItem[]>(() => {
    const specs = this.brewSpecs();
    const labels = this.t().recipe;
    const items: RecipeSpecItem[] = [];

    if (specs.coffeeDoseInGrams !== null) {
      items.push({ label: labels.dose, value: `${this.formatNumber(specs.coffeeDoseInGrams)} g` });
    }

    if (specs.coffeeYieldInGrams !== null) {
      items.push({
        label: labels.yield,
        value: `${this.formatNumber(specs.coffeeYieldInGrams)} g`,
      });
    }

    if (specs.milkInMl) {
      items.push({ label: labels.milk, value: `${this.formatNumber(specs.milkInMl)} ml` });
    }

    if (specs.cupSizeInMl) {
      items.push({ label: labels.cupSize, value: `${this.formatNumber(specs.cupSizeInMl)} ml` });
    }

    items.push({ label: labels.level, value: labels.difficulty[specs.difficulty] });
    items.push({ label: labels.time, value: `${this.formatNumber(specs.timeInMinutes)} min` });

    return items;
  });

  private formatNumber(value: number): string {
    return new Intl.NumberFormat('en-US').format(value);
  }
}
