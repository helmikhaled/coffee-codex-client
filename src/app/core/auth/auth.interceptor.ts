import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthFacade } from './auth.facade';

/** Adds the person's token to the requests that need it, and to no others. */
export const authInterceptor: HttpInterceptorFn = (request, next) =>
  needsToken(request)
    ? from(inject(AuthFacade).getToken()).pipe(
        switchMap((token) =>
          next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })),
        ),
      )
    : next(request);

function needsToken({ url, method }: HttpRequest<unknown>): boolean {
  const address = url.split(/[?#]/)[0];
  return environment.auth.protectedApiRoutes.some(({ uri, httpMethod }) => {
    const parts = uri.split('*').map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return (
      (!httpMethod || httpMethod === method) && new RegExp(`^${parts.join('.+')}$`).test(address)
    );
  });
}
