import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of, throwError } from 'rxjs';
import { UserProfileDto } from '../../contracts/user-profile.dto';
import { UserApiService } from '../../core/user/user-api.service';
import { UserFacade } from '../../core/user/user.facade';
import { AdminUsersPage } from './admin-users-page';

const person = (id: string, displayName: string): UserProfileDto => ({
  id,
  handle: id,
  displayName,
  avatarUrl: null,
  role: 'Member',
  isPrivate: false,
  createdAt: '2026-12-26T00:00:00Z',
  standing: 'Counts',
});

async function render(changeRole = vi.fn(() => of(undefined)), url = '/') {
  const me = person('me', 'Me');
  const api = {
    searchUsers: vi.fn((_search: string, page: number, pageSize: number) =>
      of({
        items: [me, person('kopi-fan', 'Kopi Fan')],
        page,
        pageSize,
        totalCount: 45,
        totalPages: 3,
      }),
    ),
    changeRole,
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: '', component: AdminUsersPage }]),
      { provide: UserApiService, useValue: api },
      { provide: UserFacade, useValue: { profile: signal(me) } },
    ],
  });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return { fixture: harness.fixture, api, root: harness.routeNativeElement as HTMLElement };
}

function choose(root: HTMLElement, role: string): HTMLSelectElement {
  const select = root.querySelector('select')!;
  select.value = role;
  select.dispatchEvent(new Event('change'));
  return select;
}

describe('AdminUsersPage', () => {
  it('should list people without letting admins change their own role', async () => {
    const { root } = await render();

    expect(root.textContent).toContain('Member (you)');
    expect(root.querySelectorAll('select').length).toBe(1);
    expect(root.querySelector('select')?.getAttribute('aria-label')).toBe('Role of Kopi Fan');
  });

  it('should reach everyone page by page, and start over for a new search', async () => {
    const { fixture, api, root } = await render(undefined, '/?search=kopi&page=2');
    expect(api.searchUsers).toHaveBeenLastCalledWith('kopi', 2, 20);
    expect(root.querySelector<HTMLInputElement>('#user-search')?.value).toBe('kopi');
    expect(root.textContent).toContain('21–40 of 45');

    root.querySelector<HTMLElement>('a[aria-label="Next page"]')!.click();
    await fixture.whenStable();
    expect(api.searchUsers).toHaveBeenLastCalledWith('kopi', 3, 20);

    root.querySelector<HTMLInputElement>('#user-search')!.value = ' teh ';
    root.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(api.searchUsers).toHaveBeenLastCalledWith('teh', 1, 20);
  });

  it('should save a role and say so', async () => {
    const { fixture, api, root } = await render();
    choose(root, 'Moderator');
    await fixture.whenStable();

    expect(api.changeRole).toHaveBeenCalledWith('kopi-fan', 'Moderator');
    expect(root.textContent).toContain('Kopi Fan is now: Moderator.');
  });

  it('should put the old role back when saving fails', async () => {
    const { fixture, root } = await render(vi.fn(() => throwError(() => new Error('offline'))));
    const select = choose(root, 'Admin');
    await fixture.whenStable();

    expect(select.value).toBe('Member');
    expect(root.textContent).toContain('was not changed');
  });
});
