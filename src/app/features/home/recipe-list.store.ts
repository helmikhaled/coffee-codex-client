import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { PagedResponseDto } from '../../contracts/paged-response.dto';
import { RecipeListQueryDto } from '../../contracts/recipe-list-query.dto';
import {
  DifficultyLevel,
  RecipeCategory,
  RecipeSummaryDto,
} from '../../contracts/recipe-summary.dto';
import { RecipeListApiService } from './recipe-list-api.service';
import { publicPhotoUrl } from '../photos/photos.service';

@Injectable()
export class RecipeListStore {
  private readonly api = inject(RecipeListApiService);

  /** Two full rows on a wide screen. */
  readonly pageSize = 8;
  private requestVersion = 0;

  private readonly _recipes = signal<RecipeSummaryDto[]>([]);
  private readonly _page = signal(1);
  private readonly _totalCount = signal(0);
  private readonly _hasLoaded = signal(false);
  private readonly _isInitialLoading = signal(false);
  private readonly _initialError = signal<string | null>(null);
  private readonly _selectedCategory = signal<RecipeCategory | null>(null);
  private readonly _selectedTag = signal<string | null>(null);
  private readonly _searchTerm = signal<string | null>(null);

  readonly recipes = this._recipes.asReadonly();
  readonly page = this._page.asReadonly();
  readonly totalCount = this._totalCount.asReadonly();
  readonly hasLoaded = this._hasLoaded.asReadonly();
  readonly isInitialLoading = this._isInitialLoading.asReadonly();
  readonly initialError = this._initialError.asReadonly();
  readonly selectedCategory = this._selectedCategory.asReadonly();
  readonly selectedTag = this._selectedTag.asReadonly();
  readonly searchTerm = this._searchTerm.asReadonly();

  readonly hasRecipes = computed(() => this._recipes().length > 0);
  readonly isEmpty = computed(
    () =>
      this._hasLoaded() &&
      !this._isInitialLoading() &&
      !this._initialError() &&
      this._recipes().length === 0,
  );
  readonly hasActiveFilters = computed(() => !!this._selectedCategory() || !!this._selectedTag());
  readonly hasActiveSearch = computed(() => !!this._searchTerm());
  async loadInitial(force = false): Promise<void> {
    if (this._isInitialLoading() && !force) {
      return;
    }

    const requestVersion = ++this.requestVersion;
    this._isInitialLoading.set(true);
    this._initialError.set(null);

    try {
      const response = await firstValueFrom(
        this.api.getRecipes({
          page: this._page(),
          pageSize: this.pageSize,
          ...this.activeQuery(),
        }),
      );
      if (requestVersion !== this.requestVersion) {
        return;
      }

      const lastPage = Math.ceil(response.totalCount / this.pageSize);
      if (lastPage && this._page() > lastPage) {
        // An older link to a page that is no longer there.
        this._page.set(lastPage);
        await this.loadInitial(true);
        return;
      }

      this.applyResponse(response);
    } catch {
      if (requestVersion !== this.requestVersion) {
        return;
      }

      this._initialError.set('Unable to load recipes right now.');
      this._hasLoaded.set(true);
    } finally {
      if (requestVersion === this.requestVersion) {
        this._isInitialLoading.set(false);
      }
    }
  }

  async retryInitial(): Promise<void> {
    await this.loadInitial();
  }

  async applyCategoryFilter(category: RecipeCategory | null): Promise<void> {
    if (!this.setFilters(category, this._selectedTag())) {
      return;
    }

    await this.reloadForFilterChange();
  }

  async applyTagFilter(tag: string | null): Promise<void> {
    if (!this.setFilters(this._selectedCategory(), this.normalizeTag(tag))) {
      return;
    }

    await this.reloadForFilterChange();
  }

  async clearFilters(): Promise<void> {
    if (!this.setFilters(null, null)) {
      return;
    }

    await this.reloadForFilterChange();
  }

  async applySearch(searchTerm: string | null): Promise<void> {
    if (!this.setSearchTerm(this.normalizeSearch(searchTerm))) {
      return;
    }

    await this.reloadForFilterChange();
  }

  async clearSearch(): Promise<void> {
    if (!this.setSearchTerm(null)) {
      return;
    }

    await this.reloadForFilterChange();
  }

  async syncQuery(
    category: RecipeCategory | null,
    tag: string | null,
    searchTerm: string | null,
    page = 1,
  ): Promise<void> {
    const didUpdateFilters = this.setFilters(category, this.normalizeTag(tag));
    const didUpdateSearch = this.setSearchTerm(this.normalizeSearch(searchTerm));
    const didUpdatePage = this._page() !== page;
    const isStarted = this._hasLoaded() || this._isInitialLoading();

    if (isStarted && (didUpdateFilters || didUpdateSearch)) {
      await this.reloadForFilterChange(page);
    } else if (didUpdatePage) {
      this._page.set(page);
      if (isStarted) {
        // The recipes of the page before stay until the new ones are here.
        await this.loadInitial(true);
      }
    }
  }

  private applyResponse(response: PagedResponseDto<RecipeSummaryDto>): void {
    const normalizedItems = Array.isArray(response.items)
      ? response.items.map((item) => this.normalizeRecipe(item))
      : [];

    this._recipes.set(normalizedItems);
    this._totalCount.set(this.normalizeNumber(response.totalCount, normalizedItems.length));
    this._hasLoaded.set(true);
  }

  private async reloadForFilterChange(page = 1): Promise<void> {
    this.resetListingStateForNewQuery();
    this._page.set(page);
    await this.loadInitial(true);
  }

  private resetListingStateForNewQuery(): void {
    this._recipes.set([]);
    this._totalCount.set(0);
    this._hasLoaded.set(false);
  }

  private setFilters(category: RecipeCategory | null, tag: string | null): boolean {
    const normalizedCategory = this.normalizeFilterCategory(category);
    const normalizedTag = this.normalizeTag(tag);

    if (this._selectedCategory() === normalizedCategory && this._selectedTag() === normalizedTag) {
      return false;
    }

    this._selectedCategory.set(normalizedCategory);
    this._selectedTag.set(normalizedTag);
    return true;
  }

  private activeQuery(): Pick<RecipeListQueryDto, 'category' | 'tag' | 'search'> {
    return {
      category: this._selectedCategory() ?? undefined,
      tag: this._selectedTag() ?? undefined,
      search: this._searchTerm() ?? undefined,
    };
  }

  private normalizeFilterCategory(
    category: RecipeCategory | null | undefined,
  ): RecipeCategory | null {
    if (!category) {
      return null;
    }

    return this.normalizeCategory(category);
  }

  private normalizeTag(tag: string | null | undefined): string | null {
    const normalized = tag?.trim();
    return normalized ? normalized : null;
  }

  private normalizeSearch(searchTerm: string | null | undefined): string | null {
    const normalized = searchTerm?.trim();
    return normalized ? normalized : null;
  }

  private setSearchTerm(searchTerm: string | null): boolean {
    if (this._searchTerm() === searchTerm) {
      return false;
    }

    this._searchTerm.set(searchTerm);
    return true;
  }

  private normalizeNumber(value: unknown, fallback: number): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  private normalizeRecipe(recipe: RecipeSummaryDto): RecipeSummaryDto {
    const id = recipe.id || recipe.slug || 'recipe';
    const title = recipe.title?.trim() || 'Untitled Recipe';

    return {
      id,
      slug: recipe.slug?.trim() || id,
      title,
      category: this.normalizeCategory(recipe.category),
      thumbnailUrl: publicPhotoUrl(recipe.thumbnailUrl?.trim() || ''),
      brewCount: Number.isFinite(recipe.brewCount) ? recipe.brewCount : 0,
      authorName: recipe.authorName?.trim() || 'Coffee Codex',
      difficulty: this.normalizeDifficulty(recipe.difficulty),
      timeInMinutes: recipe.timeInMinutes ?? null,
      drink: recipe.drink ?? null,
      drinks: recipe.drinks ?? [],
      rating: recipe.rating ?? null,
      raters: recipe.raters ?? 0,
    };
  }

  private normalizeCategory(category: RecipeCategory | string): RecipeCategory {
    switch (category) {
      case 'Classic':
      case 'Modern':
      case 'Citrus':
      case 'Dessert':
      case 'Iced':
        return category;
      default:
        return 'Modern';
    }
  }

  private normalizeDifficulty(difficulty: DifficultyLevel | string): DifficultyLevel {
    switch (difficulty) {
      case 'Beginner':
      case 'Intermediate':
      case 'Advanced':
        return difficulty;
      default:
        return 'Beginner';
    }
  }
}
