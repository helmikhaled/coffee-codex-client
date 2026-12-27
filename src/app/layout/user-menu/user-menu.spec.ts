import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthFacade } from '../../core/auth/auth.facade';
import { UserFacade } from '../../core/user/user.facade';
import { UserMenu } from './user-menu';

describe('UserMenu', () => {
  const user = signal<{ email?: string; picture?: string; nickname?: string } | null>(null);
  const profile = signal<{ displayName: string; handle: string; avatarUrl: string | null } | null>(
    null,
  );
  const isModerator = signal(false);
  const logout = vi.fn().mockResolvedValue(true);
  let fixture: ComponentFixture<UserMenu>;
  let root: HTMLElement;

  beforeEach(() => {
    user.set({ email: 'kopi@example.com', picture: 'https://photos.example/kopi.jpg' });
    profile.set({ displayName: 'Kopi Fan', handle: 'kopi-fan', avatarUrl: null });
    isModerator.set(false);
    logout.mockClear();

    TestBed.configureTestingModule({
      imports: [UserMenu],
      providers: [
        provideRouter([]),
        { provide: AuthFacade, useValue: { user, logout } },
        { provide: UserFacade, useValue: { profile, isModerator } },
      ],
    });
    fixture = TestBed.createComponent(UserMenu);
    root = fixture.nativeElement as HTMLElement;
    document.body.appendChild(root);
    fixture.detectChanges();
  });

  afterEach(() => root.remove());

  const trigger = () => root.querySelector('button[aria-expanded]') as HTMLButtonElement;
  const panel = () => root.querySelector('#user-menu-panel');
  const open = () => {
    trigger().click();
    fixture.detectChanges();
  };

  it('should show the photo, name and email', () => {
    open();

    expect(root.querySelector('img')?.getAttribute('src')).toBe('https://photos.example/kopi.jpg');
    expect(panel()?.textContent).toContain('Kopi Fan');
    expect(panel()?.textContent).toContain('kopi@example.com');
  });

  it('should use the saved photo when sign-in gives none', () => {
    user.set({});
    profile.update((value) => ({ ...value!, avatarUrl: 'https://photos.example/saved.jpg' }));
    fixture.detectChanges();

    expect(root.querySelector('img')?.getAttribute('src')).toBe('https://photos.example/saved.jpg');
  });

  it('should show initials when there is no photo or it fails to load', () => {
    root.querySelector('img')?.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(root.querySelector('img')).toBeNull();
    expect(trigger().textContent).toContain('KF');

    user.set({});
    profile.update((value) => ({ ...value!, displayName: 'helmi' }));
    fixture.detectChanges();
    expect(trigger().textContent).toContain('HE');
  });

  it('should lead to my recipes, and to Admin only for moderators and admins', () => {
    const links = () =>
      Array.from(panel()!.querySelectorAll('a'), (link) => link.getAttribute('href'));
    open();
    expect(links()).toEqual(['/my-recipes', '/settings']);

    isModerator.set(true);
    fixture.detectChanges();
    expect(links()).toEqual(['/my-recipes', '/settings', '/admin']);
  });

  it('should close on Escape and return focus to the button', () => {
    open();
    panel()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('should close when clicking elsewhere', () => {
    open();
    document.body.click();
    fixture.detectChanges();

    expect(panel()).toBeNull();
  });

  it('should log out', () => {
    open();
    (panel()?.querySelector('button') as HTMLButtonElement).click();

    expect(logout).toHaveBeenCalledTimes(1);
  });
});
