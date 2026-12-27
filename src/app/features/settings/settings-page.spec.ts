import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthFacade } from '../../core/auth/auth.facade';
import { UserFacade } from '../../core/user/user.facade';
import { MemberRecipesApiService } from '../brew/member-recipes-api.service';
import { SettingsPage } from './settings-page';

async function render(
  updateProfile = vi.fn().mockResolvedValue(undefined),
  own: object[] | null = [],
) {
  const deleteAccount = vi.fn().mockResolvedValue(undefined);
  const logout = vi.fn();
  const profile = signal({
    handle: 'kopi-fan',
    displayName: 'Kopi Fan',
    isPrivate: false,
    role: 'Member',
  });
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {
        provide: UserFacade,
        useValue: { profile, status: signal('loaded'), updateProfile, deleteAccount },
      },
      {
        provide: MemberRecipesApiService,
        useValue: { getOwn: () => (own ? of(own) : throwError(() => new Error())) },
      },
      { provide: AuthFacade, useValue: { logout } },
    ],
  });
  const fixture = TestBed.createComponent(SettingsPage);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;

  return {
    root,
    deleteAccount,
    logout,
    async click(label: string) {
      Array.from(root.querySelectorAll('button'))
        .find((item) => item.textContent?.includes(label))!
        .click();
      await fixture.whenStable();
    },
    updateProfile,
    async saveWithHandle(handle: string) {
      const input = root.querySelector<HTMLInputElement>('#handle')!;
      input.value = handle;
      input.dispatchEvent(new Event('input'));
      root.querySelector('form')!.dispatchEvent(new Event('submit'));
      await fixture.whenStable();
    },
  };
}

describe('SettingsPage', () => {
  it('should fill in the current profile and save changes', async () => {
    const page = await render();
    expect(page.root.querySelector<HTMLInputElement>('#display-name')?.value).toBe('Kopi Fan');

    await page.saveWithHandle('teh-fan');
    expect(page.updateProfile).toHaveBeenCalledWith({
      handle: 'teh-fan',
      displayName: 'Kopi Fan',
      isPrivate: false,
    });
    expect(page.root.textContent).toContain('Saved.');
  });

  it('should not send an invalid handle', async () => {
    const page = await render();
    await page.saveWithHandle('Not Valid');

    expect(page.updateProfile).not.toHaveBeenCalled();
  });

  it('should delete the account only after asking again', async () => {
    const page = await render(undefined, [
      { id: 'r', title: 'Latte', category: 'Classic', status: 'Live', rejectionReason: null },
    ]);
    await page.click('Delete my account');
    await page.click('Keep my account');
    await page.click('Delete my account');
    expect(page.deleteAccount).not.toHaveBeenCalled();

    page.root.querySelector<HTMLInputElement>('section input[type=checkbox]')!.click();
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    await page.click('Yes, delete everything');
    expect(page.deleteAccount).toHaveBeenCalledWith(true);
    expect(page.root.textContent).toContain('Your account is deleted.');
    expect(page.root.querySelector('form')).toBeNull();
    vi.runAllTimers();
    vi.useRealTimers();
    expect(page.logout).toHaveBeenCalledOnce();
  });

  it.each([
    { found: 'nothing is live', own: [{ status: 'Pending' }], offered: false },
    { found: 'the recipes did not load', own: null, offered: true },
  ])('should offer to leave recipes behind, or not, when $found', async ({ own, offered }) => {
    const page = await render(undefined, own);
    await page.click('Delete my account');

    expect(!!page.root.querySelector('section input[type=checkbox]')).toBe(offered);
  });

  it('should say when deleting did not finish', async () => {
    const page = await render();
    page.deleteAccount.mockRejectedValue(new Error('offline'));
    await page.click('Delete my account');
    await page.click('Yes, delete everything');

    expect(page.root.querySelector('[role=alert]')?.textContent).toContain('It did not finish');
    expect(page.logout).not.toHaveBeenCalled();
  });

  it('should show why the server refused', async () => {
    const page = await render(
      vi.fn().mockRejectedValue(
        new HttpErrorResponse({
          status: 400,
          error: { errors: { Handle: ['This handle is already taken.'] } },
        }),
      ),
    );
    await page.saveWithHandle('taken');

    expect(page.root.querySelector('[role=alert]')?.textContent).toContain('already taken');
  });
});
