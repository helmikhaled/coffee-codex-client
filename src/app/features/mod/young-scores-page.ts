import { DatePipe, DecimalPipe, NgTemplateOutlet } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ScorerDto, YoungScoresDto } from '../../contracts/reports.dto';
import { paged, Pager } from '../../layout/pager/pager';

/** Scores that rest on new accounts, for moderators. */
@Component({
  selector: 'app-young-scores-page',
  imports: [DatePipe, DecimalPipe, NgTemplateOutlet, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="max-w-2xl">
      <h2 class="section-title">New accounts</h2>
      <p class="mt-2 text-soft">
        Drinks where most people behind the score joined in the past 48 hours. In the first weeks
        that is normal. Leave someone’s scores out only when they look made for one cafe. They keep
        their list, and it tells them that their scores do not count.
      </p>
      <p role="status" class="mt-3 min-h-6 font-semibold">{{ message() }}</p>

      @if (scores.error()) {
        <p role="alert" class="problem">The scores could not be loaded.</p>
        <button type="button" class="btn-outline mt-3" (click)="scores.reload()">Try again</button>
      } @else if (scores.hasValue()) {
        <ul class="mt-3">
          @for (score of list.items(); track score.placeId + score.drink) {
            <li class="border-t border-line py-6 [overflow-wrap:anywhere]">
              <h3 class="text-2xl font-medium tracking-[-0.03em]">
                {{ score.drink }} at {{ score.place }}
              </h3>
              <p class="text-soft">
                {{ score.area }} · {{ score.rating | number: '1.1-1' }} from
                {{ score.raters }} people, {{ score.people.length }} of them new
              </p>
              <ng-container
                [ngTemplateOutlet]="scorers"
                [ngTemplateOutletContext]="{ $implicit: score.people, isLeftOut: false }"
              />
            </li>
          } @empty {
            <li>No score rests on new accounts.</li>
          }
        </ul>
        <app-pager [page]="list.page()" [size]="list.size" [total]="list.total()" />
        @if (scores.value().leftOut.length) {
          <section class="mt-6 border-t border-line pt-6">
            <h3 class="section-title">Left out</h3>
            <ng-container
              [ngTemplateOutlet]="scorers"
              [ngTemplateOutletContext]="{ $implicit: leftOut.items(), isLeftOut: true }"
            />
            <app-pager
              class="mt-5"
              [page]="leftOut.page()"
              [size]="leftOut.size"
              [total]="leftOut.total()"
              [param]="leftOut.param"
            />
          </section>
        }
      } @else {
        <p>Loading…</p>
      }

      <ng-template #scorers let-people let-isLeftOut="isLeftOut">
        <ul class="mt-3 grid gap-3">
          @for (person of people; track person.id) {
            <li class="flex flex-wrap items-center justify-between gap-3">
              <span>
                <span class="font-semibold">{{ person.name }}</span>
                <span class="block text-soft"
                  >Joined {{ person.joinedAt | date: 'd MMM, h:mm a' }} · {{ person.cups }}
                  {{ person.cups === 1 ? 'cup' : 'cups' }}</span
                >
              </span>
              <button
                type="button"
                class="btn-outline"
                [disabled]="isSaving()"
                (click)="leaveOut(person, !isLeftOut)"
              >
                {{ isLeftOut ? 'Count again' : 'Leave out'
                }}<span class="sr-only">: {{ person.name }}</span>
              </button>
            </li>
          }
        </ul>
      </ng-template>
    </div>
  `,
})
export class YoungScoresPage {
  private readonly httpClient = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl.replace(/\/+$/, '')}/mod`;

  protected readonly scores = rxResource({
    stream: () => this.httpClient.get<YoungScoresDto>(`${this.baseUrl}/young-scores`),
  });
  protected readonly list = paged(
    computed(() => (this.scores.hasValue() ? this.scores.value().scores : [])),
    10,
  );
  protected readonly leftOut = paged(
    computed(() => (this.scores.hasValue() ? this.scores.value().leftOut : [])),
    10,
    'left-out',
  );
  protected readonly isSaving = signal(false);
  protected readonly message = signal('');

  protected async leaveOut(person: ScorerDto, isLeftOut: boolean): Promise<void> {
    this.isSaving.set(true);
    this.message.set('');
    try {
      await firstValueFrom(
        this.httpClient.put(`${this.baseUrl}/members/${person.id}/left-out`, { isLeftOut }),
      );
      // The ratings are worked out again a few seconds later.
      this.scores.update(
        (value) =>
          value && {
            scores: value.scores
              .map((score) => ({
                ...score,
                people: score.people.filter(({ id }) => id !== person.id),
              }))
              .filter((score) => score.people.length),
            leftOut: isLeftOut
              ? [person, ...value.leftOut]
              : value.leftOut.filter(({ id }) => id !== person.id),
          },
      );
      this.message.set(
        isLeftOut
          ? `${person.name}’s scores no longer count.`
          : `${person.name}’s scores count again.`,
      );
    } catch (error) {
      this.message.set(
        error instanceof HttpErrorResponse && error.status === 409
          ? 'Only an admin can change what a moderator may do.'
          : 'It was not saved. Please try again.',
      );
    } finally {
      this.isSaving.set(false);
    }
  }
}
