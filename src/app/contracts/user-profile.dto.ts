export const USER_ROLES = ['Member', 'Moderator', 'Admin'] as const;

export type UserRole = (typeof USER_ROLES)[number];

/** Whether the person's scores count toward ratings, and if not, why. */
export type ProfileStanding = 'Counts' | 'NeedsEmail' | 'ThrowawayEmail' | 'LeftOut';

export interface UserProfileDto {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  role: UserRole;
  isPrivate: boolean;
  createdAt: string;
  standing: ProfileStanding;
}

export type UpdateProfileDto = Pick<UserProfileDto, 'handle' | 'displayName' | 'isPrivate'>;
