import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthFacade } from '../../core/auth/auth.facade';
import { I18nService } from '../../core/i18n/i18n.service';
import { ThemeToggle } from '../../shared/theme-toggle/theme-toggle';
import { UserMenu } from '../user-menu/user-menu';
import { Logo } from '../logo/logo';

@Component({
  selector: 'app-app-header',
  imports: [Logo, RouterLink, RouterLinkActive, ThemeToggle, UserMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app-header.html',
})
export class AppHeader {
  private readonly authFacade = inject(AuthFacade);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  protected readonly isAuthLoading = this.authFacade.isLoading;
  protected readonly isAuthenticated = this.authFacade.isAuthenticated;
  protected readonly canStartLogin = this.authFacade.canStartLogin;

  protected readonly pages = computed(() => {
    const labels = this.t().nav;
    return [
      { path: this.i18n.link('/'), label: labels.find },
      { path: this.i18n.link('/recipes'), label: labels.recipes },
      { path: this.i18n.link('/my-list'), label: labels.myList },
    ];
  });

  protected signIn(): void {
    void this.authFacade.login();
  }
}
