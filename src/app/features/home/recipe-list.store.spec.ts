import { TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';
import { vi } from 'vitest';
import { PagedResponseDto } from '../../contracts/paged-response.dto';
import { RecipeListQueryDto } from '../../contracts/recipe-list-query.dto';
import { RecipeCategory, RecipeSummaryDto } from '../../contracts/recipe-summary.dto';
import { RecipeListApiService } from './recipe-list-api.service';
import { RecipeListStore } from './recipe-list.store';

describe('RecipeListStore', () => {
  let store: RecipeListStore;
  let api: { getRecipes: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    api = { getRecipes: vi.fn() };

    TestBed.configureTestingModule({
      providers: [RecipeListStore, { provide: RecipeListApiService, useValue: api }],
    });

    store = TestBed.inject(RecipeListStore);
  });

  it('should apply category filter by reloading page 1 and replacing recipes', async () => {
    api.getRecipes.mockImplementation(
      (filters: RecipeListQueryDto) => {
        if (filters.category === 'Modern') {
          return of(createPagedResponse(1, 1, [createRecipeSummary('modern-iced', 'Modern Iced', 'Modern')]));
        }

        return of(createPagedResponse(1, 1, [createRecipeSummary('classic-latte', 'Classic Latte', 'Classic')]));
      },
    );

    await store.loadInitial();
    expect(store.recipes().map((recipe) => recipe.id)).toEqual(['classic-latte']);

    await store.applyCategoryFilter('Modern');

    expect(api.getRecipes.mock.calls.at(-1)?.[0]).toEqual({
      page: 1,
      pageSize: 8,
      category: 'Modern',
      tag: undefined,
      search: undefined,
    });
    expect(store.selectedCategory()).toBe('Modern');
    expect(store.page()).toBe(1);
    expect(store.recipes().map((recipe) => recipe.id)).toEqual(['modern-iced']);
  });

  it('should clear filters and reload the unfiltered first page', async () => {
    api.getRecipes.mockImplementation(
      (filters: RecipeListQueryDto) => {
        if (filters.tag === 'matcha') {
          return of(createPagedResponse(1, 1, [createRecipeSummary('dirty-matcha', 'Dirty Matcha', 'Modern')]));
        }

        return of(createPagedResponse(1, 1, [createRecipeSummary('orange-americano', 'Orange Americano', 'Citrus')]));
      },
    );

    await store.loadInitial();
    await store.applyTagFilter('matcha');

    expect(store.selectedTag()).toBe('matcha');
    expect(store.recipes().map((recipe) => recipe.id)).toEqual(['dirty-matcha']);

    await store.clearFilters();

    expect(store.selectedTag()).toBeNull();
    expect(store.selectedCategory()).toBeNull();
    expect(api.getRecipes.mock.calls.at(-1)?.[0]).toEqual({
      page: 1,
      pageSize: 8,
      category: undefined,
      tag: undefined,
      search: undefined,
    });
    expect(store.recipes().map((recipe) => recipe.id)).toEqual(['orange-americano']);
  });

  it('should go to a page with the same filters, and back to the first one for a new filter', async () => {
    api.getRecipes.mockImplementation((query: RecipeListQueryDto) =>
      of(createPagedResponse(query.page, 3, [createRecipeSummary(`page-${query.page}`, 'Latte', 'Modern')])),
    );
    await store.syncQuery('Modern', null, null, 2);
    await store.loadInitial();
    expect(api.getRecipes.mock.calls.at(-1)?.[0]).toMatchObject({ page: 2, category: 'Modern' });

    const loading = store.syncQuery('Modern', null, null, 3);
    expect(store.hasRecipes()).toBe(true);
    await loading;
    expect(store.recipes().map((recipe) => recipe.id)).toEqual(['page-3']);
    expect(store.page()).toBe(3);

    await store.applyTagFilter('matcha');
    expect(api.getRecipes.mock.calls.at(-1)?.[0]).toMatchObject({ page: 1, tag: 'matcha' });
    expect(store.page()).toBe(1);
  });

  it('should show the last page when the address asks for one past the end', async () => {
    api.getRecipes.mockImplementation((query: RecipeListQueryDto) =>
      of(createPagedResponse(query.page, 2, query.page > 2 ? [] : [createRecipeSummary('last', 'Latte', 'Modern')])),
    );
    await store.syncQuery(null, null, null, 9);
    await store.loadInitial();

    expect(store.page()).toBe(2);
    expect(store.recipes().length).toBe(1);
  });

  it('should prevent duplicate concurrent filter reloads', async () => {
    const pendingResponse = new Subject<PagedResponseDto<RecipeSummaryDto>>();

    api.getRecipes.mockImplementation(
      (filters: RecipeListQueryDto) => {
        if (filters.category === 'Modern') {
          return pendingResponse.asObservable();
        }

        return of(createPagedResponse(1, 1, [createRecipeSummary('classic-latte', 'Classic Latte', 'Classic')]));
      },
    );

    await store.loadInitial();

    const firstApply = store.applyCategoryFilter('Modern');
    const secondApply = store.applyCategoryFilter('Modern');

    expect(api.getRecipes.mock.calls.length).toBe(2);

    pendingResponse.next(createPagedResponse(1, 1, [createRecipeSummary('modern-filter', 'Modern Filter', 'Modern')]));
    pendingResponse.complete();

    await firstApply;
    await secondApply;

    expect(store.selectedCategory()).toBe('Modern');
    expect(store.recipes().map((recipe) => recipe.id)).toEqual(['modern-filter']);
  });

  it('should apply search by reloading page 1 and replacing recipes', async () => {
    api.getRecipes.mockImplementation(
      (query: RecipeListQueryDto) => {
        if (query.search === 'matcha') {
          return of(createPagedResponse(1, 1, [createRecipeSummary('dirty-matcha', 'Dirty Matcha', 'Modern')]));
        }

        return of(createPagedResponse(1, 1, [createRecipeSummary('orange-americano', 'Orange Americano', 'Citrus')]));
      },
    );

    await store.loadInitial();
    expect(store.recipes().map((recipe) => recipe.id)).toEqual(['orange-americano']);

    await store.applySearch('  matcha  ');

    expect(api.getRecipes.mock.calls.at(-1)?.[0]).toEqual({
      page: 1,
      pageSize: 8,
      category: undefined,
      tag: undefined,
      search: 'matcha',
    });
    expect(store.searchTerm()).toBe('matcha');
    expect(store.page()).toBe(1);
    expect(store.recipes().map((recipe) => recipe.id)).toEqual(['dirty-matcha']);
  });

  it('should clear search and keep active filters while reloading page 1', async () => {
    api.getRecipes.mockImplementation(
      (query: RecipeListQueryDto) => {
        if (query.category === 'Modern' && query.search === 'matcha') {
          return of(createPagedResponse(1, 1, [createRecipeSummary('dirty-matcha', 'Dirty Matcha', 'Modern')]));
        }

        if (query.category === 'Modern') {
          return of(createPagedResponse(1, 1, [createRecipeSummary('modern-cortado', 'Modern Cortado', 'Modern')]));
        }

        return of(createPagedResponse(1, 1, [createRecipeSummary('classic-latte', 'Classic Latte', 'Classic')]));
      },
    );

    await store.loadInitial();
    await store.applyCategoryFilter('Modern');
    await store.applySearch('matcha');

    expect(store.searchTerm()).toBe('matcha');
    expect(store.selectedCategory()).toBe('Modern');
    expect(store.recipes().map((recipe) => recipe.id)).toEqual(['dirty-matcha']);

    await store.clearSearch();

    expect(store.searchTerm()).toBeNull();
    expect(store.selectedCategory()).toBe('Modern');
    expect(api.getRecipes.mock.calls.at(-1)?.[0]).toEqual({
      page: 1,
      pageSize: 8,
      category: 'Modern',
      tag: undefined,
      search: undefined,
    });
    expect(store.recipes().map((recipe) => recipe.id)).toEqual(['modern-cortado']);
  });

  it('should avoid duplicate reload when applying an unchanged normalized search', async () => {
    api.getRecipes.mockImplementation(
      (query: RecipeListQueryDto) => {
        if (query.search === 'matcha') {
          return of(createPagedResponse(1, 1, [createRecipeSummary('dirty-matcha', 'Dirty Matcha', 'Modern')]));
        }

        return of(createPagedResponse(1, 1, [createRecipeSummary('classic-latte', 'Classic Latte', 'Classic')]));
      },
    );

    await store.loadInitial();
    const callsBeforeSearch = api.getRecipes.mock.calls.length;

    await store.applySearch('matcha');
    const callsAfterFirstSearch = api.getRecipes.mock.calls.length;
    await store.applySearch('  matcha  ');

    expect(callsAfterFirstSearch).toBe(callsBeforeSearch + 1);
    expect(api.getRecipes.mock.calls.length).toBe(callsAfterFirstSearch);
    expect(store.searchTerm()).toBe('matcha');
  });
});

function createRecipeSummary(id: string, title: string, category: RecipeCategory): RecipeSummaryDto {
  return {
    id,
    slug: id,
    title,
    category,
    thumbnailUrl: `https://images.example.com/${id}.jpg`,
    brewCount: 1200,
    authorName: 'Coffee Codex',
    difficulty: 'Beginner',
    timeInMinutes: null,
    drink: null,
    drinks: [],
    rating: null,
    raters: 0,
  };
}

function createPagedResponse(
  page: number,
  totalPages: number,
  items: RecipeSummaryDto[],
): PagedResponseDto<RecipeSummaryDto> {
  return {
    items,
    page,
    pageSize: 8,
    totalCount: totalPages * 8,
    totalPages,
  };
}
