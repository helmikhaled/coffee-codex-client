import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, of, throwError } from 'rxjs';
import { UserProfileDto } from '../../contracts/user-profile.dto';
import { AuthFacade } from '../auth/auth.facade';
import { UserApiService } from './user-api.service';
import { UserFacade } from './user.facade';

const member: UserProfileDto = {
  id: 'user-1',
  handle: 'kopi-fan',
  displayName: 'Kopi Fan',
  avatarUrl: null,
  role: 'Member',
  isPrivate: false,
  createdAt: '2026-12-26T00:00:00Z',
  standing: 'Counts',
};

function setup(response: Observable<UserProfileDto> = of(member)) {
  const isAuthenticated = signal(false);
  const isLoading = signal(false);
  const api = {
    getMyProfile: vi.fn(() => response),
    updateMyProfile: vi.fn(() => of({ ...member, displayName: 'New name' })),
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: AuthFacade, useValue: { isAuthenticated, isLoading } },
      { provide: UserApiService, useValue: api },
    ],
  });

  return { facade: TestBed.inject(UserFacade), isAuthenticated, isLoading, api };
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('UserFacade', () => {
  it('should not ask for a profile while signed out', async () => {
    const { facade, api } = setup();
    await settle();

    expect(api.getMyProfile).not.toHaveBeenCalled();
    expect(facade.status()).toBe('signed-out');
  });

  it('should wait for sign-in to finish, load the profile once, and clear it on sign-out', async () => {
    const { facade, isAuthenticated, isLoading, api } = setup();
    isLoading.set(true);
    isAuthenticated.set(true);
    await settle();
    expect(api.getMyProfile).not.toHaveBeenCalled();

    isLoading.set(false);
    await settle();
    expect(api.getMyProfile).toHaveBeenCalledTimes(1);
    expect(facade.profile()).toEqual(member);
    expect(facade.status()).toBe('loaded');
    expect(facade.isAdmin()).toBe(false);

    isAuthenticated.set(false);
    await settle();
    expect(facade.profile()).toBeNull();
    expect(facade.status()).toBe('signed-out');
  });

  it('should recognise an admin', async () => {
    const { facade, isAuthenticated } = setup(of({ ...member, role: 'Admin' }));
    isAuthenticated.set(true);
    await settle();

    expect(facade.isAdmin()).toBe(true);
  });

  it('should report a failed load', async () => {
    const { facade, isAuthenticated } = setup(throwError(() => new Error('offline')));
    isAuthenticated.set(true);
    await settle();

    expect(facade.status()).toBe('error');
    expect(facade.profile()).toBeNull();
  });

  it('should show the saved profile after an update', async () => {
    const { facade, isAuthenticated } = setup();
    isAuthenticated.set(true);
    await settle();
    await facade.updateProfile({ handle: 'kopi-fan', displayName: 'New name', isPrivate: false });

    expect(facade.profile()?.displayName).toBe('New name');
  });
});
