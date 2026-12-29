import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  untracked,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { describePage, shorten } from '../../core/page/describe-page';
import { UserFacade } from '../../core/user/user.facade';
import { DrinkCafes } from '../find/drink-cafes';
import { tintPage } from '../find/page-tint';
import { ReportLink } from '../reports/report-link';
import { ShareLink } from '../share/share-link';
import { firstRecipeDrinks } from './first-recipes';
import { recipeData } from './recipe-data';
import { RecipeBrewSpecs } from './recipe-brew-specs';
import { RecipeHeroMedia } from './recipe-hero-media';
import { RecipeIngredients } from './recipe-ingredients';
import { RecipeMetadata } from './recipe-metadata';
import { RecipePreparationSteps } from './recipe-preparation-steps';
import { RecipeDetailStore } from './recipe-detail.store';

@Component({
  selector: 'app-recipe-page',
  imports: [
    RouterLink,
    DrinkCafes,
    RecipeHeroMedia,
    RecipeBrewSpecs,
    RecipeIngredients,
    RecipePreparationSteps,
    RecipeMetadata,
    ReportLink,
    ShareLink,
  ],
  providers: [RecipeDetailStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      @if (store.isLoading() && !store.recipe()) {
        <section class="space-y-6 py-5" aria-live="polite">
          <div class="h-3 w-24 animate-pulse rounded-full bg-ink/10"></div>
          <div class="h-10 w-3/4 animate-pulse rounded-full bg-ink/10"></div>
          <div class="h-5 w-full animate-pulse rounded-full bg-ink/10"></div>
          <div class="h-5 w-2/3 animate-pulse rounded-full bg-ink/10"></div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="aspect-square animate-pulse bg-ink/10 sm:aspect-[3/2]"></div>
            <div class="space-y-3">
              <div class="h-16 animate-pulse bg-ink/10"></div>
              <div class="h-16 animate-pulse bg-ink/10"></div>
              <div class="h-16 animate-pulse bg-ink/10"></div>
            </div>
          </div>
        </section>
      } @else if (store.notFound()) {
        <section class="py-10">
          <h1 class="mt-3 section-title">{{ t().recipe.notFound }}</h1>
          <p class="mt-3 max-w-xl text-soft">{{ t().recipe.notFoundHelp }}</p>
          <a [routerLink]="i18n.link('/recipes')" class="btn-primary mt-6">{{
            t().recipe.allRecipes
          }}</a>
        </section>
      } @else if (store.error()) {
        <section class="py-10">
          <h1 class="mt-3 section-title">{{ t().recipe.failed }}</h1>
          <p class="mt-3 max-w-xl text-soft">{{ t().recipe.failedHelp }}</p>
          <button type="button" class="btn-outline mt-6" (click)="retry()">
            {{ t().recipe.tryAgain }}
          </button>
        </section>
      } @else if (store.recipe(); as recipe) {
        <header>
          <div
            class="grid gap-x-14 lg:items-center lg:py-6"
            [class]="recipe.images.length ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]' : ''"
          >
            @if (recipe.images.length) {
              <app-recipe-hero-media
                class="lg:order-2"
                [images]="recipe.images"
                [title]="recipe.title"
              />
            }
            <div class="pb-8 pt-3 lg:p-0">
              <h1 class="question">
                {{ recipe.title }}
              </h1>
              <p class="mt-3 max-w-2xl text-lg leading-snug">{{ recipe.description }}</p>
              @if (recipe.tastesLike) {
                <p class="mt-2">{{ t().recipe.tastesLike(recipe.tastesLike) }}</p>
              }
              @if (recipe.remixOf; as original) {
                <p class="mt-2">
                  {{ t().recipe.remixOf }}
                  <a
                    [routerLink]="[i18n.link('/r'), original.id]"
                    class="font-semibold underline"
                    >{{ original.title }}</a
                  >
                </p>
              }
              <app-recipe-brew-specs class="mt-6" [brewSpecs]="recipe.brewSpecs" />
              <div class="mt-7 flex flex-wrap items-center gap-2.5">
                <a
                  [routerLink]="i18n.link('/log')"
                  [queryParams]="{ recipe: recipe.id }"
                  class="btn-primary"
                  >{{ t().recipe.iBrewedThis }}</a
                >
                @if (recipe.drink) {
                  <button
                    type="button"
                    class="btn-outline"
                    (click)="cafes()?.nativeElement?.scrollIntoView()"
                  >
                    {{ t().drink.findIt }}
                  </button>
                }
              </div>
              <div class="mt-1 flex flex-wrap items-center gap-x-5">
                <app-share-link shared="recipe" [path]="sharePath()" [name]="recipe.title" />
                <a
                  [routerLink]="i18n.link('/brew/new')"
                  [queryParams]="{ remix: recipe.id }"
                  class="text-link"
                  >{{ t().recipe.remix }}</a
                >
                @if (canEdit()) {
                  <a [routerLink]="[i18n.link('/brew'), recipe.id, 'edit']" class="text-link">{{
                    t().recipe.edit
                  }}</a>
                }
              </div>
              @if (recipe.rating) {
                <p class="mt-1 font-semibold">
                  {{ t().recipe.rated(i18n.score(recipe.rating), recipe.raters) }}
                </p>
              }
              @if (recipe.homeBrews || recipe.brewCount) {
                <p class="mt-1 text-sm">
                  {{
                    recipe.homeBrews
                      ? t().recipe.brewedAtHome(recipe.homeBrews)
                      : t().recipe.brewsBefore(recipe.brewCount)
                  }}
                </p>
              }
            </div>
          </div>
        </header>

        <div
          class="grid gap-x-12 gap-y-10 py-10 sm:py-14 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start"
        >
          <app-recipe-ingredients class="lg:sticky lg:top-24" [ingredients]="recipe.ingredients" />
          <app-recipe-preparation-steps [steps]="recipe.steps" />
        </div>

        @if (recipe.drink; as drink) {
          <app-drink-cafes #cafes class="border-t border-line pt-10" [drink]="drink" />
        }

        <app-recipe-metadata
          class="py-10"
          [author]="recipe.author"
          [category]="recipe.category"
          [tags]="recipe.tags"
        />
        <div class="pb-12">
          <app-report-link target="Recipe" [targetId]="recipe.id" [name]="recipe.title" />
        </div>
      }
    </div>
  `,
})
export class RecipePage {
  id = input('');
  protected readonly cafes = viewChild('cafes', { read: ElementRef<HTMLElement> });

  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly store = inject(RecipeDetailStore);
  private readonly user = inject(UserFacade);
  private readonly router = inject(Router);
  /** The API checks this again when saving. */
  protected readonly canEdit = computed(() => {
    const me = this.user.profile();
    return !!me && (this.user.isModerator() || this.store.recipe()?.ownerProfileId === me.id);
  });
  protected readonly sharePath = computed(() =>
    this.i18n.link(`/r/${encodeURIComponent(this.store.recipe()?.id ?? this.id())}`),
  );

  constructor() {
    describePage(() => {
      const recipe = this.store.recipe();
      if (!recipe) {
        return this.store.notFound() ? null : undefined;
      }

      return {
        path: `/r/${encodeURIComponent(recipe.id)}`,
        title: this.t().page.recipe(
          recipe.title,
          recipe.author.name,
          recipe.brewSpecs.timeInMinutes,
        ),
        description: shorten(recipe.description),
        image: recipe.images.length ? { url: recipe.images[0].url } : null,
        data: (address) => recipeData(recipe, address),
      };
    });
    // The background of our own photos, so that they have no edge.
    tintPage(() => '#efdbe6');
    effect(() => {
      const recipeId = this.id().trim();
      if (!recipeId) {
        return;
      }

      untracked(() => {
        void this.load(recipeId);
      });
    });
  }

  protected async retry(): Promise<void> {
    await this.store.retry();
  }

  private async load(recipeId: string): Promise<void> {
    await this.store.load(recipeId);
    const drink = firstRecipeDrinks[recipeId.toLowerCase()];
    if (drink && this.store.notFound() && this.id().trim() === recipeId) {
      await this.router.navigateByUrl(this.i18n.link(`/drinks/${drink}`), { replaceUrl: true });
    }
  }
}
