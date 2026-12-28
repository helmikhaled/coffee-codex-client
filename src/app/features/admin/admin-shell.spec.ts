import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { routes } from '../../app.routes';
import { AuthFacade } from '../../core/auth/auth.facade';
import { UserFacade } from '../../core/user/user.facade';

// The pages are downloaded one by one, which takes a while on a busy computer.
vi.setConfig({ testTimeout: 20_000 });

describe('AdminShell', () => {
  async function open(url: string, isAdmin: boolean) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthFacade, useValue: { requireAuthentication: () => of(true) } },
        {
          provide: UserFacade,
          useValue: {
            status: signal('loaded'),
            profile: signal(null),
            isAdmin: signal(isAdmin),
            isModerator: signal(true),
          },
        },
      ],
    });
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    harness.detectChanges();
    const root = harness.fixture.nativeElement as HTMLElement;
    return {
      url: TestBed.inject(Router).url,
      tabs: Array.from(root.querySelectorAll('nav[aria-label=Admin] a'), (tab) =>
        tab.textContent?.trim(),
      ),
    };
  }

  it.each([
    ['/admin', '/admin/overview'],
    ['/mod', '/admin/recipes'],
    ['/mod/reports', '/admin/reports'],
    ['/mod/new-accounts', '/admin/new-accounts'],
    ['/mod/menus?page=2', '/admin/menus?page=2'],
  ])('should keep every tab in sight at %s', async (from, to) => {
    const { url, tabs } = await open(from, true);

    expect(url).toBe(to);
    expect(tabs).toEqual([
      'Overview',
      'Recipes',
      'Reports',
      'New accounts',
      'Menus',
      'Cafes',
      'People',
    ]);
  });

  it('should show moderators their own part only', async () => {
    expect((await open('/admin', false)).tabs).toEqual([
      'Overview',
      'Recipes',
      'Reports',
      'New accounts',
      'Menus',
    ]);
  });
});
