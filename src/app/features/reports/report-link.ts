import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ReportReason, ReportTarget } from '../../contracts/reports.dto';
import { AuthFacade } from '../../core/auth/auth.facade';
import { I18nService } from '../../core/i18n/i18n.service';
import { ReportsApiService } from './reports-api.service';

const reasons: Record<ReportTarget, readonly ReportReason[]> = {
  Recipe: ['Unsafe', 'Copied', 'WrongDetails', 'Offensive', 'Other'],
  Place: ['Closed', 'Duplicate', 'WrongDetails', 'Offensive', 'Other'],
};

/** Tells the moderators that something is wrong with a recipe or place. */
@Component({
  selector: 'app-report-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (state() === 'sent') {
      <p role="status" class="flex min-h-11 items-center font-normal">{{ t().report.thanks }}</p>
    } @else {
      <button
        type="button"
        class="min-h-11 font-semibold underline underline-offset-4"
        [attr.aria-expanded]="isOpen()"
        (click)="toggle()"
      >
        {{ t().report.title }}<span class="sr-only">: {{ name() }}</span>
      </button>
    }
    @if (isOpen()) {
      <form
        class="w-full max-w-xl border-l-[3px] border-ink py-1 pl-4 font-normal"
        (submit)="$event.preventDefault(); send(noteField.value)"
      >
        <fieldset>
          <legend class="field-label">{{ t().report.what }}</legend>
          <div class="mt-2 flex flex-wrap gap-2">
            @for (option of options(); track option) {
              <button
                type="button"
                class="chip"
                [attr.aria-pressed]="reason() === option"
                (click)="reason.set(option)"
              >
                {{ t().report.reason[option] }}
              </button>
            }
          </div>
        </fieldset>
        <label class="field-label mt-4 block">
          {{ t().report.note }}
          <input #noteField type="text" maxlength="300" autocomplete="off" class="field" />
        </label>
        <div class="mt-4 flex flex-wrap gap-3">
          <button type="submit" class="btn-primary" [disabled]="!reason() || state() === 'sending'">
            {{ t().report.send }}
          </button>
          <button type="button" class="btn-outline" (click)="isOpen.set(false)">
            {{ t().report.cancel }}
          </button>
        </div>
        @if (state() === 'failed' || state() === 'limit') {
          <p role="alert" class="problem">
            {{ state() === 'limit' ? t().report.limit : t().report.failed }}
          </p>
        }
        <p class="mt-3 text-soft">{{ t().report.help }}</p>
      </form>
    }
  `,
})
export class ReportLink {
  private readonly api = inject(ReportsApiService);
  private readonly auth = inject(AuthFacade);
  protected readonly t = inject(I18nService).t;

  readonly target = input.required<ReportTarget>();
  readonly targetId = input.required<string>();
  readonly name = input.required<string>();

  protected readonly options = computed(() => reasons[this.target()]);
  protected readonly isOpen = signal(false);
  protected readonly reason = signal<ReportReason | null>(null);
  protected readonly state = signal<'idle' | 'sending' | 'sent' | 'failed' | 'limit'>('idle');

  protected toggle(): void {
    if (this.auth.isAuthenticated()) {
      this.isOpen.update((isOpen) => !isOpen);
    } else {
      void this.auth.login();
    }
  }

  protected async send(note: string): Promise<void> {
    const reason = this.reason();
    if (!reason) {
      return;
    }

    this.state.set('sending');
    try {
      await firstValueFrom(
        this.api.send({ target: this.target(), targetId: this.targetId(), reason, note }),
      );
      this.state.set('sent');
      this.isOpen.set(false);
    } catch (error) {
      this.state.set(
        error instanceof HttpErrorResponse && error.status === 429 ? 'limit' : 'failed',
      );
    }
  }
}
