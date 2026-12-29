import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { Router, UrlTree } from '@angular/router';
import type { User } from '@auth0/auth0-spa-js';
import { from, Observable, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthClient, hasAuthProviderConfiguration, LOAD_AUTH_CLIENT } from './auth-client';

/** "email" is a code by email. "other" is the page of Auth0 with Google and a password. */
export type SignInWay = 'email' | 'other';

@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly isInBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly loadClient = inject(LOAD_AUTH_CLIENT);
  private readonly authConfigured = hasAuthProviderConfiguration(environment.auth);
  private loadedClient?: Promise<AuthClient>;

  private readonly loadingState = signal(false);
  private readonly userState = signal<User | null>(null);

  readonly isConfigured = computed(() => this.authConfigured);
  readonly isLoading = this.loadingState.asReadonly();
  readonly user = this.userState.asReadonly();
  readonly isAuthenticated = computed(() => !!this.userState());
  readonly canStartLogin = computed(
    () => this.authConfigured && !this.isLoading() && !this.isAuthenticated(),
  );

  /** Settled once we know whether the person is signed in. */
  private readonly ready = this.start();

  /** Without a way, people choose one first. */
  async login(target: string = this.router.url, way?: SignInWay): Promise<boolean> {
    if (!this.canStartLogin()) {
      return false;
    }

    if (!way && environment.auth.hasEmailCode) {
      return this.router.navigateByUrl(this.signInPage(target));
    }

    const client = await this.client();
    await client.loginWithRedirect({
      appState: { target: target.startsWith('/') ? target : '/' },
      ...(way === 'email' ? { authorizationParams: { connection: 'email' } } : {}),
    });
    return true;
  }

  requireAuthentication(target: string): Observable<boolean | UrlTree> {
    if (!this.authConfigured) {
      return of(this.router.parseUrl('/'));
    }

    return from(
      this.ready.then(async () => {
        if (!this.isAuthenticated() && environment.auth.hasEmailCode) {
          return this.signInPage(target);
        }
        if (!this.isAuthenticated()) {
          await this.login(target);
        }
        return this.isAuthenticated();
      }),
    );
  }

  /** For requests to our own API. */
  async getToken(): Promise<string> {
    await this.ready;
    return (await this.client()).getTokenSilently();
  }

  async logout(): Promise<boolean> {
    if (!this.authConfigured) {
      if (/^\/(admin|mod)\b/.test(this.router.url)) {
        await this.router.navigateByUrl('/');
      }
      return false;
    }

    const client = await this.client();
    await client.logout({ logoutParams: { returnTo: environment.auth.logoutReturnUri } });
    return true;
  }

  private signInPage(target: string): UrlTree {
    return this.router.createUrlTree([/^\/ms\b/.test(target) ? '/ms/sign-in' : '/sign-in'], {
      queryParams: { to: target },
    });
  }

  /** Whether the sign-in is over. Without a connection it is not. */
  private async isOver(client: AuthClient): Promise<boolean> {
    try {
      await client.getTokenSilently();
      return false;
    } catch (error) {
      const code = (error as { error?: string }).error;
      return !!code && code !== 'timeout';
    }
  }

  /** The sign-in library leaves these while someone is signed in. Safari may forget the cookie first. */
  private wasSignedIn(): boolean {
    return (
      /auth0\.\S*is\.authenticated=/.test(this.document.cookie) ||
      Object.keys(localStorage).some((key) => key.startsWith('@@auth0spajs@@'))
    );
  }

  private async start(): Promise<void> {
    // Nobody is signed in while pages are made during the build.
    if (!this.isInBrowser) {
      return;
    }

    const query = new URLSearchParams(this.document.location?.search);
    const isReturning = query.has('state') && (query.has('code') || query.has('error'));
    if (!this.authConfigured || !(isReturning || this.wasSignedIn())) {
      return;
    }

    this.loadingState.set(true);
    let target = '/';
    let isOver = false;
    try {
      const client = await this.client();
      if (isReturning) {
        const { appState } = await client.handleRedirectCallback<{ target?: string }>();
        target = appState?.target ?? '/';
      } else {
        isOver = await this.isOver(client);
      }

      this.userState.set(
        !isOver && (await client.isAuthenticated()) ? ((await client.getUser()) ?? null) : null,
      );
    } catch {
      // They closed the sign-in page, or it was too long ago. They can start again.
      this.userState.set(null);
    } finally {
      this.loadingState.set(false);
    }

    if (isReturning) {
      void this.router.navigateByUrl(target, { replaceUrl: true });
    }
  }

  private client(): Promise<AuthClient> {
    // After a lost connection, the next try downloads it again.
    this.loadedClient ??= this.loadClient().catch((error: unknown) => {
      this.loadedClient = undefined;
      throw error;
    });
    return this.loadedClient;
  }
}
