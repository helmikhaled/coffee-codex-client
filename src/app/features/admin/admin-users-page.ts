import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import { USER_ROLES, UserProfileDto, UserRole } from '../../contracts/user-profile.dto';
import { UserApiService } from '../../core/user/user-api.service';
import { UserFacade } from '../../core/user/user.facade';
import { Pager, toPage } from '../../layout/pager/pager';

@Component({
  selector: 'app-admin-users-page',
  imports: [Pager],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-users-page.html',
})
export class AdminUsersPage {
  private readonly userApi = inject(UserApiService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly userFacade = inject(UserFacade);

  protected readonly roles = USER_ROLES;
  protected readonly users = signal<UserProfileDto[] | null>(null);
  protected readonly pageSize = 20;
  protected readonly page = signal(1);
  protected readonly total = signal(0);
  protected readonly asked = toSignal(
    this.route.queryParamMap.pipe(
      map((params) => ({ search: params.get('search') ?? '', page: toPage(params.get('page')) })),
    ),
    { requireSync: true },
  );
  protected readonly loadFailed = signal(false);
  protected readonly message = signal('');
  protected readonly savingId = signal<string | null>(null);

  private latestSearch = 0;

  constructor() {
    effect(() => {
      const asked = this.asked();
      untracked(() => void this.load(asked));
    });
  }

  /** The search and the page are in the address, so Back returns to them. */
  protected search(term: string): void {
    const search = term.trim();
    if (search === this.asked().search && this.asked().page === 1) {
      void this.load(this.asked());
      return;
    }
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { search: search || null },
    });
  }

  private async load({ search, page }: { search: string; page: number }): Promise<void> {
    const searchNumber = ++this.latestSearch;
    this.loadFailed.set(false);
    this.message.set('');

    try {
      const found = await firstValueFrom(this.userApi.searchUsers(search, page, this.pageSize));
      if (searchNumber === this.latestSearch) {
        this.users.set(found.items);
        this.page.set(found.page);
        this.total.set(found.totalCount);
      }
    } catch {
      if (searchNumber === this.latestSearch) {
        this.loadFailed.set(true);
      }
    }
  }

  protected async changeRole(user: UserProfileDto, select: HTMLSelectElement): Promise<void> {
    const role = select.value as UserRole;
    this.savingId.set(user.id);
    this.message.set('');

    try {
      await firstValueFrom(this.userApi.changeRole(user.id, role));
      this.users.update(
        (users) => users?.map((item) => (item.id === user.id ? { ...item, role } : item)) ?? null,
      );
      this.message.set(`${user.displayName} is now: ${role}.`);
    } catch {
      select.value = user.role;
      this.message.set(`The role of ${user.displayName} was not changed. Please try again.`);
    } finally {
      this.savingId.set(null);
    }
  }
}
