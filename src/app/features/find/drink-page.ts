import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { I18nService } from '../../core/i18n/i18n.service';
import { describePage, shorten } from '../../core/page/describe-page';
import { AreaPick } from './area-pick';
import { DrinkAnswer } from './drink-answer';
import { DrinkGlass } from './drink-glass';
import { DrinkGuide } from './drink-guide';
import { drinkGuides } from './drink-guides';
import { DrinkPick } from './drink-pick';
import { GlassSteps } from './glass-steps';
import { DrinkStore } from './drink.store';
import { ShareLink } from '../share/share-link';
import { nearMe, WhereService } from './where.service';

/** One drink: where to have it, and how to make it. */
@Component({
  selector: 'app-drink-page',
  imports: [RouterLink, AreaPick, DrinkAnswer, DrinkGlass, DrinkGuide, DrinkPick, GlassSteps, ShareLink],
  providers: [DrinkStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block text-[1.0625rem] leading-[1.45]' },
  template: `
    @if (isMissing()) {
      <h1 class="page-title pt-4">{{ t().drink.notFound }}</h1>
      <a [routerLink]="i18n.link('/')" class="btn-primary mt-5">{{ t().nav.find }}</a>
    } @else {
      <h1 class="text-[clamp(2.75rem,12.5vw,5.5rem)] font-medium leading-[1.02] tracking-[-0.035em] [text-wrap:balance] lg:text-center">
        <app-drink-pick class="!whitespace-normal" [slug]="store.found()?.drink?.slug ?? slug()" [label]="title()" (chosen)="open($event)" />
      </h1>
      @if (store.found()?.about; as about) {
        <p class="mt-2 text-soft lg:text-center">{{ about[i18n.locale()] }}</p>
      }
      <div class="pb-16 lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start lg:gap-11">
        <div class="relative mt-2 lg:col-start-2 lg:row-start-1">
        <app-drink-glass
          class="h-[21rem] lg:h-[min(66vh,35rem)]"
          [look]="store.look()"
          [name]="title()"
          [step]="step()"
          [hasMarks]="true"
          (swiped)="swipe($event)"
        />
        <app-glass-steps (stepped)="swipe($event)" />
      </div>

        <div class="mb-4 mt-3.5 grid grid-cols-2 border-b border-line lg:hidden" role="group" [attr.aria-label]="title()">
          <button type="button" class="segment" [attr.aria-pressed]="tab() === 'find'" (click)="tab.set('find')">{{ t().drink.find }}</button>
          <button type="button" class="segment" [attr.aria-pressed]="tab() === 'make'" (click)="tab.set('make')">{{ t().drink.makeIt }}</button>
        </div>

        <section class="lg:col-start-1 lg:row-start-1 lg:block" [class.hidden]="tab() !== 'find'" aria-labelledby="find-it">
          <h2 id="find-it" class="mb-5 text-3xl font-medium leading-none tracking-[-0.035em]">
            {{ capital(where.choice() ? t().find.bestNear : t().find.bestIn) }}<app-area-pick />
          </h2>
          @if (area(); as shared) {
            @if (where.mine() !== shared) {
              <button type="button" class="text-link -mt-3 mb-3" (click)="showMine()">{{ showMineText() }}</button>
            }
          }
          <app-drink-answer [found]="store.found()" [hasFailed]="!!store.places.error()" (retry)="store.places.reload()" />
          @if (store.found()) {
            <app-share-link class="mt-3 block" shared="drink" [path]="sharePath()" [name]="shareTitle()" />
          }
        </section>

        <section class="lg:col-start-3 lg:row-start-1 lg:block" [class.hidden]="tab() !== 'make'" aria-labelledby="make-it">
          @if (store.recipe.hasValue() && store.recipe.value(); as recipe) {
            <h2 id="make-it" class="mb-5 text-3xl font-medium leading-none tracking-[-0.035em]">{{ t().drink.makeItIn(recipe.brewSpecs.timeInMinutes) }}</h2>
            <ol>
              @for (item of recipe.steps; track $index) {
                <li>
                  <button
                    type="button"
                    class="grid w-full grid-cols-[2.125rem_minmax(0,1fr)] gap-1 border-t border-line py-3.5 text-left text-soft aria-[current=step]:text-ink"
                    [attr.aria-current]="$index === step() ? 'step' : null"
                    (click)="step.set($index)"
                  >
                    <span class="text-[1.55rem] font-medium leading-tight tracking-tight">{{ $index + 1 }}</span>
                    <span>{{ item.instruction }}</span>
                  </button>
                </li>
              }
            </ol>
            <ul class="border-t border-line py-3.5 font-semibold">
              @if (recipe.brewSpecs.coffeeDoseInGrams; as dose) {
                <li>{{ t().drink.dose(dose, recipe.brewSpecs.coffeeYieldInGrams) }}</li>
              }
              @for (item of recipe.ingredients; track $index) {
                <li>{{ item.name }}, {{ item.quantityValue }} {{ item.unit }}</li>
              }
            </ul>
            @if (recipe.rating) {
              <p class="border-t border-line py-3.5">{{ t().recipe.rated(i18n.score(recipe.rating), recipe.raters) }}</p>
            }
            <a [routerLink]="[i18n.link('/r'), recipe.id]" class="text-link">{{ t().find.seeRecipe }}</a>
            @for (other of store.found()?.recipes?.slice(1) ?? []; track other.id) {
              <a [routerLink]="[i18n.link('/r'), other.id]" class="text-link ml-5">{{ other.title }}</a>
            }
            @if (store.found()?.recipes?.[0]?.thumbnailUrl; as photo) {
              <img [src]="photo" [alt]="recipe.title" class="photo mt-6 max-w-[24rem]" loading="lazy" />
            }
          } @else if (store.found() && !store.recipe.isLoading()) {
            <h2 id="make-it" class="mb-5 text-3xl font-medium leading-none tracking-[-0.035em]">{{ t().drink.makeIt }}</h2>
            <p>{{ store.recipe.error() ? t().recipe.failed : t().drink.noRecipe }}</p>
            @if (!store.recipe.error()) {
              <a [routerLink]="i18n.link('/brew/new')" class="text-link">{{ t().brew.title }}</a>
            }
          }
        </section>
      </div>
      @if (guide(); as answers) {
        <app-drink-guide [name]="title()" [answers]="answers" />
      }
    }
  `,
})
export class DrinkPage {
  private readonly router = inject(Router);
  protected readonly store = inject(DrinkStore);
  protected readonly where = inject(WhereService);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  readonly slug = input.required<string>();
  /** The area of a link that someone shared. */
  readonly area = input<string>();
  /** The part to show first on a phone: "make", or else the cafes. */
  readonly show = input<string>();
  protected readonly tab = linkedSignal<'find' | 'make'>(() => (this.show() === 'make' ? 'make' : 'find'));
  /** The step that is poured, or null for the finished drink. */
  protected readonly step = linkedSignal<string, number | null>({ source: () => this.slug(), computation: () => null });
  protected readonly title = computed(() => this.capital(this.i18n.drinkName(this.store.found()?.drink.name ?? this.slug().replaceAll('-', ' '))));
  /** The guides are in English only for now. */
  protected readonly guide = computed(() => (this.i18n.locale() === 'en' ? drinkGuides[this.store.found()?.drink.slug ?? ''] : undefined));
  protected readonly isMissing = computed(() => {
    const error = this.store.places.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });

  /** The area to share. A position never leaves the device, so "near me" becomes the area of the closest cafe. */
  private readonly sharedArea = computed(() => {
    const choice = this.where.choice();
    const closest = () =>
      this.store.found()?.places.reduce((a, b) => ((b.distanceKm ?? Infinity) < (a.distanceKm ?? Infinity) ? b : a), this.store.found()!.places[0]);
    return choice === nearMe ? (this.where.areaSlug(closest()?.place.area) ?? '') : choice;
  });
  protected readonly sharePath = computed(() => {
    const area = this.sharedArea();
    return this.i18n.link(`/drinks/${this.store.found()?.drink.slug ?? this.slug()}${area ? `/near/${area}` : ''}`);
  });
  protected readonly shareTitle = computed(() => {
    const area = this.sharedArea();
    const name = this.where.areas.hasValue() ? this.where.areas.value().find((option) => option.slug === area)?.name : undefined;
    const t = this.t().find;
    return this.t().share.best(this.i18n.drinkName(this.store.found()?.drink.name ?? ''), name ? t.near + name : t.in + t.anywhere);
  });
  protected readonly showMineText = computed(() => {
    const mine = this.where.mine();
    const name = this.where.areas.hasValue() ? this.where.areas.value().find((option) => option.slug === mine)?.name : undefined;
    return this.t().share.showMine(this.t().find.near + (name ?? this.t().find.me));
  });

  constructor() {
    describePage(() => {
      const found = this.store.found();
      if (!found) {
        return this.isMissing() ? null : undefined;
      }

      const { slug, name } = found.drink;
      const locale = this.i18n.locale();
      const about = found.about?.[locale];
      return {
        path: `/drinks/${slug}`,
        title: this.t().page.drink(name),
        description: shorten(this.t().page.drinkHelp(about ? `${about.replace(/\.$/, '')}. ` : '')),
        image: { url: `${environment.apiBaseUrl.replace(/\/+$/, '')}/share/${locale}/drinks/${slug}/all.jpg`, width: 1200, height: 630 },
      };
    });
    effect(() => {
      const area = this.area();
      if (area) {
        untracked(() => this.where.visit(area));
      }
    });
    // Once another area is chosen, or for an area that we do not know, the address would be wrong.
    effect(() => {
      const [area, choice, areas] = [this.area(), this.where.choice(), this.where.areas];
      if (!area) {
        return;
      }

      const isUnknown = areas.hasValue() && !areas.value().some((option) => option.slug === area);
      if (isUnknown || choice !== area) {
        untracked(() => {
          if (isUnknown) {
            this.where.choose(this.where.mine());
          }
          void this.router.navigate([this.i18n.link(`/drinks/${this.slug()}`)], { queryParamsHandling: 'preserve', replaceUrl: true, scroll: 'manual' });
        });
      }
    });
    effect(() => this.store.slug.set(this.slug()));
  }

  protected showMine(): void {
    this.where.choose(this.where.mine() || nearMe);
  }

  protected capital(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  protected open(slug: string): void {
    void this.router.navigate([this.i18n.link(`/drinks/${slug}`)], { queryParamsHandling: 'preserve', scroll: 'manual' });
  }

  protected swipe(step: 1 | -1): void {
    const slug = this.store.neighbour(step);
    if (slug) {
      this.open(slug);
    }
  }
}
