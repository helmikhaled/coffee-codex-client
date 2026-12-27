import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { RecipeCategory } from '../../contracts/recipe-summary.dto';
import { RecipeFilterChipOption } from './recipe-filter-options';

@Component({
  selector: 'app-recipe-filters',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
  },
  template: `
    <section
      class="space-y-2"
      [attr.aria-label]="t().home.filters"
    >
      <div class="sm:flex sm:items-center sm:gap-3">
        <p class="mb-1 text-sm font-semibold sm:mb-0 sm:w-20 sm:shrink-0">{{ t().home.category }}</p>
        <div class="-mx-4 flex gap-2 overflow-x-auto -my-1 px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          @for (option of categoryOptions(); track option.value) {
            <button
              type="button"
              class="chip shrink-0"
              [attr.aria-pressed]="selectedCategory() === option.value"
              (click)="onCategoryToggle(option.value)"
            >
              {{ option.label }}
            </button>
          }
        </div>
      </div>

      <div class="sm:flex sm:items-center sm:gap-3">
        <p class="mb-1 text-sm font-semibold sm:mb-0 sm:w-20 sm:shrink-0">{{ t().home.tags }}</p>
        <div class="-mx-4 flex gap-2 overflow-x-auto -my-1 px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          @for (option of tagOptions(); track option.value) {
            <button
              type="button"
              class="chip shrink-0"
              [attr.aria-pressed]="selectedTag() === option.value"
              (click)="onTagToggle(option.value)"
            >
              {{ option.label }}
            </button>
          }
        </div>
      </div>

      @if (hasActiveFilters()) {
        <button
          type="button"
          class="text-link"
          (click)="clearRequested.emit()"
        >
          {{ t().home.clearFilters }}
        </button>
      }
    </section>
  `,
})
export class RecipeFilters {
  protected readonly t = inject(I18nService).t;
  categoryOptions = input<readonly RecipeFilterChipOption<RecipeCategory>[]>([]);
  tagOptions = input<readonly RecipeFilterChipOption[]>([]);
  selectedCategory = input<RecipeCategory | null>(null);
  selectedTag = input<string | null>(null);

  categoryChanged = output<RecipeCategory | null>();
  tagChanged = output<string | null>();
  clearRequested = output<void>();

  readonly hasActiveFilters = computed(() => !!this.selectedCategory() || !!this.selectedTag());

  onCategoryToggle(category: RecipeCategory): void {
    this.categoryChanged.emit(this.selectedCategory() === category ? null : category);
  }

  onTagToggle(tag: string): void {
    this.tagChanged.emit(this.selectedTag() === tag ? null : tag);
  }
}
