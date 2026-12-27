import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';

/** Buttons to the drink before and after, at both sides of the glass they are placed over. */
@Component({
  selector: 'app-glass-steps',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'pointer-events-none absolute inset-x-0 bottom-4 flex justify-between' },
  template: `
    @for (step of steps; track step) {
      <button
        type="button"
        class="pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full border-[1.5px] border-ink hover:bg-ink hover:text-page"
        [attr.aria-label]="step < 0 ? t().find.previousDrink : t().find.nextDrink"
        (click)="stepped.emit(step)"
      >
        <svg
          viewBox="0 0 24 24"
          class="h-5 w-5"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path [attr.d]="step < 0 ? 'M14.500 6 8.500 12l6 6' : 'M9.500 6l6 6-6 6'" />
        </svg>
      </button>
    }
  `,
})
export class GlassSteps {
  protected readonly t = inject(I18nService).t;
  protected readonly steps = [-1, 1] as const;
  readonly stepped = output<1 | -1>();
}
