import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { I18nService } from '../../core/i18n/i18n.service';
import { describePage } from '../../core/page/describe-page';

/** For an address that leads nowhere. */
@Component({
  selector: 'app-missing-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1 class="page-title pt-4">{{ t().page.missing }}</h1>
    <p class="mt-3 text-soft">{{ t().page.missingHelp }}</p>
    <a [routerLink]="i18n.link('/')" class="btn-primary mt-6">{{ t().nav.find }}</a>
  `,
})
export class MissingPage {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  constructor() {
    describePage(() => null);
  }
}
