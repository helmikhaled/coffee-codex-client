import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { GuideAnswer } from './drink-guides';

/** Questions about a drink, each with a short answer. */
@Component({
  selector: 'app-drink-guide',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block pb-16' },
  template: `
    <section
      class="border-t border-line pt-10 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)] lg:gap-11"
      aria-labelledby="guide"
    >
      <h2 id="guide" class="mb-7 text-3xl font-medium leading-none tracking-[-0.035em]">
        {{ t().drink.guide(name()) }}
      </h2>
      <div class="grid gap-x-11 gap-y-7 md:grid-cols-2">
        @for (item of answers(); track item.question) {
          <div>
            <h3 class="font-semibold">{{ item.question }}</h3>
            <p class="mt-1.5 text-soft">{{ item.answer }}</p>
          </div>
        }
      </div>
    </section>
  `,
})
export class DrinkGuide {
  protected readonly t = inject(I18nService).t;
  readonly name = input.required<string>();
  readonly answers = input.required<readonly GuideAnswer[]>();
}
