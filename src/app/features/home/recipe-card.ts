import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RecipeSummaryDto } from '../../contracts/recipe-summary.dto';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-recipe-card',
  imports: [NgTemplateOutlet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block h-full',
  },
  template: `
    <ng-template #content>
      <div class="aspect-[4/5] overflow-hidden rounded-2xl bg-ink/5">
        @if (recipe().thumbnailUrl) {
          <img
            [src]="recipe().thumbnailUrl"
            [alt]="imageAlt()"
            class="photo-card h-full w-full object-cover transition-transform duration-300 motion-safe:group-hover:scale-105"
            loading="lazy"
            decoding="async"
          />
        } @else {
          <p class="flex h-full items-end p-4 text-soft">{{ t().home.noPhoto }}</p>
        }
      </div>
      <div class="pt-3">
        <div>
          <h2
            class="text-xl font-medium leading-tight tracking-[-0.02em] group-hover:underline sm:text-2xl sm:tracking-[-0.03em]"
          >
            {{ recipe().title }}
          </h2>
          <p class="mt-1 text-[0.9375rem] text-soft">{{ recipe().authorName }}</p>
        </div>
        <p class="mt-1 text-[0.9375rem] text-soft">
          @if (recipe().timeInMinutes; as minutes) {
            {{ minutes }} min ·
          }
          {{ t().recipe.difficulty[recipe().difficulty] }}
          @if (recipe().brewCount) {
            · {{ t().recipe.brews(recipe().brewCount) }}
          }
        </p>
      </div>
    </ng-template>
    @if (recipeLink(); as link) {
      <a [routerLink]="link" class="group block h-full">
        <ng-container [ngTemplateOutlet]="content" />
      </a>
    } @else {
      <article class="h-full">
        <ng-container [ngTemplateOutlet]="content" />
      </article>
    }
  `,
})
export class RecipeCard {
  protected readonly t = inject(I18nService).t;

  recipe = input.required<RecipeSummaryDto>();
  recipeLink = input<string | readonly (string | number)[] | null>(null);

  protected readonly imageAlt = computed(() => `${this.recipe().title} thumbnail`);
}
