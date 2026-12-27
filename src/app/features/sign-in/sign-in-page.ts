import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthFacade, SignInWay } from '../../core/auth/auth.facade';
import { isInAppBrowser } from '../../core/auth/in-app-browser';
import { I18nService } from '../../core/i18n/i18n.service';

/** Two ways to the same account: a code by email, or Google and a password. */
@Component({
  selector: 'app-sign-in-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="max-w-xl pb-16 pt-2 sm:pt-4">
      <h1 class="question">{{ t().signIn.title }}</h1>
      <p class="mt-5 text-xl leading-snug">{{ t().signIn.intro }}</p>
      <button
        type="button"
        class="btn-primary mt-8 w-full sm:w-auto"
        [disabled]="isLeaving()"
        (click)="signIn('email')"
      >
        {{ t().signIn.email }}
      </button>
      <p class="mt-3 text-soft">{{ t().signIn.emailHelp }}</p>
      <div class="mt-8 border-t border-line pt-6">
        <button
          type="button"
          class="btn-outline w-full sm:w-auto"
          [disabled]="isLeaving()"
          (click)="signIn('other')"
        >
          {{ t().signIn.other }}
        </button>
        @if (isInApp) {
          <p class="mt-3 text-soft">{{ t().signIn.noGoogle }}</p>
        }
      </div>
      @if (hasFailed()) {
        <p role="alert" class="problem mt-6">{{ t().signIn.failed }}</p>
      }
      <p class="mt-8 text-soft">{{ t().signIn.privacy }}</p>
      <a [routerLink]="i18n.link('/privacy')" class="text-link">{{ t().signIn.privacyLink }}</a>
    </div>
  `,
})
export class SignInPage {
  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;

  /** The page to come back to. */
  readonly to = input<string>();
  private readonly target = computed(() => {
    const to = this.to() ?? '';
    return /^\/(?![/\\])/.test(to) ? to : this.i18n.link('/my-list');
  });
  protected readonly isInApp = isInAppBrowser(navigator.userAgent);
  protected readonly isLeaving = signal(false);
  protected readonly hasFailed = signal(false);

  constructor() {
    // Someone who is signed in already has nothing to do here.
    effect(() => {
      if (this.auth.isAuthenticated()) {
        void this.router.navigateByUrl(this.target(), { replaceUrl: true });
      }
    });
  }

  protected async signIn(way: SignInWay): Promise<void> {
    this.isLeaving.set(true);
    this.hasFailed.set(false);
    try {
      await this.auth.login(this.target(), way);
    } catch {
      this.hasFailed.set(true);
    } finally {
      this.isLeaving.set(false);
    }
  }
}
