import { DecimalPipe, formatDate, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import {
  Attention,
  PlaceColumn,
  PlaceOverviewDto,
  RecipeColumn,
  RecipeOverviewDto,
} from '../../contracts/overview.dto';
import { Pager, toPage } from '../../layout/pager/pager';
import { googleMapsUrl } from '../search/google-maps-url';
import { OverviewApiService } from './overview-api.service';

interface Column<TKey> {
  key: TKey;
  label: string;
  /** Numbers, on the right. */
  isNumber?: boolean;
  /** Most or newest first when someone sorts by it. */
  isDescendingFirst?: boolean;
}

interface Row {
  id: string;
  name: string;
  /** A cafe opens on Google Maps, as it has no page here. */
  mapsUrl?: string;
  link?: string[];
  reasons: string[];
  /** The columns after the name. */
  cells: string[];
  /** The same on a phone, in two lines. */
  summary: string;
  dates: string;
}

const placeColumns: Column<PlaceColumn>[] = [
  { key: 'Name', label: 'Cafe' },
  { key: 'Area', label: 'Area' },
  { key: 'Drinks', label: 'On menu', isNumber: true, isDescendingFirst: true },
  { key: 'Cups', label: 'Cups', isNumber: true, isDescendingFirst: true },
  { key: 'Position', label: 'Position' },
  { key: 'Status', label: 'Status' },
  { key: 'Added', label: 'Added', isDescendingFirst: true },
  { key: 'Updated', label: 'Updated', isDescendingFirst: true },
];

const recipeColumns: Column<RecipeColumn>[] = [
  { key: 'Name', label: 'Recipe' },
  { key: 'Author', label: 'Author' },
  { key: 'Brews', label: 'Brews', isNumber: true, isDescendingFirst: true },
  { key: 'Status', label: 'Status' },
  { key: 'Added', label: 'Added', isDescendingFirst: true },
  { key: 'Updated', label: 'Updated', isDescendingFirst: true },
];

const reasons: Record<Attention, string> = {
  Reported: 'Reported',
  Hidden: 'Hidden',
  NoPosition: 'No position',
  OutsideKlangValley: 'Outside Klang Valley',
  MaybeTwice: 'Maybe listed twice',
  WaitsForApproval: 'Waits for approval',
  NewPictures: 'New pictures to approve',
  Changed: 'Changed by its author',
};

const placeStatuses: Record<PlaceOverviewDto['status'], string> = {
  Active: 'Open',
  Pending: 'Not confirmed',
  Closed: 'Closed',
  Hidden: 'Hidden',
};

const recipeStatuses: Record<RecipeOverviewDto['status'], string> = {
  Live: 'Live',
  Pending: 'Waiting',
  Rejected: 'Sent back',
  Hidden: 'Hidden',
};

/** Every cafe and recipe in two lists, to see what needs work. It changes nothing. */
@Component({
  selector: 'app-overview-page',
  imports: [DecimalPipe, NgTemplateOutlet, Pager, RouterLink],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './overview-page.html',
})
export class OverviewPage {
  private readonly api = inject(OverviewApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly pageSize = 20;
  protected readonly lists = [
    { label: 'Cafes', params: {}, isRecipes: false },
    { label: 'Recipes', params: { list: 'recipes' }, isRecipes: true },
  ];

  /** All of it is in the address, so Back and a shared link lead to the same rows. */
  protected readonly asked = toSignal(
    this.route.queryParamMap.pipe(
      map((params) => {
        const isRecipes = params.get('list') === 'recipes';
        const columns: Column<PlaceColumn | RecipeColumn>[] = isRecipes
          ? recipeColumns
          : placeColumns;
        const sort =
          columns.find((column) => column.key === params.get('sort')) ??
          columns.find((column) => column.key === 'Added')!;
        const order = params.get('order');
        return {
          isRecipes,
          columns,
          search: params.get('search') ?? '',
          sort: sort.key,
          descending: order ? order === 'desc' : !!sort.isDescendingFirst,
          attention: params.get('attention') === 'yes',
          page: toPage(params.get('page')),
        };
      }),
    ),
    { requireSync: true },
  );

  protected readonly found = rxResource({
    params: () => this.asked(),
    stream: ({ params: { isRecipes, columns, sort, ...rest } }) =>
      isRecipes
        ? this.api
            .getRecipes({ ...rest, sort: sort as RecipeColumn })
            .pipe(map((page) => ({ ...page, columns, items: page.items.map(toRecipeRow) })))
        : this.api
            .getPlaces({ ...rest, sort: sort as PlaceColumn })
            .pipe(map((page) => ({ ...page, columns, items: page.items.map(toPlaceRow) }))),
  });

  /** The rows from before stay while the next ones load, unless they are of the other list. */
  private readonly latest = linkedSignal<Found | undefined, Found | undefined>({
    source: () => (this.found.hasValue() ? this.found.value() : undefined),
    computation: (found, previous) => found ?? previous?.value,
  });
  protected readonly shown = computed(() => {
    const latest = this.latest();
    return latest?.columns === this.asked().columns ? latest : undefined;
  });

  protected search(term: string): void {
    this.go({ search: term.trim() || null });
  }

  protected toggleAttention(): void {
    this.go({ attention: this.asked().attention ? null : 'yes' });
  }

  protected sortBy(key: string): void {
    this.go(this.toSort(this.asked().columns.find((column) => column.key === key)!));
  }

  /** Sorting by the same column again turns it around. */
  protected toSort(column: Column<string>): Params {
    const { sort, descending } = this.asked();
    const isDescending = column.key === sort ? !descending : !!column.isDescendingFirst;
    return { sort: column.key, order: isDescending ? 'desc' : 'asc', page: null };
  }

  protected turnAround(): void {
    this.go({ order: this.asked().descending ? 'asc' : 'desc' });
  }

  private go(queryParams: Params): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: null, ...queryParams },
      queryParamsHandling: 'merge',
    });
  }
}

interface Found {
  items: Row[];
  columns: Column<PlaceColumn | RecipeColumn>[];
  page: number;
  totalCount: number;
  attentionCount: number;
}

function toPlaceRow(place: PlaceOverviewDto): Row {
  const status = placeStatuses[place.status];
  return {
    id: place.id,
    name: place.name,
    mapsUrl: googleMapsUrl(place),
    reasons: place.attention.map((reason) => reasons[reason]),
    cells: [
      place.area,
      String(place.drinks),
      String(place.cups),
      place.hasPosition ? 'Yes' : 'No',
      status,
      toDate(place.createdAt),
      toDate(place.updatedAt),
    ],
    summary: [
      place.area,
      place.drinks ? `${count(place.drinks, 'drink')} on the menu` : 'no menu yet',
      count(place.cups, 'cup'),
      ...(place.status === 'Active' ? [] : [status.toLowerCase()]),
    ].join(', '),
    dates: toDates(place),
  };
}

function toRecipeRow(recipe: RecipeOverviewDto): Row {
  const status = recipeStatuses[recipe.status];
  const author = recipe.author || 'Deleted account';
  return {
    id: recipe.id,
    name: recipe.name,
    // Only a live recipe has a page. Moderators see the others in the form.
    link: recipe.status === 'Live' ? ['/r', recipe.id] : ['/brew', recipe.id, 'edit'],
    reasons: recipe.attention.map((reason) => reasons[reason]),
    cells: [
      author,
      String(recipe.brews),
      status,
      toDate(recipe.createdAt),
      toDate(recipe.updatedAt),
    ],
    summary: [`By ${author}`, count(recipe.brews, 'brew'), status.toLowerCase()].join(', '),
    dates: toDates(recipe),
  };
}

function count(number: number, word: string): string {
  return `${number} ${word}${number === 1 ? '' : 's'}`;
}

function toDate(date: string): string {
  return formatDate(date, 'd MMM y', 'en-US');
}

function toDates({ createdAt, updatedAt }: { createdAt: string; updatedAt: string }): string {
  const [added, updated] = [toDate(createdAt), toDate(updatedAt)];
  return added === updated ? `Added ${added}` : `Added ${added}, updated ${updated}`;
}
