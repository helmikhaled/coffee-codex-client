import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ReportDecision, ReportedItemDto } from '../../contracts/reports.dto';
import { en } from '../../core/i18n/messages.en';
import { paged, Pager } from '../../layout/pager/pager';
import { ReportsApiService } from '../reports/reports-api.service';

/** What members reported, for moderators. */
@Component({
  selector: 'app-reports-page',
  imports: [DatePipe, RouterLink, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="max-w-2xl">
      <h2 class="section-title">Reports</h2>
      <p class="mt-2 text-soft">
        A recipe hides itself once 3 people have reported it. A cafe never does. Nobody is told who
        reported what, and you cannot see it either.
      </p>
      <p role="status" class="mt-3 min-h-6 font-semibold">{{ message() }}</p>

      @if (reports.error()) {
        <p role="alert" class="problem">The reports could not be loaded.</p>
        <button type="button" class="btn-outline mt-3" (click)="reports.reload()">Try again</button>
      } @else if (reports.hasValue()) {
        <ul class="mt-3">
          @for (item of list.items(); track item.targetId) {
            <li class="border-t border-line py-6 [overflow-wrap:anywhere]">
              <h3 class="text-2xl font-medium tracking-[-0.03em]">{{ item.name }}</h3>
              <p class="text-soft">
                {{ item.target === 'Recipe' ? 'Recipe by ' + item.detail : 'Cafe in ' + item.detail
                }}{{ item.isHidden ? ', hidden for now' : '' }}
              </p>
              <ul class="mt-3 grid gap-2">
                @for (report of item.reports; track $index) {
                  <li>
                    <span class="font-semibold">{{ reasons[report.reason] }}</span>
                    <span class="text-soft"> {{ report.createdAt | date: 'd MMM' }}</span>
                    @if (report.note) {
                      <span class="block">{{ report.note }}</span>
                    }
                  </li>
                }
              </ul>
              @if (item.target === 'Recipe') {
                <a
                  [routerLink]="
                    item.isHidden ? ['/brew', item.targetId, 'edit'] : ['/r', item.targetId]
                  "
                  class="text-link"
                  >Open the recipe</a
                >
              } @else {
                <a routerLink="/search" [queryParams]="{ q: item.name }" class="text-link"
                  >Find it in search</a
                >
              }

              @if (rejectingId() === item.targetId) {
                <label class="field-label mt-3 block">
                  What should the author fix?
                  <input
                    #box
                    type="text"
                    maxlength="300"
                    class="field"
                    (input)="reason.set(box.value.trim())"
                  />
                </label>
                <div class="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    class="btn-primary"
                    [disabled]="isSaving() || !reason()"
                    (click)="decide(item, 'TakeDown', reason())"
                  >
                    Take down and send reason
                  </button>
                  <button type="button" class="btn-outline" (click)="rejectingId.set(null)">
                    Cancel
                  </button>
                </div>
              } @else {
                <div class="mt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    class="btn-primary"
                    [disabled]="isSaving()"
                    (click)="decide(item, 'Keep')"
                  >
                    Nothing wrong, keep it
                  </button>
                  @if (item.target === 'Recipe') {
                    <button
                      type="button"
                      class="btn-outline"
                      [disabled]="isSaving()"
                      (click)="reason.set(''); rejectingId.set(item.targetId)"
                    >
                      Take down
                    </button>
                  } @else {
                    <button
                      type="button"
                      class="btn-outline"
                      [disabled]="isSaving()"
                      (click)="decide(item, 'Closed')"
                    >
                      It has closed
                    </button>
                    <button
                      type="button"
                      class="btn-outline"
                      [disabled]="isSaving()"
                      (click)="decide(item, 'TakeDown')"
                    >
                      Take off the list
                    </button>
                  }
                </div>
              }
            </li>
          } @empty {
            <li>Nothing is waiting.</li>
          }
        </ul>
        <app-pager [page]="list.page()" [size]="list.size" [total]="list.total()" />
      } @else {
        <p>Loading…</p>
      }
    </div>
  `,
})
export class ReportsPage {
  private readonly api = inject(ReportsApiService);
  protected readonly reasons = en.report.reason;

  protected readonly reports = rxResource({ stream: () => this.api.getOpen() });
  protected readonly list = paged(
    computed(() => (this.reports.hasValue() ? this.reports.value() : [])),
    10,
  );
  protected readonly rejectingId = signal<string | null>(null);
  protected readonly reason = signal('');
  protected readonly isSaving = signal(false);
  protected readonly message = signal('');

  protected async decide(
    item: ReportedItemDto,
    decision: ReportDecision,
    reason: string | null = null,
  ): Promise<void> {
    this.isSaving.set(true);
    this.message.set('');
    try {
      await firstValueFrom(this.api.decide(item, decision, reason));
      const result =
        decision === 'Keep'
          ? 'stays'
          : decision === 'Closed'
            ? 'is marked as closed'
            : 'is taken down';
      this.message.set(`${item.name} ${result}.`);
    } catch (error) {
      const isDone = error instanceof HttpErrorResponse && error.status === 409;
      this.message.set(
        isDone ? 'Someone else has already decided.' : 'It was not saved. Please try again.',
      );
    } finally {
      this.rejectingId.set(null);
      this.isSaving.set(false);
      this.reports.reload();
    }
  }
}
