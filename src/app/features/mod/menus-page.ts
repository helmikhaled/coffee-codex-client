import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, firstValueFrom, map, of } from 'rxjs';
import { DrinkCategory } from '../../contracts/cups.dto';
import { MenuDto } from '../../contracts/menus.dto';
import { PlaceSummaryDto } from '../../contracts/search-results.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { paged, Pager } from '../../layout/pager/pager';
import { CupsApiService } from '../cups/cups-api.service';
import { CatalogApiService } from '../search/catalog-api.service';
import { MenusApiService } from './menus-api.service';

const groups: [DrinkCategory, string][] = [
  ['EspressoMilk', 'Coffee with milk'],
  ['Black', 'Black coffee'],
  ['Kopitiam', 'Kopitiam'],
  ['Matcha', 'Matcha'],
  ['Tea', 'Tea'],
  ['Other', 'Other'],
];

/** Moderators tick the drinks on the menu of a chain or a cafe. */
@Component({
  selector: 'app-menus-page',
  imports: [Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="max-w-2xl">
      <h2 class="section-title">Menus</h2>
      <p class="mt-2">
        Tick the drinks that you saw on a menu, at the counter or on the chain's own page. One menu
        counts for every outlet of a chain. A menu only says that a drink is there. It never changes
        a rating.
      </p>
      <p role="status" class="mt-3 min-h-6 font-semibold">{{ message() }}</p>

      @if (editing(); as menu) {
        <form (submit)="$event.preventDefault(); save(menu)">
          <h3 class="section-title">{{ menu.name }}</h3>
          @if (menu.isChain) {
            <p class="text-soft">{{ menu.outlets }} cafes</p>
          }
          @if (drinks.error()) {
            <p role="alert" class="problem">The drinks could not be loaded.</p>
          }
          @for (group of drinkGroups(); track group.name) {
            <fieldset class="mt-6">
              <legend class="font-semibold">{{ group.name }}</legend>
              <div class="mt-2 grid gap-x-6 sm:grid-cols-2">
                @for (drink of group.drinks; track drink.id) {
                  <label class="flex min-h-11 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      class="h-5 w-5 accent-current"
                      [checked]="ticked().has(drink.id)"
                      (change)="toggle(drink.id)"
                    />
                    {{ drink.name }}
                  </label>
                }
              </div>
            </fieldset>
          }
          <label class="field-label mt-6 block">
            Link to the menu (optional)
            <input
              #link
              type="url"
              maxlength="500"
              pattern="https://.*"
              placeholder="https://"
              class="field"
              [value]="source()"
              (input)="source.set(link.value)"
            />
          </label>
          <div class="mt-5 flex flex-wrap gap-3">
            <button type="submit" class="btn-primary" [disabled]="isSaving() || !drinks.hasValue()">
              {{
                ticked().size
                  ? 'Save menu with ' + ticked().size + (ticked().size === 1 ? ' drink' : ' drinks')
                  : 'Save as unknown'
              }}
            </button>
            <button type="button" class="btn-outline" (click)="editing.set(null)">Cancel</button>
          </div>
        </form>
      } @else {
        <label class="field-label mt-2 block">
          A cafe that is not part of a chain
          <input
            #box
            type="search"
            maxlength="80"
            placeholder="Cafe name"
            class="field"
            [value]="query()"
            (input)="query.set(box.value)"
          />
        </label>
        <ul>
          @for (place of places.hasValue() ? places.value() : []; track place.id) {
            <li class="border-b border-line">
              <button
                type="button"
                class="min-h-11 w-full py-2 text-left"
                (click)="editPlace(place)"
              >
                <span class="font-semibold">{{ place.name }}</span>
                <span class="text-soft">{{ place.area }}</span>
              </button>
            </li>
          }
        </ul>

        @if (menus.error()) {
          <p role="alert" class="problem">The menus could not be loaded.</p>
          <button type="button" class="btn-outline mt-3" (click)="menus.reload()">Try again</button>
        } @else if (menus.hasValue()) {
          <h3 class="mt-8 text-xl font-semibold">Chains and known menus</h3>
          <ul class="mt-3">
            @for (menu of list.items(); track menu.id) {
              <li class="border-t border-line">
                <button
                  type="button"
                  class="flex min-h-14 w-full items-center justify-between gap-4 py-2 text-left"
                  (click)="edit(menu)"
                >
                  <span class="min-w-0"
                    ><span class="font-semibold">{{ menu.name }}</span>
                    @if (menu.isChain) {
                      <span class="text-soft"> {{ menu.outlets }} cafes</span>
                    }
                  </span>
                  <span class="shrink-0 text-right text-soft">{{
                    menu.checkedAt
                      ? menu.drinks.length +
                        (menu.drinks.length === 1 ? ' drink, ' : ' drinks, ') +
                        i18n.month(menu.checkedAt)
                      : 'Not known yet'
                  }}</span>
                </button>
              </li>
            }
          </ul>
          <app-pager [page]="list.page()" [size]="list.size" [total]="list.total()" />
        } @else {
          <p>Loading…</p>
        }
      }
    </div>
  `,
})
export class MenusPage {
  private readonly api = inject(MenusApiService);
  private readonly catalogApi = inject(CatalogApiService);
  private readonly cupsApi = inject(CupsApiService);
  protected readonly i18n = inject(I18nService);

  protected readonly menus = rxResource({ stream: () => this.api.getAll() });
  protected readonly list = paged(
    computed(() => (this.menus.hasValue() ? this.menus.value() : [])),
    15,
  );
  protected readonly drinks = rxResource({ stream: () => this.cupsApi.getDrinks() });
  protected readonly drinkGroups = computed(() => {
    const drinks = this.drinks.hasValue() ? this.drinks.value() : [];
    return groups.map(([category, name]) => ({
      name,
      drinks: drinks.filter((drink) => drink.category === category),
    }));
  });

  protected readonly query = signal('');
  private readonly settledQuery = toSignal(toObservable(this.query).pipe(debounceTime(250)), {
    initialValue: '',
  });
  protected readonly places = rxResource({
    params: () => this.settledQuery().trim(),
    stream: ({ params }) =>
      params
        ? this.catalogApi.search(params, '').pipe(map((found) => found.places.slice(0, 8)))
        : of([]),
  });

  protected readonly editing = signal<MenuDto | null>(null);
  protected readonly ticked = linkedSignal<ReadonlySet<string>>(
    () => new Set(this.editing()?.drinks),
  );
  protected readonly source = linkedSignal(() => this.editing()?.source ?? '');
  protected readonly isSaving = signal(false);
  protected readonly message = signal('');

  protected edit(menu: MenuDto): void {
    this.message.set('');
    this.editing.set(menu);
  }

  protected editPlace(place: PlaceSummaryDto): void {
    const known = this.menus.hasValue()
      ? this.menus.value().find((menu) => menu.id === place.id)
      : undefined;
    this.edit(
      known ?? {
        id: place.id,
        name: `${place.name}, ${place.area}`,
        isChain: false,
        outlets: 1,
        drinks: [],
        source: null,
        checkedAt: null,
      },
    );
  }

  protected toggle(id: string): void {
    this.ticked.update((ids) => {
      const next = new Set(ids);
      return next.delete(id) ? next : next.add(id);
    });
  }

  protected async save(menu: MenuDto): Promise<void> {
    this.isSaving.set(true);
    this.message.set('');
    try {
      await firstValueFrom(
        this.api.save(menu.id, {
          drinks: [...this.ticked()],
          source: this.source().trim() || null,
        }),
      );
      this.message.set(`The menu of ${menu.name} is saved.`);
      this.editing.set(null);
      this.query.set('');
      this.menus.reload();
    } catch {
      this.message.set('The menu was not saved. Check the link and try again.');
    } finally {
      this.isSaving.set(false);
    }
  }
}
