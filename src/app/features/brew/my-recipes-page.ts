import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserFacade } from '../../core/user/user.facade';
import { paged, Pager } from '../../layout/pager/pager';
import { MemberPhoto } from '../photos/member-photo';
import { MemberRecipesApiService } from './member-recipes-api.service';

/** The recipes that someone shared, and what happens to them. */
@Component({
  selector: 'app-my-recipes-page',
  imports: [RouterLink, MemberPhoto, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="max-w-2xl pb-10 pt-2 sm:pt-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="page-title">{{ t().myRecipes.title }}</h1>
        <a [routerLink]="i18n.link('/brew/new')" class="btn-primary">{{ t().brew.title }}</a>
      </div>

      @if (recipes.error() || userFacade.status() === 'error') {
        <p role="alert" class="problem">{{ t().myRecipes.failed }}</p>
        <button
          type="button"
          class="btn-outline mt-3"
          (click)="userFacade.status() === 'error' ? userFacade.loadProfile() : recipes.reload()"
        >
          {{ t().search.retry }}
        </button>
      } @else if (!recipes.hasValue()) {
        <p class="mt-6 text-soft">{{ t().settings.loading }}</p>
      } @else {
        <ul class="mt-6">
          @for (recipe of list.items(); track recipe.id) {
            <li class="flex items-start gap-4 border-t border-line py-4">
              @if (recipe.thumbnailUrl; as photo) {
                <app-member-photo class="h-24 w-20 shrink-0" [url]="photo" alt="" />
              }
              <div class="min-w-0 flex-1 [overflow-wrap:anywhere]">
                <h2 class="text-2xl font-medium leading-tight tracking-[-0.03em]">
                  {{ recipe.title }}
                </h2>
                <p class="text-soft">
                  {{ t().recipe.category[recipe.category] }} ·
                  {{ t().myRecipes.status[recipe.status] }}
                </p>
                @if (recipe.rejectionReason) {
                  <p class="mt-1">{{ t().brew.reason(recipe.rejectionReason) }}</p>
                }
                <p class="flex gap-5">
                  @if (recipe.status === 'Live') {
                    <a [routerLink]="[i18n.link('/r'), recipe.id]" class="text-link"
                      >{{ t().myRecipes.view }}<span class="sr-only">: {{ recipe.title }}</span></a
                    >
                  }
                  <a [routerLink]="[i18n.link('/brew'), recipe.id, 'edit']" class="text-link"
                    >{{ t().recipe.edit }}<span class="sr-only">: {{ recipe.title }}</span></a
                  >
                </p>
              </div>
            </li>
          } @empty {
            <li class="text-lg">{{ t().myRecipes.none }}</li>
          }
        </ul>
        <app-pager [page]="list.page()" [size]="list.size" [total]="list.total()" />
      }
    </div>
  `,
})
export class MyRecipesPage {
  private readonly api = inject(MemberRecipesApiService);
  protected readonly userFacade = inject(UserFacade);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  protected readonly recipes = rxResource({
    // Waits for the profile, so the first visit has one to look recipes up by.
    params: () => this.userFacade.profile()?.id,
    stream: () => this.api.getOwn(),
  });
  protected readonly list = paged(
    computed(() => (this.recipes.hasValue() ? this.recipes.value() : [])),
    10,
  );
}
