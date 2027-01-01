import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CupDto, DrinkCategory } from '../../contracts/cups.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserFacade } from '../../core/user/user.facade';
import { DrinkGlass } from '../find/drink-glass';
import { paged, Pager } from '../../layout/pager/pager';
import { drinkSlug, glassLook } from '../find/glass-look';
import { tintPage } from '../find/page-tint';
import { CupPhoto } from './cup-photo';
import { CupsFacade } from './cups.facade';

type ListCategory = DrinkCategory | 'HomeBrew';
const categoryOf = (cup: CupDto): ListCategory => cup.drinkCategory ?? 'HomeBrew';

@Component({
  selector: 'app-my-list-page',
  imports: [RouterLink, CupPhoto, DrinkGlass, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-list-page.html',
})
export class MyListPage {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly facade = inject(CupsFacade);
  protected readonly userFacade = inject(UserFacade);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  /** Whether this person's scores count for others. */
  protected readonly standing = computed(() => this.userFacade.profile()?.standing);

  protected readonly cups = rxResource({
    params: () => this.facade.listKey(),
    stream: () => this.facade.list(),
  });
  protected readonly category = signal<ListCategory | null>(null);
  protected readonly categories = computed(() => [
    ...new Set((this.cups.hasValue() ? this.cups.value() : []).map(categoryOf)),
  ]);
  protected readonly orders = ['best', 'newest'] as const;
  protected readonly order = signal<(typeof this.orders)[number]>('best');
  private readonly found = computed(() => {
    const cups = this.cups.hasValue() ? this.cups.value() : [];
    const category = this.category();
    const found =
      category && this.categories().includes(category)
        ? cups.filter((cup) => categoryOf(cup) === category)
        : cups;
    return this.order() === 'best'
      ? found
      : [...found].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  });
  protected readonly list = paged(this.found, 10);

  /** The best cup pours at the top and colours the page. */
  protected readonly best = computed(() =>
    this.cups.hasValue() ? this.cups.value().find((cup) => drinkSlug(cup.drink)) : undefined,
  );
  protected readonly look = computed(
    () => {
      const [name, slug] = [this.best()?.drink ?? '', drinkSlug(this.best()?.drink ?? '')];
      return slug ? glassLook({ id: slug, slug, name }, null) : null;
    },
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  protected readonly confirmingId = signal<string | null>(null);
  protected readonly removeFailed = signal(false);

  constructor() {
    tintPage(() => drinkSlug(this.best()?.drink ?? ''));
  }

  protected choose(category: ListCategory | null): void {
    this.category.set(category);
    this.toFirstPage();
  }

  protected sortBy(order: (typeof this.orders)[number]): void {
    this.order.set(order);
    this.toFirstPage();
  }

  private toFirstPage(): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: null },
      queryParamsHandling: 'merge',
    });
  }

  protected quickNotes(cup: CupDto): string {
    return cup.quickNotes.map((note) => this.t().quickNote[note]).join(', ');
  }

  protected async remove(id: string): Promise<void> {
    this.confirmingId.set(null);
    this.removeFailed.set(false);
    try {
      await this.facade.remove(id);
      this.cups.reload();
    } catch {
      this.removeFailed.set(true);
    }
  }
}
