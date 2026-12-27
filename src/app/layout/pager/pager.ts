import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  Signal,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { I18nService } from '../../core/i18n/i18n.service';

/** The page that the address asks for, such as `?page=2`. */
export function askedPage(param = 'page'): Signal<number> {
  return toSignal(
    inject(ActivatedRoute).queryParamMap.pipe(map((params) => toPage(params.get(param)))),
    { initialValue: 1 },
  );
}

export function toPage(value: string | null): number {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

/** Cuts a list that is already here into pages. A page past the end shows the last one. */
export function paged<T>(all: () => readonly T[], size: number, param = 'page') {
  const asked = askedPage(param);
  const page = computed(() => Math.min(asked(), Math.max(1, Math.ceil(all().length / size))));
  return {
    page,
    size,
    param,
    total: computed(() => all().length),
    items: computed(() => all().slice((page() - 1) * size, page() * size)),
  };
}

/** Links to the pages of a list. The page is in the address, so Back and a shared link lead to it. */
@Component({
  selector: 'app-pager',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block empty:hidden' },
  template: `
    @if (pages() > 1) {
      <nav
        [attr.aria-label]="t().pager.label"
        class="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-line pt-5 sm:justify-between"
      >
        <p class="text-soft tabular-nums">{{ range() }}</p>
        <div class="flex items-center">
          @if (page() > 1) {
            <a
              [routerLink]="[]"
              [queryParams]="to(page() - 1)"
              queryParamsHandling="merge"
              [attr.aria-label]="t().pager.previous"
              [class]="slot + 'hover:bg-ink/10'"
              >←</a
            >
          } @else {
            <span aria-hidden="true" [class]="slot + 'opacity-30'">←</span>
          }
          @for (item of slots(); track item) {
            @if (item < 0) {
              <span aria-hidden="true" [class]="slot">…</span>
            } @else {
              <a
                [routerLink]="[]"
                [queryParams]="to(item)"
                queryParamsHandling="merge"
                [attr.aria-label]="t().pager.page(item)"
                [attr.aria-current]="item === page() ? 'page' : null"
                [class]="slot + (item === page() ? 'bg-ink text-page' : 'hover:bg-ink/10')"
                >{{ item }}</a
              >
            }
          }
          @if (page() < pages()) {
            <a
              [routerLink]="[]"
              [queryParams]="to(page() + 1)"
              queryParamsHandling="merge"
              [attr.aria-label]="t().pager.next"
              [class]="slot + 'hover:bg-ink/10'"
              >→</a
            >
          } @else {
            <span aria-hidden="true" [class]="slot + 'opacity-30'">→</span>
          }
        </div>
      </nav>
    }
  `,
})
export class Pager {
  protected readonly t = inject(I18nService).t;

  readonly page = input.required<number>();
  readonly size = input.required<number>();
  readonly total = input.required<number>();
  /** Its name in the address, for a page with two lists. */
  readonly param = input('page');

  protected readonly slot =
    'grid h-11 w-10 place-items-center rounded-full font-semibold tabular-nums sm:w-11 ';
  protected readonly pages = computed(() => Math.ceil(this.total() / this.size()));
  protected readonly range = computed(() => {
    const start = (this.page() - 1) * this.size();
    return this.t().pager.range(
      start + 1,
      Math.min(start + this.size(), this.total()),
      this.total(),
    );
  });

  /** At most 5, which fits the smallest phone. A gap is a number below zero. */
  protected readonly slots = computed(() => {
    const [page, last] = [this.page(), this.pages()];
    if (last <= 5) {
      return Array.from({ length: last }, (_, index) => index + 1);
    }
    if (page <= 3) {
      return [1, 2, 3, -1, last];
    }
    return page >= last - 2 ? [1, -1, last - 2, last - 1, last] : [1, -1, page, -2, last];
  });

  constructor() {
    const { defaultView } = inject(DOCUMENT);
    let shown: number | null = null;
    // A new page starts at its top, also when it took a moment to load.
    effect(() => {
      const page = this.page();
      if (shown !== null && shown !== page && this.param() === 'page') {
        defaultView?.scrollTo({ top: 0 });
      }
      shown = page;
    });
  }

  protected to(page: number): Record<string, number | null> {
    return { [this.param()]: page > 1 ? page : null };
  }
}
