import { computed, inject, Injectable, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { DrinkPlacesDto } from '../../contracts/search-results.dto';
import { CupsApiService } from '../cups/cups-api.service';
import { RecipeListApiService } from '../home/recipe-list-api.service';
import { RecipeDetailApiService } from '../recipe/recipe-detail-api.service';
import { CatalogApiService } from '../search/catalog-api.service';
import { unlistedDrinks } from './drink-styles';
import { glassLook } from './glass-look';
import { tintPage } from './page-tint';
import { WhereService } from './where.service';

/** One drink: the cafes that serve it, its recipe, and how it looks. Give each page its own. */
@Injectable()
export class DrinkStore {
  private readonly catalogApi = inject(CatalogApiService);
  private readonly recipesApi = inject(RecipeDetailApiService);
  private readonly recipeListApi = inject(RecipeListApiService);
  private readonly cupsApi = inject(CupsApiService);
  private readonly whereService = inject(WhereService);

  readonly slug = signal<string | undefined>(undefined);
  readonly places = rxResource({
    params: () => {
      const slug = this.slug();
      return slug ? { slug, where: this.whereService.where() } : undefined;
    },
    stream: ({ params }) => this.catalogApi.findForDrink(params.slug, params.where),
  });
  /** Stays while the same drink loads for another area. */
  readonly found = linkedSignal<
    { slug?: string; value?: DrinkPlacesDto },
    DrinkPlacesDto | undefined
  >({
    source: () => ({
      slug: this.slug(),
      value: this.places.hasValue() ? this.places.value() : undefined,
    }),
    computation: ({ slug, value }, previous) =>
      value ?? (previous?.source.slug === slug ? previous?.value : undefined),
  });
  private readonly recipeId = computed(() => this.found()?.recipes[0]?.id);
  readonly recipe = rxResource({
    params: () => this.recipeId(),
    stream: ({ params }) => this.recipesApi.getRecipeById(params),
  });

  readonly look = computed(
    () => {
      const found = this.found();
      return !found || this.recipe.isLoading()
        ? null
        : glassLook(found.drink, this.recipe.hasValue() ? this.recipe.value() : null);
    },
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  private readonly recipes = rxResource({
    stream: () =>
      this.recipeListApi
        .getFirstPage(50)
        .pipe(
          map(({ items }) => [
            ...new Set(items.flatMap((recipe) => recipe.drinks.map((drink) => drink.slug))),
          ]),
        ),
  });
  private readonly drinks = rxResource({ stream: () => this.cupsApi.getDrinks() });
  /** The drinks to choose from, those with a recipe first. The one on the page is always among them. */
  readonly groups = computed(() => {
    const slug = this.slug();
    const drinks = (this.drinks.hasValue() ? this.drinks.value() : []).filter(
      (drink) => drink.slug === slug || !unlistedDrinks.includes(drink.slug),
    );
    const first = this.recipes.hasValue() ? this.recipes.value() : [];
    return [
      {
        name: 'withRecipe' as const,
        drinks: drinks.filter((drink) => first.includes(drink.slug)),
      },
      {
        name: 'moreDrinks' as const,
        drinks: drinks.filter((drink) => !first.includes(drink.slug)),
      },
    ].filter((group) => group.drinks.length);
  });

  constructor() {
    tintPage(this.slug);
  }

  /** The drink before or after this one in the list, which goes round. */
  neighbour(step: 1 | -1): string | undefined {
    const slugs = this.groups().flatMap((group) => group.drinks.map((drink) => drink.slug));
    const at = slugs.indexOf(this.slug() ?? '');
    return slugs.length ? slugs[at < 0 ? 0 : (at + step + slugs.length) % slugs.length] : undefined;
  }
}
