import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  InjectionToken,
  input,
  signal,
} from '@angular/core';
import { CupDto } from '../../contracts/cups.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { drinkSlug } from '../find/glass-look';
import { WhereService } from '../find/where.service';
import { copyLink, openShareMenu, shareUrl } from './share';

/** Drawing is only downloaded when someone shares a cup. */
export const LOAD_CUP_PICTURE = new InjectionToken('LOAD_CUP_PICTURE', {
  providedIn: 'root',
  factory: () => () => import('./cup-picture'),
});

/** Makes a picture of a cup on this device, shows it, and hands it to another app. */
@Component({
  selector: 'app-share-cup',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (preview(); as url) {
      <img [src]="url" [alt]="t().share.pictureOf(cup().drink)" class="w-48 rounded" />
      <button type="button" class="btn-primary mt-4" (click)="send()">
        {{ canSend() ? t().share.sharePicture : t().share.savePicture }}
      </button>
      <p class="mt-2 text-soft">{{ t().share.pictureHelp }}</p>
    } @else {
      <button type="button" class="btn-outline" [disabled]="isDrawing()" (click)="draw()">
        {{ t().share.shareCup }}
      </button>
    }
    <p role="status" class="mt-2 empty:hidden">{{ message() }}</p>
  `,
})
export class ShareCup {
  private readonly i18n = inject(I18nService);
  private readonly where = inject(WhereService);
  private readonly loadPicture = inject(LOAD_CUP_PICTURE);
  protected readonly t = this.i18n.t;

  readonly cup = input.required<CupDto>();
  /** The slug of its drink, or null for a drink that is not on the list. */
  readonly slug = input<string | null>(null);

  private readonly file = signal<File | null>(null);
  protected readonly preview = signal<string | null>(null);
  protected readonly isDrawing = signal(false);
  protected readonly message = signal('');
  protected readonly canSend = computed(() => {
    const file = this.file();
    return !!file && !!navigator.canShare?.({ files: [file] });
  });
  private readonly url = computed(() => {
    const slug = this.slug() ?? drinkSlug(this.cup().drink);
    const area = this.where.areaSlug(this.cup().area);
    const path = slug ? `/drinks/${slug}${area ? `/near/${area}` : ''}` : '/';
    return shareUrl(this.i18n.link(path), 'cup');
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.preview() && URL.revokeObjectURL(this.preview()!));
  }

  protected async draw(): Promise<void> {
    const cup = this.cup();
    this.isDrawing.set(true);
    this.message.set('');
    try {
      const { drawCup } = await this.loadPicture();
      const file = await drawCup(
        {
          drink: cup.drink,
          slug: this.slug() ?? drinkSlug(cup.drink),
          addOns: this.i18n.addOns(cup.addOns),
          where: this.i18n.where(cup),
          score: this.i18n.score(cup.score),
          quickNotes: cup.quickNotes.map((note) => this.t().quickNote[note]).join(', '),
        },
        document.querySelector<SVGElement>('app-drink-glass svg'),
      );
      this.file.set(file);
      this.preview.set(URL.createObjectURL(file));
    } catch {
      this.message.set(this.t().share.pictureFailed);
    } finally {
      this.isDrawing.set(false);
    }
  }

  /** The picture has no link that can be tapped, so the link goes along or is copied. */
  protected async send(): Promise<void> {
    const file = this.file()!;
    this.message.set('');
    if (this.canSend() && (await openShareMenu({ files: [file], text: this.url() }))) {
      return;
    }

    const link = document.createElement('a');
    link.href = this.preview()!;
    link.download = file.name;
    link.click();
    this.message.set(
      (await copyLink(this.url())) ? this.t().share.savedAndCopied : this.t().share.saved,
    );
  }
}
