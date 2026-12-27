import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { hasAuthProviderConfiguration } from './core/auth/auth-client';
import { authInterceptor } from './core/auth/auth.interceptor';
import { I18nService } from './core/i18n/i18n.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(
      withInterceptors(hasAuthProviderConfiguration(environment.auth) ? [authInterceptor] : []),
    ),
    provideRouter(routes, withComponentInputBinding()),
    // So that a Malay page does not start in English.
    provideAppInitializer(() =>
      inject(I18nService)
        .loadTexts()
        .catch(() => undefined),
    ),
  ],
};
