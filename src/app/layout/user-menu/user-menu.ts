import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthFacade } from '../../core/auth/auth.facade';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserFacade } from '../../core/user/user.facade';

@Component({
  selector: 'app-user-menu',
  imports: [NgTemplateOutlet, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-menu.html',
  host: {
    class: 'relative block',
    '(document:click)': 'closeWhenOutside($event)',
    '(document:keydown.escape)': 'closeAndFocus()',
    '(focusout)': 'closeWhenFocusLeaves($event)',
  },
})
export class UserMenu {
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  private readonly authFacade = inject(AuthFacade);
  private readonly userFacade = inject(UserFacade);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly brokenPhotoUrl = signal<string | null>(null);

  protected readonly itemClass =
    'group flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-ink transition-colors hover:bg-ink/10 hover:text-ink focus-visible:bg-ink/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink    ';
  protected readonly iconClass =
    'h-5 w-5 shrink-0 text-soft transition-colors group-hover:text-ink  ';

  protected readonly isOpen = signal(false);
  /** Admins are moderators too. Each sees their own part of Admin. */
  protected readonly isModerator = this.userFacade.isModerator;
  protected readonly name = computed(
    () =>
      this.userFacade.profile()?.displayName ||
      this.authFacade.user()?.nickname ||
      this.t().account.fallbackName,
  );
  /** The email comes from the person's own sign-in; Coffee Codex never stores it. */
  protected readonly detail = computed(() => {
    const handle = this.userFacade.profile()?.handle;
    return this.authFacade.user()?.email ?? (handle ? `@${handle}` : null);
  });
  protected readonly photoUrl = computed(() => {
    const url = this.authFacade.user()?.picture || this.userFacade.profile()?.avatarUrl || null;
    return url === this.brokenPhotoUrl() ? null : url;
  });
  protected readonly initials = computed(() => {
    const words = this.name()
      .split(/[\s._-]+/)
      .filter(Boolean);
    const letters =
      words.length > 1
        ? [words[0], words[words.length - 1]].map((word) => Array.from(word)[0])
        : Array.from(words[0] ?? '?').slice(0, 2);
    return letters.join('').toUpperCase();
  });

  protected toggle(): void {
    this.isOpen.update((isOpen) => !isOpen);
  }

  protected close(): void {
    this.isOpen.set(false);
  }

  protected photoFailed(): void {
    this.brokenPhotoUrl.set(this.photoUrl());
  }

  protected closeAndFocus(): void {
    if (this.isOpen()) {
      this.close();
      this.trigger().nativeElement.focus();
    }
  }

  protected closeWhenOutside(event: Event): void {
    if (!this.host.nativeElement.contains(event.target as Node)) {
      this.close();
    }
  }

  protected closeWhenFocusLeaves(event: FocusEvent): void {
    if (event.relatedTarget && !this.host.nativeElement.contains(event.relatedTarget as Node)) {
      this.close();
    }
  }

  protected signOut(): void {
    this.close();
    void this.authFacade.logout();
  }
}
