import { DOCUMENT } from '@angular/common';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LOAD_AUTH_CLIENT } from './auth-client';
import { AuthFacade } from './auth.facade';

@Component({ template: '' })
class Stub {}

const signedInCookie = 'auth0.client.is.authenticated=true';
const originalAuth = { ...environment.auth };

function setup({
  cookie = '',
  search = '',
  isConfigured = true,
  isSignedIn = true,
  hasEmailCode = false,
} = {}) {
  Object.assign(
    environment.auth,
    isConfigured ? { ...originalAuth, hasEmailCode } : { domain: '', clientId: '' },
  );
  const client = {
    getTokenSilently: vi.fn().mockResolvedValue('token'),
    getUser: vi.fn().mockResolvedValue({ name: 'Kopi Fan' }),
    handleRedirectCallback: vi
      .fn()
      .mockResolvedValue({ appState: { target: '/admin/recipes?draft=1' } }),
    isAuthenticated: vi.fn().mockResolvedValue(isSignedIn),
    loginWithRedirect: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn().mockResolvedValue(undefined),
  };
  const load = vi.fn().mockResolvedValue(client);
  // The real page, except for its cookie and address.
  const page = new Proxy(document, {
    get(target, name) {
      const value =
        name === 'cookie'
          ? cookie
          : name === 'location'
            ? { search, pathname: '/' }
            : Reflect.get(target, name);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });

  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: '', component: Stub },
        { path: 'admin/recipes', component: Stub },
        { path: 'sign-in', component: Stub },
      ]),
      { provide: LOAD_AUTH_CLIENT, useValue: load },
      { provide: AuthFacade, useFactory: () => new AuthFacade(), deps: [] },
      { provide: DOCUMENT, useValue: page },
    ],
  });
  return { facade: TestBed.inject(AuthFacade), router: TestBed.inject(Router), client, load };
}

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('AuthFacade', () => {
  afterEach(() => {
    Object.assign(environment.auth, originalAuth);
    localStorage.clear();
  });

  it('should not download the sign-in code for a visitor', async () => {
    const { facade, load } = setup();
    await settle();

    expect(load).not.toHaveBeenCalled();
    expect(facade.isLoading()).toBe(false);
    expect(facade.canStartLogin()).toBe(true);
  });

  it('should bring back someone who is signed in', async () => {
    const { facade } = setup({ cookie: `other=1; ${signedInCookie}` });
    expect(facade.isLoading()).toBe(true);
    await settle();

    expect(facade.isLoading()).toBe(false);
    expect(facade.user()?.name).toBe('Kopi Fan');
    expect(await firstValueFrom(facade.requireAuthentication('/settings'))).toBe(true);
    expect(await facade.getToken()).toBe('token');
  });

  it('should finish signing in and go to the page that they wanted', async () => {
    const { facade, router, client } = setup({ search: '?code=1&state=2' });
    await settle();

    expect(client.getTokenSilently).not.toHaveBeenCalled();
    expect(facade.isAuthenticated()).toBe(true);
    expect(router.url).toBe('/admin/recipes?draft=1');
  });

  it('should go home when signing in was cancelled', async () => {
    const { facade, router, client } = setup({ search: '?error=access_denied&state=2' });
    client.handleRedirectCallback.mockRejectedValue(new Error('cancelled'));
    await settle();

    expect(router.url).toBe('/');
    expect(facade.canStartLogin()).toBe(true);
  });

  it('should ask a visitor to sign in, and remember where they were going', async () => {
    const { facade, client } = setup({ cookie: signedInCookie, isSignedIn: false });

    expect(await firstValueFrom(facade.requireAuthentication('/settings'))).toBe(false);
    expect(client.loginWithRedirect).toHaveBeenCalledWith({ appState: { target: '/settings' } });
  });

  it('should let people choose a way first, once codes by email are set up', async () => {
    const { facade, router, client } = setup({ hasEmailCode: true });
    const page = await firstValueFrom(facade.requireAuthentication('/ms/settings'));
    expect(String(page)).toBe('/ms/sign-in?to=%2Fms%2Fsettings');

    expect(await facade.login('/admin/recipes')).toBe(true);
    expect(router.url).toBe('/sign-in?to=%2Fadmin%2Frecipes');
    expect(client.loginWithRedirect).not.toHaveBeenCalled();

    await facade.login('/my-list', 'email');
    await facade.login('/my-list', 'other');
    expect(client.loginWithRedirect.mock.calls).toEqual([
      [{ appState: { target: '/my-list' }, authorizationParams: { connection: 'email' } }],
      [{ appState: { target: '/my-list' } }],
    ]);
  });

  it('should bring someone back after the browser forgot the cookie, also without a connection', async () => {
    localStorage.setItem('@@auth0spajs@@::client::user', '{}');
    const { facade, client } = setup();
    client.getTokenSilently.mockRejectedValue(new Error('Failed to fetch'));
    await settle();

    expect(facade.isAuthenticated()).toBe(true);
  });

  it('should ask to sign in again once the sign-in is over', async () => {
    const { facade, client } = setup({ cookie: signedInCookie });
    client.getTokenSilently.mockRejectedValue({ error: 'login_required' });
    await settle();

    expect(facade.isAuthenticated()).toBe(false);
    expect(facade.canStartLogin()).toBe(true);
  });

  it('should try the download again after it failed', async () => {
    const { facade, load, client } = setup();
    load.mockRejectedValueOnce(new Error('offline'));
    await expect(facade.login('/')).rejects.toThrow('offline');

    expect(await facade.login('/')).toBe(true);
    expect(client.loginWithRedirect).toHaveBeenCalledOnce();
  });

  it('should log out to the configured address', async () => {
    const { facade, client } = setup({ cookie: signedInCookie });
    await facade.logout();

    expect(client.logout).toHaveBeenCalledWith({
      logoutParams: { returnTo: environment.auth.logoutReturnUri },
    });
  });

  it('should leave the admin pages when sign-in is not set up', async () => {
    const { facade, router } = setup({ isConfigured: false });
    await router.navigateByUrl('/admin/recipes');
    await facade.logout();

    expect(router.url).toBe('/');
  });
});
