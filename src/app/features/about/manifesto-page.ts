import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { describePage, shorten } from '../../core/page/describe-page';
import { DrinkGlass } from '../find/drink-glass';
import { glassLook } from '../find/glass-look';
import { tintPage } from '../find/page-tint';
import { manifesto } from './manifesto';

const drink = { id: 'kopi', slug: 'kopi', name: 'Kopi' };

/** What Coffee Codex is for. */
@Component({
  selector: 'app-manifesto-page',
  imports: [RouterLink, DrinkGlass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let text = words();
    <article class="pb-16 pt-2 sm:pt-4">
      <header
        class="lg:grid lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:items-center lg:gap-14"
      >
        <div>
          <h1 class="question">{{ text.title }}</h1>
          @for (paragraph of text.intro; track $index) {
            <p class="mt-5 max-w-[38rem] text-xl leading-snug">{{ paragraph }}</p>
          }
        </div>
        <app-drink-glass
          class="mt-8 h-64 lg:mt-0 lg:h-[min(60vh,32rem)]"
          [look]="look"
          [name]="drink.name"
        />
      </header>

      <h2 class="heading mt-20">{{ text.beliefsTitle }}</h2>
      <ol class="mt-8 grid gap-x-14 lg:grid-cols-2">
        @for (belief of text.beliefs; track $index) {
          <li class="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3 border-t border-line py-6">
            <span class="text-[2rem] font-medium leading-none tracking-tight" aria-hidden="true">{{
              $index + 1
            }}</span>
            <div>
              <h3 class="text-2xl font-medium leading-tight tracking-[-0.03em]">{{ belief[0] }}</h3>
              <p class="mt-2 max-w-[34rem]">{{ belief[1] }}</p>
            </div>
          </li>
        }
      </ol>

      <h2 class="heading mt-16">{{ text.stepsTitle }}</h2>
      <ol class="mt-8 max-w-3xl">
        @for (step of text.steps; track $index) {
          <li class="border-t border-line py-4 sm:grid sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-6">
            <h3 class="text-2xl font-medium leading-tight tracking-[-0.03em]">{{ step[0] }}</h3>
            <p class="mt-1 sm:mt-0.5">{{ step[1] }}</p>
          </li>
        }
      </ol>
      <p class="mt-2 font-semibold">{{ text.again }}</p>

      <h2 class="heading mt-20">{{ text.promiseTitle }}</h2>
      <p class="mt-5 max-w-[38rem] text-xl leading-snug">{{ text.promise }}</p>

      <p class="question mt-16 flex flex-wrap gap-x-[0.3em]">
        <a
          [routerLink]="i18n.link('/')"
          class="decoration-[0.045em] underline-offset-[0.13em] hover:underline"
          >{{ text.find }}</a
        >
        <a
          [routerLink]="i18n.link('/recipes')"
          class="decoration-[0.045em] underline-offset-[0.13em] hover:underline"
          >{{ text.make }}</a
        >
        <a
          [routerLink]="i18n.link('/log')"
          class="decoration-[0.045em] underline-offset-[0.13em] hover:underline"
          >{{ text.rank }}</a
        >
      </p>
    </article>
  `,
})
export class ManifestoPage {
  protected readonly i18n = inject(I18nService);
  protected readonly words = computed(() => manifesto[this.i18n.locale()]);
  protected readonly drink = drink;
  protected readonly look = glassLook(drink, null);

  constructor() {
    describePage(() => ({
      path: '/manifesto',
      title: this.words().title,
      description: shorten(this.words().intro[1]),
    }));
    tintPage(() => drink.slug);
  }
}
