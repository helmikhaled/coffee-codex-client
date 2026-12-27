import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-add-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="mx-auto max-w-xl pb-10 pt-2 sm:pt-4">
      <h1 class="page-title">{{ t().add.title }}</h1>
      <div class="mt-8 border-b border-line">
        <a [routerLink]="i18n.link('/log')" class="choice">
          <span class="block">{{ t().nav.log }}</span>
          <span class="mt-1 block text-soft">{{ t().add.logHelp }}</span>
        </a>
        <a [routerLink]="i18n.link('/brew/new')" class="choice">
          <span class="block">{{ t().brew.title }}</span>
          <span class="mt-1 block text-soft">{{ t().add.recipeHelp }}</span>
        </a>
        <a [routerLink]="i18n.link('/add-place')" class="choice">
          <span class="block">{{ t().addPlace.title }}</span>
          <span class="mt-1 block text-soft">{{ t().add.placeHelp }}</span>
        </a>
      </div>
    </div>
  `,
})
export class AddPage {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
}
