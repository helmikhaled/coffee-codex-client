import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { describePage } from '../../core/page/describe-page';
import { AreaPick } from './area-pick';
import { DrinkAnswer } from './drink-answer';
import { DrinkGlass } from './drink-glass';
import { DrinkPick } from './drink-pick';
import { GlassSteps } from './glass-steps';
import { DrinkStore } from './drink.store';
import { LatestCups } from './latest-cups';
import { WhereService } from './where.service';

const drinkKey = 'coffee-codex-drink';
const firstDrink = 'dirty-latte';

/** One question, "Where's the best cortado near Bangsar?", and its answer. */
@Component({
  selector: 'app-find-page',
  imports: [RouterLink, AreaPick, DrinkAnswer, DrinkGlass, DrinkPick, GlassSteps, LatestCups],
  providers: [DrinkStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block text-[1.0625rem] leading-[1.45]' },
  template: `
    @let question = t().find.question;
    <section class="lg:grid lg:min-h-[calc(100dvh-6.5rem)] lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:grid-rows-[auto_1fr] lg:gap-x-14">
      <h1 class="question relative z-10 lg:pt-6">
        {{ question.start }}<app-drink-pick [slug]="store.found()?.drink?.slug ?? slug()" [label]="label()" (chosen)="choose($event)" />{{ where.choice() ? question.near : question.in }}<app-area-pick />{{ question.end }}
      </h1>
      <div class="relative my-1.5 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
        <app-drink-glass
          class="h-[clamp(16rem,38vh,20.5rem)] lg:h-[min(74vh,40rem)]"
        [look]="store.look()"
        [name]="label()"
        (swiped)="swipe($event)"
      />
        <app-glass-steps (stepped)="swipe($event)" />
      </div>
      <app-drink-answer class="block lg:max-w-xl lg:py-8" [found]="store.found()" [hasFailed]="!!store.places.error()" (retry)="store.places.reload()" />
    </section>

    <section class="grid gap-14 py-16 empty:hidden lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:py-24">
      @if (store.found()?.recipes?.[0]; as recipe) {
        <a [routerLink]="i18n.link('/drinks/' + slug())" [queryParams]="{ show: 'make' }" class="group grid gap-5 sm:grid-cols-[minmax(0,19rem)_minmax(0,1fr)] sm:items-end sm:gap-8">
          @if (recipe.thumbnailUrl) {
            <img [src]="recipe.thumbnailUrl" alt="" class="photo" loading="lazy" />
          }
          <span>
            <span class="heading block">{{ t().find.orMake(label(), recipe.timeInMinutes) }}</span>
            <span class="text-link group-hover:decoration-2">{{ t().find.seeRecipe }}</span>
          </span>
        </a>
      }
      <app-latest-cups class="block empty:hidden" />
    </section>
  `,
})
export class FindPage {
  protected readonly store = inject(DrinkStore);
  protected readonly where = inject(WhereService);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  private readonly storage = inject(DOCUMENT).defaultView?.localStorage;
  /** The last drink someone looked for is remembered on this device. */
  protected readonly slug = signal(this.storage?.getItem(drinkKey) || firstDrink);
  protected readonly label = computed(() => {
    const drink = this.store.found()?.drink;
    return this.i18n.drinkName(drink?.name ?? this.slug().replaceAll('-', ' '));
  });

  constructor() {
    describePage(() => ({ path: '/', ...this.t().page.home }));
    effect(() => this.store.slug.set(this.slug()));
    // The remembered drink may have left the list.
    effect(() => {
      const error = this.store.places.error();
      if (error instanceof HttpErrorResponse && error.status === 404 && this.slug() !== firstDrink) {
        this.choose(firstDrink);
      }
    });
  }

  protected choose(slug: string): void {
    this.storage?.setItem(drinkKey, slug);
    this.slug.set(slug);
  }

  protected swipe(step: 1 | -1): void {
    const slug = this.store.neighbour(step);
    if (slug) {
      this.choose(slug);
    }
  }
}
