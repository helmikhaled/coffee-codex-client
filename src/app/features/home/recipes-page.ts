import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { I18nService } from '../../core/i18n/i18n.service';
import { describePage } from '../../core/page/describe-page';
import { RecipeListApiService } from './recipe-list-api.service';
import {
  RECIPE_FILTER_CATEGORY_OPTIONS,
  RECIPE_FILTER_CATEGORY_VALUES,
  RECIPE_FILTER_TAG_OPTIONS,
  RECIPE_FILTER_TAG_VALUES,
} from './recipe-filter-options';
import { RecipeCategory } from '../../contracts/recipe-summary.dto';
import { RecipeFilters } from './recipe-filters';
import { RecipeGrid } from './recipe-grid';
import { RecipeListStore } from './recipe-list.store';
import { Pager, toPage } from '../../layout/pager/pager';

@Component({
  selector: 'app-recipes-page',
  imports: [RouterLink, RecipeGrid, RecipeFilters, Pager],
  providers: [RecipeListStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pb-12">
      <section class="space-y-7" aria-labelledby="recipe-library-heading">
        <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h1 id="recipe-library-heading" class="question">{{ t().home.library }}</h1>
          <div class="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              [routerLink]="i18n.link('/brew/new')"
              [class]="hasNoRecipes() ? 'btn-primary' : 'text-link'"
              >{{ t().brew.title }}</a
            >
            @if (!hasNoRecipes()) {
              <button
                type="button"
                class="btn-outline"
                [disabled]="isRandomLoading()"
                (click)="discoverRandomRecipe()"
              >
                {{ isRandomLoading() ? t().home.finding : t().home.surprise }}
              </button>
            }
          </div>
        </div>
        @if (randomFailed()) {
          <p role="alert" class="problem">{{ t().home.randomFailed }}</p>
        }

        @if (!hasNoRecipes()) {
          <app-recipe-filters
            [categoryOptions]="categoryOptions()"
            [tagOptions]="tagOptions()"
            [selectedCategory]="store.selectedCategory()"
            [selectedTag]="store.selectedTag()"
            (categoryChanged)="applyCategoryFilter($event)"
            (tagChanged)="applyTagFilter($event)"
            (clearRequested)="clearFilters()"
          />
        }

        @if (store.isInitialLoading() && !store.hasRecipes()) {
          <div class="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 lg:grid-cols-4">
            @for (skeleton of skeletonCards; track skeleton) {
              <div>
                <div class="aspect-[4/5] animate-pulse bg-ink/5"></div>
                <div class="space-y-3 pt-3">
                  <div class="h-3 w-24 animate-pulse rounded-full bg-ink/10"></div>
                  <div class="h-6 w-3/4 animate-pulse rounded-full bg-ink/10"></div>
                  <div class="h-4 w-1/2 animate-pulse rounded-full bg-ink/10"></div>
                </div>
              </div>
            }
          </div>
        } @else if (store.initialError()) {
          <div class="border-t border-line py-10">
            <h3 class="mt-3 section-title">{{ t().home.loadFailed }}</h3>
            <p class="mt-3 max-w-xl text-soft">{{ t().home.loadFailedHelp }}</p>
            <button type="button" class="btn-outline mt-6 min-w-40" (click)="retryInitial()">
              {{ t().home.tryAgain }}
            </button>
          </div>
        } @else if (store.isEmpty()) {
          <div class="border-t border-line py-10">
            <h3 class="mt-3 section-title">
              {{
                store.hasActiveSearch()
                  ? t().home.noneFound
                  : store.hasActiveFilters()
                    ? t().home.noneMatched
                    : t().home.empty
              }}
            </h3>
            <p class="mt-3 max-w-xl text-soft">
              {{
                store.hasActiveSearch()
                  ? t().home.noneFoundHelp
                  : store.hasActiveFilters()
                    ? t().home.noneMatchedHelp
                    : t().home.emptyHelp
              }}
            </p>
            @if (store.hasActiveSearch()) {
              <button type="button" class="btn-outline mt-6 min-w-40" (click)="clearSearch()">
                {{ t().home.clearSearch }}
              </button>
            } @else if (store.hasActiveFilters()) {
              <button type="button" class="btn-outline mt-6 min-w-40" (click)="clearFilters()">
                {{ t().home.clearFilters }}
              </button>
            }
          </div>
        } @else {
          <app-recipe-grid
            [recipes]="store.recipes()"
            [linkRecipes]="true"
            [class.opacity-50]="store.isInitialLoading()"
            [attr.aria-busy]="store.isInitialLoading()"
          />
          <app-pager
            class="pt-3"
            [page]="store.page()"
            [size]="store.pageSize"
            [total]="store.totalCount()"
          />
        }
      </section>
    </div>
  `,
})
export class RecipesPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recipeListApi = inject(RecipeListApiService);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly store = inject(RecipeListStore);
  protected readonly skeletonCards = [1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly categoryOptions = computed(() =>
    RECIPE_FILTER_CATEGORY_OPTIONS.map(({ value }) => ({
      value,
      label: this.t().recipe.category[value],
    })),
  );
  protected readonly tagOptions = computed(() =>
    RECIPE_FILTER_TAG_OPTIONS.map(({ value, label }) => ({
      value,
      label: this.t().home.tagNames[value] ?? label,
    })),
  );
  /** There is nothing to filter or to be surprised by. */
  protected readonly hasNoRecipes = computed(
    () => this.store.isEmpty() && !this.store.hasActiveSearch() && !this.store.hasActiveFilters(),
  );
  protected readonly isRandomLoading = signal(false);
  protected readonly randomFailed = signal(false);

  constructor() {
    describePage(() => ({ path: '/recipes', ...this.t().page.recipes }));
  }

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((queryParams) => {
      void this.syncListingQueryFromRoute(queryParams);
    });
  }

  protected async retryInitial(): Promise<void> {
    await this.store.retryInitial();
  }

  protected async applyCategoryFilter(category: RecipeCategory | null): Promise<void> {
    await this.store.applyCategoryFilter(category);
    await this.updateListingQueryParams(
      this.store.selectedCategory(),
      this.store.selectedTag(),
      this.store.searchTerm(),
    );
  }

  protected async applyTagFilter(tag: string | null): Promise<void> {
    await this.store.applyTagFilter(tag);
    await this.updateListingQueryParams(
      this.store.selectedCategory(),
      this.store.selectedTag(),
      this.store.searchTerm(),
    );
  }

  protected async clearFilters(): Promise<void> {
    await this.store.clearFilters();
    await this.updateListingQueryParams(null, null, this.store.searchTerm());
  }

  protected async clearSearch(): Promise<void> {
    await this.store.clearSearch();
    await this.updateListingQueryParams(
      this.store.selectedCategory(),
      this.store.selectedTag(),
      null,
    );
  }

  protected async discoverRandomRecipe(): Promise<void> {
    if (this.isRandomLoading()) {
      return;
    }

    this.randomFailed.set(false);
    this.isRandomLoading.set(true);

    try {
      const randomRecipe = await firstValueFrom(this.recipeListApi.getRandomRecipe());
      const recipeId = randomRecipe.id?.trim();
      if (!recipeId) {
        throw new Error('Random recipe response did not include a valid id.');
      }

      await this.router.navigate([this.i18n.link('/r'), recipeId]);
    } catch {
      this.randomFailed.set(true);
    } finally {
      this.isRandomLoading.set(false);
    }
  }

  private normalizeCategory(value: string | null): RecipeCategory | null {
    if (!value || !RECIPE_FILTER_CATEGORY_VALUES.has(value as RecipeCategory)) {
      return null;
    }

    return value as RecipeCategory;
  }

  private normalizeTag(value: string | null): string | null {
    const normalized = value?.trim().toLowerCase();
    if (!normalized || !RECIPE_FILTER_TAG_VALUES.has(normalized)) {
      return null;
    }

    return normalized;
  }

  private normalizeSearch(value: string | null): string | null {
    const normalized = value?.trim();
    return normalized ? normalized : null;
  }

  private async syncListingQueryFromRoute(queryParams: ParamMap): Promise<void> {
    const category = this.normalizeCategory(queryParams.get('category'));
    const tag = this.normalizeTag(queryParams.get('tag'));
    const search = this.normalizeSearch(queryParams.get('search'));

    await this.store.syncQuery(category, tag, search, toPage(queryParams.get('page')));

    if (!this.store.hasLoaded() && !this.store.isInitialLoading()) {
      await this.store.loadInitial();
    }
  }

  private async updateListingQueryParams(
    category: RecipeCategory | null,
    tag: string | null,
    search: string | null,
  ): Promise<void> {
    await this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        category: category ?? null,
        tag: tag ?? null,
        search: search ?? null,
      },
    });
  }
}
