import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { CupsFacade } from './cups.facade';

/** Asks what the person paid for a cup that they just logged. */
@Component({
  selector: 'app-price-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (saved(); as price) {
      <p role="status" class="flex items-center gap-3">
        <span>{{ t().price.saved(i18n.price(price)) }}</span>
        <button type="button" class="min-h-11 font-semibold underline" (click)="saved.set(null)">
          {{ t().log.change }}
        </button>
      </p>
    } @else {
      <form (submit)="$event.preventDefault(); save(priceField.value)">
        <label class="field-label" for="cup-price">{{ t().price.title }}</label>
        <div class="mt-1 flex items-center gap-2">
          <span aria-hidden="true">RM</span>
          <input
            #priceField
            id="cup-price"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            maxlength="7"
            class="field !mt-0 max-w-28"
            aria-describedby="cup-price-help"
            [attr.aria-invalid]="problem() === 'invalid'"
          />
          <button type="submit" class="btn-outline" [disabled]="isSaving()">
            {{ t().price.save }}
          </button>
        </div>
        @if (problem(); as kind) {
          <p role="alert" class="problem">{{ t().price[kind] }}</p>
        }
        <p id="cup-price-help" class="mt-2 text-soft">{{ t().price.help }}</p>
      </form>
    }
  `,
})
export class PriceForm {
  private readonly cups = inject(CupsFacade);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  readonly cupId = input.required<string>();

  protected readonly saved = signal<number | null>(null);
  protected readonly isSaving = signal(false);
  protected readonly problem = signal<'invalid' | 'failed' | null>(null);

  protected async save(text: string): Promise<void> {
    // Some phone keyboards only offer a comma.
    const typed = text.trim().replace(',', '.');
    const price = /^\d+(\.\d{1,2})?$/.test(typed) ? Number(typed) : NaN;
    if (!(price >= 0.5 && price <= 200)) {
      this.problem.set('invalid');
      return;
    }

    this.isSaving.set(true);
    this.problem.set(null);
    try {
      await this.cups.setPrice(this.cupId(), price);
      this.saved.set(price);
    } catch {
      this.problem.set('failed');
    } finally {
      this.isSaving.set(false);
    }
  }
}
