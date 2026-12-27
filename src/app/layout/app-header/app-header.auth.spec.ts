import { computed, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Routes } from '@angular/router';
import { AuthFacade } from '../../core/auth/auth.facade';
import { UserFacade } from '../../core/user/user.facade';
import { AppHeader } from './app-header';

@Component({
  standalone: true,
  selector: 'app-header-home-stub',
  template: '',
})
class HomeStubComponent {}

const testRoutes: Routes = [
  { path: '', component: HomeStubComponent },
  { path: 'admin/recipes', component: HomeStubComponent },
  { path: 'settings', component: HomeStubComponent },
];

describe('AppHeader authentication', () => {
  let isLoading: ReturnType<typeof signal<boolean>>;
  let isAuthenticated: ReturnType<typeof signal<boolean>>;
  let authFacadeStub: {
    isLoading: ReturnType<typeof signal<boolean>>;
    isAuthenticated: ReturnType<typeof signal<boolean>>;
    user: ReturnType<typeof signal<null>>;
    canStartLogin: ReturnType<typeof computed<boolean>>;
    login: ReturnType<typeof vi.fn>;
    logout: ReturnType<typeof vi.fn>;
  };
  let userFacadeStub: {
    profile: ReturnType<typeof signal<null>>;
    isAdmin: ReturnType<typeof signal<boolean>>;
    isModerator: ReturnType<typeof signal<boolean>>;
  };

  beforeEach(async () => {
    isLoading = signal(false);
    isAuthenticated = signal(false);

    authFacadeStub = {
      isLoading,
      isAuthenticated,
      user: signal(null),
      canStartLogin: computed(() => !isLoading() && !isAuthenticated()),
      login: vi.fn().mockResolvedValue(true),
      logout: vi.fn().mockResolvedValue(true),
    };

    userFacadeStub = {
      profile: signal(null),
      isAdmin: signal(false),
      isModerator: signal(false),
    };

    await TestBed.configureTestingModule({
      imports: [AppHeader],
      providers: [
        provideRouter(testRoutes),
        { provide: AuthFacade, useValue: authFacadeStub },
        { provide: UserFacade, useValue: userFacadeStub },
      ],
    }).compileComponents();
  });

  it('should show sign in and hide admin actions when unauthenticated', async () => {
    const fixture = TestBed.createComponent(AppHeader);
    fixture.detectChanges();
    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    expect(findAction(root, 'Sign In')).toBeTruthy();
    expect(findAction(root, 'Admin')).toBeUndefined();
    expect(findAction(root, 'Log out')).toBeUndefined();

    findAction(root, 'Sign In')?.click();
    expect(authFacadeStub.login).toHaveBeenCalledTimes(1);
  });

  it('should show settings and logout but not admin to a member', async () => {
    isAuthenticated.set(true);

    const fixture = TestBed.createComponent(AppHeader);
    fixture.detectChanges();
    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    openAccountMenu(root);
    fixture.detectChanges();
    expect(findAction(root, 'Settings')).toBeTruthy();
    expect(findAction(root, 'Admin')).toBeUndefined();
    expect(findAction(root, 'Sign In')).toBeUndefined();

    findAction(root, 'Log out')?.click();
    expect(authFacadeStub.logout).toHaveBeenCalledTimes(1);
  });

  it('should show admin navigation to an admin', async () => {
    isAuthenticated.set(true);
    userFacadeStub.isAdmin.set(true);
    userFacadeStub.isModerator.set(true);

    const fixture = TestBed.createComponent(AppHeader);
    fixture.detectChanges();
    await fixture.whenStable();

    openAccountMenu(fixture.nativeElement as HTMLElement);
    fixture.detectChanges();
    expect(findAction(fixture.nativeElement as HTMLElement, 'Admin')).toBeTruthy();
  });
});

function openAccountMenu(root: HTMLElement): void {
  (root.querySelector('app-user-menu button') as HTMLButtonElement).click();
}

function findAction(root: HTMLElement, label: string): HTMLAnchorElement | HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll('a, button')).find((element) => element.textContent?.trim() === label) as
    | HTMLAnchorElement
    | HTMLButtonElement
    | undefined;
}
