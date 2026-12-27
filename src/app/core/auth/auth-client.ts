import { InjectionToken } from '@angular/core';
import type { Auth0Client } from '@auth0/auth0-spa-js';
import { environment } from '../../../environments/environment';
import { AuthEnvironmentConfig } from '../../../environments/environment.model';

export type AuthClient = Pick<
  Auth0Client,
  | 'getTokenSilently'
  | 'getUser'
  | 'handleRedirectCallback'
  | 'isAuthenticated'
  | 'loginWithRedirect'
  | 'logout'
>;

export function hasAuthProviderConfiguration(auth: AuthEnvironmentConfig): boolean {
  return auth.domain.trim().length > 0 && auth.clientId.trim().length > 0;
}

/** Downloads the sign-in code. It is large, so visitors who are not signed in do without it. */
export const LOAD_AUTH_CLIENT = new InjectionToken<() => Promise<AuthClient>>('LOAD_AUTH_CLIENT', {
  providedIn: 'root',
  factory: () => async () => {
    const { Auth0Client } = await import('@auth0/auth0-spa-js');
    const { domain, clientId, audience, redirectUri } = environment.auth;
    return new Auth0Client({
      domain,
      clientId,
      authorizationParams: { audience, redirect_uri: redirectUri },
      // Safari and others block the cookies of Auth0's address, so staying signed in cannot depend on them.
      useRefreshTokens: true,
      useRefreshTokensFallback: true,
      cacheLocation: 'localstorage',
      sessionCheckExpiryDays: 30,
    });
  },
});
