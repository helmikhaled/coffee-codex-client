import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { AuthFacade } from './auth.facade';

export const signedInGuard: CanActivateFn = (_route, state) =>
  inject(AuthFacade).requireAuthentication(state.url);
