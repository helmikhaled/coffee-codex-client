import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { UpdateProfileDto, UserProfileDto } from '../../contracts/user-profile.dto';
import { AuthFacade } from '../auth/auth.facade';
import { UserApiService } from './user-api.service';

export type ProfileStatus = 'signed-out' | 'loading' | 'loaded' | 'error';

@Injectable({ providedIn: 'root' })
export class UserFacade {
  private readonly userApi = inject(UserApiService);
  private readonly authFacade = inject(AuthFacade);

  private readonly profileState = signal<UserProfileDto | null>(null);
  private readonly statusState = signal<ProfileStatus>('signed-out');

  readonly profile = this.profileState.asReadonly();
  readonly status = this.statusState.asReadonly();
  readonly isAdmin = computed(() => this.profileState()?.role === 'Admin');
  /** Admins can do everything that moderators can. */
  readonly isModerator = computed(
    () => this.isAdmin() || this.profileState()?.role === 'Moderator',
  );

  constructor() {
    effect(() => {
      if (this.authFacade.isLoading()) {
        return;
      }

      const isAuthenticated = this.authFacade.isAuthenticated();

      untracked(() => {
        if (isAuthenticated) {
          void this.loadProfile();
        } else {
          this.profileState.set(null);
          this.statusState.set('signed-out');
        }
      });
    });
  }

  async loadProfile(): Promise<void> {
    this.statusState.set('loading');

    try {
      this.profileState.set(await firstValueFrom(this.userApi.getMyProfile()));
      this.statusState.set('loaded');
    } catch {
      this.profileState.set(null);
      this.statusState.set('error');
    }
  }

  async updateProfile(profile: UpdateProfileDto): Promise<void> {
    this.profileState.set(await firstValueFrom(this.userApi.updateMyProfile(profile)));
  }

  /** Also clears what this device keeps. Sign out right after, because the next request would start a new account. */
  async deleteAccount(keepRecipes: boolean): Promise<void> {
    await firstValueFrom(this.userApi.deleteMyAccount(keepRecipes));
    for (const key of Object.keys(localStorage).filter((key) => key.startsWith('coffee-codex-'))) {
      localStorage.removeItem(key);
    }
  }
}
