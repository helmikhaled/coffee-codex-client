import { inject } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, Router } from '@angular/router';
import { of } from 'rxjs';
import { filter, map, switchMap, take } from 'rxjs/operators';
import { UserFacade } from '../user/user.facade';
import { AuthFacade } from './auth.facade';

/** Signs the person in if needed, then waits for their profile before checking the role. */
const roleGuard =
  (isAllowed: (user: UserFacade) => boolean): CanActivateFn =>
  (_route, state) => {
    const userFacade = inject(UserFacade);
    const router = inject(Router);
    const profileStatus = toObservable(userFacade.status);

    return inject(AuthFacade)
      .requireAuthentication(state.url)
      .pipe(
        switchMap((result) =>
          result !== true
            ? of(result)
            : profileStatus.pipe(
                filter((status) => status === 'loaded' || status === 'error'),
                take(1),
                map(() => isAllowed(userFacade) || router.parseUrl('/')),
              ),
        ),
      );
  };

export const adminRoleGuard = roleGuard((user) => user.isAdmin());
export const moderatorRoleGuard = roleGuard((user) => user.isModerator());
