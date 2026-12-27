import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { I18nService } from '../../core/i18n/i18n.service';
import { AuthFacade } from '../../core/auth/auth.facade';
import { UserFacade } from '../../core/user/user.facade';
import { MemberRecipesApiService } from '../brew/member-recipes-api.service';

@Component({
  selector: 'app-settings-page',
  imports: [ReactiveFormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './settings-page.html',
})
export class SettingsPage {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly userFacade = inject(UserFacade);
  private readonly authFacade = inject(AuthFacade);
  private readonly recipesApi = inject(MemberRecipesApiService);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    displayName: ['', [Validators.required, Validators.maxLength(60)]],
    handle: [
      '',
      [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(30),
        Validators.pattern(/^[a-z0-9]+(-[a-z0-9]+)*$/),
      ],
    ],
    isPrivate: false,
  });
  protected readonly isSaving = signal(false);
  protected readonly saved = signal(false);
  protected readonly saveError = signal<string | null>(null);

  /** Whether there are live recipes to leave behind. Also offered when we could not find out. */
  protected readonly canKeepRecipes = signal(false);
  protected readonly isConfirming = signal(false);
  protected readonly keepRecipes = signal(false);
  protected readonly isDeleting = signal(false);
  protected readonly deleteFailed = signal(false);
  protected readonly isDeleted = signal(false);

  constructor() {
    let recipesRequested = false;

    effect(() => {
      const profile = this.userFacade.profile();
      if (!profile) {
        return;
      }

      this.form.reset(profile);

      // Waits for the profile so the first visit has one to look recipes up by.
      if (!recipesRequested) {
        recipesRequested = true;
        void this.loadRecipes();
      }
    });
  }

  protected async save(): Promise<void> {
    this.saved.set(false);
    this.saveError.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSaving.set(true);
    try {
      await this.userFacade.updateProfile(this.form.getRawValue());
      this.saved.set(true);
    } catch (error) {
      this.saveError.set(this.describe(error));
    } finally {
      this.isSaving.set(false);
    }
  }

  protected async deleteAccount(): Promise<void> {
    this.isDeleting.set(true);
    this.deleteFailed.set(false);
    try {
      await this.userFacade.deleteAccount(this.canKeepRecipes() && this.keepRecipes());
    } catch {
      this.deleteFailed.set(true);
      this.isDeleting.set(false);
      return;
    }

    this.isDeleted.set(true);
    // Time to read that it is done, before signing out leaves the page.
    setTimeout(() => void this.authFacade.logout(), 2500);
  }

  private async loadRecipes(): Promise<void> {
    try {
      const recipes = await firstValueFrom(this.recipesApi.getOwn());
      this.canKeepRecipes.set(recipes.some((recipe) => recipe.status === 'Live'));
    } catch {
      this.canKeepRecipes.set(true);
    }
  }

  private describe(error: unknown): string {
    const errors: Record<string, string[]> | undefined =
      error instanceof HttpErrorResponse && error.status === 400 ? error.error?.errors : undefined;

    return Object.values(errors ?? {})[0]?.[0] ?? this.t().settings.saveFailed;
  }
}
