import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthFacade } from '../../core/auth/auth.facade';
import { SignInPage } from './sign-in-page';

describe('SignInPage', () => {
  function render(to?: string) {
    const auth = { isAuthenticated: signal(false), login: vi.fn().mockResolvedValue(true) };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthFacade, useValue: auth }],
    });
    const fixture = TestBed.createComponent(SignInPage);
    fixture.componentRef.setInput('to', to);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const click = (label: string) =>
      Array.from(root.querySelectorAll('button'))
        .find((item) => item.textContent?.includes(label))!
        .click();
    return { auth, fixture, root, click };
  }

  it('should open the way that was chosen and come back to the same page', () => {
    const { auth, click } = render('/settings');
    click('Use my email');
    expect(auth.login).toHaveBeenLastCalledWith('/settings', 'email');
  });

  it.each(['https://example.com', '//example.com', '/\\example.com', undefined])(
    'should not lead to another site: %s',
    (to) => {
      const { auth, click } = render(to);
      click('Google or a password');
      expect(auth.login).toHaveBeenLastCalledWith('/my-list', 'other');
    },
  );

  it('should say when the sign-in page could not be opened', async () => {
    const { auth, fixture, root, click } = render();
    auth.login.mockRejectedValue(new Error('offline'));
    click('Use my email');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.textContent).toContain('Signing in did not open');
  });
});
