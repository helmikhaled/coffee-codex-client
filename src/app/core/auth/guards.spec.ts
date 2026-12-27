import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
import { of } from 'rxjs';
import { ProfileStatus, UserFacade } from '../user/user.facade';
import { adminRoleGuard, moderatorRoleGuard } from './admin-role.guard';
import { AuthFacade } from './auth.facade';
import { signedInGuard } from './signed-in.guard';

@Component({ selector: 'app-stub', template: '' })
class Stub {}

@Component({ selector: 'app-host', imports: [RouterOutlet], template: '<router-outlet />' })
class Host {}

function setup() {
  const requireAuthentication = vi.fn();
  const status = signal<ProfileStatus>('signed-out');
  const isAdmin = signal(false);
  const isModerator = signal(false);

  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: '', component: Stub },
        { path: 'settings', component: Stub, canActivate: [signedInGuard] },
        { path: 'admin', component: Stub, canActivate: [adminRoleGuard] },
        { path: 'review', component: Stub, canActivate: [moderatorRoleGuard] },
      ]),
      { provide: AuthFacade, useValue: { requireAuthentication } },
      { provide: UserFacade, useValue: { status, isAdmin, isModerator } },
    ],
  });
  TestBed.createComponent(Host);

  return { router: TestBed.inject(Router), requireAuthentication, status, isAdmin, isModerator };
}

describe('signedInGuard', () => {
  it('should let a signed-in person through', async () => {
    const { router, requireAuthentication } = setup();
    requireAuthentication.mockReturnValue(of(true));
    await router.navigateByUrl('/settings');

    expect(router.url).toBe('/settings');
    expect(requireAuthentication).toHaveBeenCalledWith('/settings');
  });

  it('should stop a signed-out visitor', async () => {
    const { router, requireAuthentication } = setup();
    requireAuthentication.mockReturnValue(of(false));
    await router.navigateByUrl('/settings');

    expect(router.url).not.toBe('/settings');
  });
});

describe('adminRoleGuard', () => {
  it.each([
    { role: 'an admin', admin: true, status: 'loaded' as const, url: '/admin' },
    { role: 'a member', admin: false, status: 'loaded' as const, url: '/' },
    { role: 'someone whose profile failed', admin: false, status: 'error' as const, url: '/' },
  ])('should wait for the profile and send $role to $url', async ({ admin, status, url }) => {
    const facade = setup();
    facade.requireAuthentication.mockReturnValue(of(true));
    let finished = false;
    const navigation = facade.router.navigateByUrl('/admin').then(() => (finished = true));

    // A page opened directly: signed in, but the profile has not arrived yet.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(finished).toBe(false);

    facade.isAdmin.set(admin);
    facade.status.set(status);
    await navigation;
    expect(facade.router.url).toBe(url);
  });

  it('should stop a signed-out visitor', async () => {
    const { router, requireAuthentication } = setup();
    requireAuthentication.mockReturnValue(of(false));
    await router.navigateByUrl('/admin');

    expect(router.url).not.toBe('/admin');
  });
});

describe('moderatorRoleGuard', () => {
  it('should let a moderator review, but not manage people', async () => {
    const { router, requireAuthentication, status, isModerator } = setup();
    requireAuthentication.mockReturnValue(of(true));
    isModerator.set(true);
    status.set('loaded');

    await router.navigateByUrl('/review');
    expect(router.url).toBe('/review');
    await router.navigateByUrl('/admin');
    expect(router.url).toBe('/');
  });
});
