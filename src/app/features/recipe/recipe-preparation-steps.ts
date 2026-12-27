import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { StepDto } from '../../contracts/recipe-detail.dto';

@Component({
  selector: 'app-recipe-preparation-steps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
  },
  template: `
    <section class="space-y-4" aria-labelledby="recipe-steps-heading">
      <div class="space-y-1">
        <h2 id="recipe-steps-heading" class="section-title">{{ t().recipe.steps }}</h2>
      </div>

      @if (steps().length === 0) {
        <p class="text-soft">
          {{ t().recipe.noSteps }}
        </p>
      } @else {
        <ol class="space-y-7">
          @for (step of steps(); track step.order + '-' + $index) {
            <li>
              <div class="flex items-start gap-5">
                <span
                  class="w-9 shrink-0 text-right text-[2.5rem] font-medium leading-[0.85] tracking-tight tabular-nums text-ink"
                >
                  {{ step.order }}
                </span>
                <p class="max-w-xl text-lg leading-relaxed">{{ step.instruction }}</p>
              </div>
            </li>
          }
        </ol>
      }
    </section>
  `,
})
export class RecipePreparationSteps {
  protected readonly t = inject(I18nService).t;

  steps = input<StepDto[]>([]);
}
