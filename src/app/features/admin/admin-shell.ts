import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { UserFacade } from '../../core/user/user.facade';

/** Everything that moderators and admins look after, under one row of tabs. */
@Component({
  selector: 'app-admin-shell',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pb-10 pt-2 sm:pt-4">
      <h1 class="page-title">Admin</h1>
      <nav
        aria-label="Admin"
        class="-mx-4 mb-8 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div class="flex w-max min-w-full gap-5 border-b border-line">
          @for (page of pages(); track page.path) {
            <a
              #tab
              [routerLink]="page.path"
              routerLinkActive="!border-ink !text-ink"
              ariaCurrentWhenActive="page"
              class="flex min-h-12 items-center whitespace-nowrap border-b-[3px] border-transparent text-base font-semibold text-soft hover:text-ink"
              (isActiveChange)="$event && show(tab)"
              >{{ page.label }}</a
            >
          }
        </div>
      </nav>
      <router-outlet />
    </div>
  `,
})
export class AdminShell {
  private readonly userFacade = inject(UserFacade);

  protected readonly pages = computed(() => [
    { path: 'overview', label: 'Overview' },
    { path: 'recipes', label: 'Recipes' },
    { path: 'reports', label: 'Reports' },
    { path: 'new-accounts', label: 'New accounts' },
    { path: 'menus', label: 'Menus' },
    ...(this.userFacade.isAdmin()
      ? [
          { path: 'places', label: 'Cafes' },
          { path: 'users', label: 'People' },
        ]
      : []),
  ]);

  /** The row slides on a phone, so the open tab may be out of sight. */
  protected show(tab: HTMLElement): void {
    const row = tab.closest('nav');
    if (row) {
      row.scrollLeft = tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2;
    }
  }
}
