import { ChangeDetectionStrategy, Component, inject, input, linkedSignal } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { copyLink, hasShareMenu, openShareMenu, Shared, shareUrl } from './share';

/** Shares the link of a page, or copies it where there is no share menu. */
@Component({
  selector: 'app-share-link',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button type="button" class="text-link" (click)="share()">
      {{ hasMenu ? t().share.share : copied() === true ? t().share.copied : t().share.copyLink }}
    </button>
    <span role="status" class="text-sm empty:hidden">{{
      copied() === false ? t().share.copyFailed : copied() && hasMenu ? t().share.copied : ''
    }}</span>
  `,
})
export class ShareLink {
  protected readonly t = inject(I18nService).t;
  protected readonly hasMenu = hasShareMenu();

  readonly path = input.required<string>();
  readonly shared = input.required<Shared>();
  readonly name = input.required<string>();
  /** Starts again for another link. */
  protected readonly copied = linkedSignal<string, boolean | null>({
    source: this.path,
    computation: () => null,
  });

  protected async share(): Promise<void> {
    const url = shareUrl(this.path(), this.shared());
    if (!this.hasMenu || !(await openShareMenu({ title: this.name(), url }))) {
      this.copied.set(await copyLink(url));
    }
  }
}
