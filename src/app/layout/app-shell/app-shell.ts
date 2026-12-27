import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { IsActiveMatchOptions, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { environment } from '../../../environments/environment';
import { I18nService } from '../../core/i18n/i18n.service';
import { CupsFacade } from '../../features/cups/cups.facade';
import { AppHeader } from '../app-header/app-header';
import { DrinkRow } from '../drink-row/drink-row';
import { LogoMark } from '../logo/logo';

@Component({
  selector: 'app-app-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, AppHeader, DrinkRow, LogoMark],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-shell.html',
})
export class AppShell {
  /** Here from the start, to move cups from before signing in into the account. */
  private readonly cups = inject(CupsFacade);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly appVersion = environment.appVersion;
  protected readonly openDataUrl = `${environment.apiBaseUrl.replace(/\/+$/, '')}/places/open-data`;

  /** The phone navigation. */
  protected readonly tabMatch: IsActiveMatchOptions = {
    paths: 'exact',
    queryParams: 'ignored',
    fragment: 'ignored',
    matrixParams: 'ignored',
  };
  protected readonly tabs = computed(() => {
    const labels = this.t().nav;
    return [
      { path: this.i18n.link('/'), label: labels.find },
      { path: this.i18n.link('/recipes'), label: labels.recipes },
      { path: this.i18n.link('/my-list'), label: labels.myList },
      { path: this.i18n.link('/log'), label: labels.log, isMain: true },
    ];
  });

  protected skipToContent(event: Event, main: HTMLElement): void {
    event.preventDefault();
    main.focus();
  }
}
