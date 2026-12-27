import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { AuthFacade } from './auth.facade';
import { authInterceptor } from './auth.interceptor';

const api = environment.apiBaseUrl;

async function send(method: string, url: string) {
  const getToken = vi.fn().mockResolvedValue('my-token');
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      { provide: AuthFacade, useValue: { getToken } },
    ],
  });
  TestBed.inject(HttpClient).request(method, url).subscribe();
  await new Promise((resolve) => setTimeout(resolve));
  const { request } = TestBed.inject(HttpTestingController).expectOne(() => true);
  return { header: request.headers.get('Authorization'), getToken };
}

describe('authInterceptor', () => {
  it.each([
    ['POST', '/recipes'],
    ['PUT', '/recipes/1'],
    ['DELETE', '/recipes/1'],
    ['GET', '/me'],
    ['PUT', '/me'],
    ['DELETE', '/me?keepRecipes=true'],
    ['POST', '/me/reports'],
    ['GET', '/admin/users?search=kopi'],
    ['POST', '/mod/reports/Recipe/1'],
  ])('should send the token with %s %s', async (method, path) => {
    expect((await send(method, api + path)).header).toBe('Bearer my-token');
  });

  it.each([
    ['GET', `${api}/recipes`],
    ['GET', `${api}/recipes/1`],
    ['GET', `${api}/mean`],
    ['GET', `https://example.com/?next=${api}/me`],
    ['GET', `${api}.example.com/me`],
  ])('should not send it with %s %s', async (method, url) => {
    const { header, getToken } = await send(method, url);
    expect(header).toBeNull();
    expect(getToken).not.toHaveBeenCalled();
  });
});
