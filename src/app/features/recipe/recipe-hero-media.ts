import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';
import { ImageDto } from '../../contracts/recipe-detail.dto';

@Component({
  selector: 'app-recipe-hero-media',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
  },
  template: `
    <section class="mx-auto w-full space-y-1 sm:max-w-[32rem] lg:max-w-none" [attr.aria-label]="t().recipe.photos" role="region">
      <div
        class="relative w-full touch-pan-y overflow-hidden"
        [attr.tabindex]="hasMultipleImages() ? '0' : null"
        (keydown.arrowleft)="showPreviousImage()"
        (keydown.arrowright)="showNextImage()"
        (touchstart)="onTouchStart($event)"
        (touchmove)="onTouchMove($event)"
        (touchend)="onTouchEnd($event)"
        (touchcancel)="onTouchCancel()"
      >
        <div class="aspect-[4/5]">
          @if (activeImage(); as image) {
            @if (canRenderImage(image.url)) {
              <img
                [src]="image.url"
                [alt]="imageAlt(image)"
                class="photo-melt h-full w-full object-cover transition-opacity duration-300"
                [attr.loading]="activeIndex() === 0 ? 'eager' : 'lazy'"
                [attr.fetchpriority]="activeIndex() === 0 ? 'high' : null"
                decoding="async"
                (error)="markImageError(image.url)"
              />
            } @else {
              <div class="flex h-full items-end bg-ink/5 p-6">
                <p class="max-w-xs font-semibold">
                  {{ fallbackLabel(image) }}
                </p>
              </div>
            }
          } @else {
            <div class="flex h-full items-end bg-ink/5 p-6">
              <p class="max-w-xs font-semibold">
                {{ t().recipe.noPhotos }}
              </p>
            </div>
          }
        </div>

        @if (hasMultipleImages()) {
          <div
            class="pointer-events-none absolute inset-0 flex items-center justify-between px-3 sm:px-4"
          >
            <button
              type="button"
              class="pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-page text-ink hover:bg-ink hover:text-page"
              [attr.aria-label]="t().recipe.previousPhoto"
              (click)="showPreviousImage()"
            >
              <span aria-hidden="true">&#8592;</span>
            </button>
            <button
              type="button"
              class="pointer-events-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-page text-ink hover:bg-ink hover:text-page"
              [attr.aria-label]="t().recipe.nextPhoto"
              (click)="showNextImage()"
            >
              <span aria-hidden="true">&#8594;</span>
            </button>
          </div>
        }
      </div>

      @if (hasMultipleImages()) {
        <div
          class="flex items-center justify-center"
          role="group"
          [attr.aria-label]="t().recipe.photoList"
        >
          @for (image of carouselImages(); track image.url + '-' + image.order; let i = $index) {
            <button
              type="button"
              class="flex h-11 w-11 items-center justify-center rounded-full"
              [attr.aria-label]="indicatorLabel(i)"
              [attr.aria-current]="i === activeIndex() ? 'true' : null"
              (click)="selectImage(i)"
            >
              <span
                class="h-3 w-3 rounded-full border transition-colors"
                [class]="i === activeIndex() ? 'border-ink bg-ink  ' : 'border-line '"
              ></span>
            </button>
          }
        </div>
      }
    </section>
  `,
})
export class RecipeHeroMedia {
  protected readonly t = inject(I18nService).t;

  private static readonly SWIPE_THRESHOLD_PX = 48;

  /**
   * Contract:
   * - `images` must already be ordered by backend position ASC.
   * - Empty array renders an explicit no-image fallback.
   * - One image renders as a static hero image (no carousel controls).
   * - Two or more images enable carousel navigation and pagination controls.
   */
  images = input.required<ImageDto[]>();
  title = input('');

  private readonly imageErrors = signal<Record<string, boolean>>({});
  private readonly selectedIndex = signal(0);
  private touchStart: { x: number; y: number } | null = null;
  private touchCurrent: { x: number; y: number } | null = null;
  private readonly imageSetKey = computed(() =>
    this.carouselImages()
      .map((image) => `${image.url}|${image.order}`)
      .join('||'),
  );
  readonly carouselImages = computed(() => {
    const incoming = this.images();
    if (!Array.isArray(incoming)) {
      return [];
    }

    return incoming.filter((image): image is ImageDto => !!image);
  });

  readonly activeIndex = computed(() => {
    const imagesLength = this.carouselImages().length;
    if (imagesLength === 0) {
      return 0;
    }

    const index = this.selectedIndex();
    if (index >= imagesLength) {
      return imagesLength - 1;
    }

    if (index < 0) {
      return 0;
    }

    return index;
  });

  readonly activeImage = computed(() => {
    const images = this.carouselImages();
    return images[this.activeIndex()] ?? null;
  });

  readonly hasMultipleImages = computed(() => this.carouselImages().length > 1);

  constructor() {
    effect(() => {
      this.imageSetKey();
      this.selectedIndex.set(0);
    });
  }

  showPreviousImage(): void {
    this.moveBy(-1);
  }

  showNextImage(): void {
    this.moveBy(1);
  }

  onTouchStart(event: TouchEvent): void {
    if (!this.hasMultipleImages()) {
      return;
    }

    const touch = event.changedTouches.item(0);
    if (!touch) {
      return;
    }

    this.touchStart = { x: touch.clientX, y: touch.clientY };
    this.touchCurrent = this.touchStart;
  }

  onTouchMove(event: TouchEvent): void {
    if (!this.touchStart) {
      return;
    }

    const touch = event.changedTouches.item(0);
    if (!touch) {
      return;
    }

    this.touchCurrent = { x: touch.clientX, y: touch.clientY };
  }

  onTouchEnd(event: TouchEvent): void {
    if (!this.touchStart || !this.hasMultipleImages()) {
      this.onTouchCancel();
      return;
    }

    const touch = event.changedTouches.item(0);
    const endPoint = touch ? { x: touch.clientX, y: touch.clientY } : this.touchCurrent;
    if (!endPoint) {
      this.onTouchCancel();
      return;
    }

    const deltaX = endPoint.x - this.touchStart.x;
    const deltaY = endPoint.y - this.touchStart.y;
    const horizontalDistance = Math.abs(deltaX);
    const verticalDistance = Math.abs(deltaY);

    this.onTouchCancel();

    if (
      horizontalDistance < RecipeHeroMedia.SWIPE_THRESHOLD_PX ||
      horizontalDistance <= verticalDistance
    ) {
      return;
    }

    if (deltaX < 0) {
      this.showNextImage();
      return;
    }

    this.showPreviousImage();
  }

  onTouchCancel(): void {
    this.touchStart = null;
    this.touchCurrent = null;
  }

  private moveBy(offset: -1 | 1): void {
    const count = this.carouselImages().length;
    if (count < 2) {
      return;
    }

    const nextIndex = (this.activeIndex() + offset + count) % count;
    this.selectedIndex.set(nextIndex);
  }

  selectImage(index: number): void {
    const clamped = Math.max(0, Math.min(index, this.carouselImages().length - 1));
    this.selectedIndex.set(clamped);
  }

  markImageError(url: string): void {
    if (!url) {
      return;
    }

    this.imageErrors.update((current) => ({ ...current, [url]: true }));
  }

  canRenderImage(url: string): boolean {
    if (!url) {
      return false;
    }

    return !this.imageErrors()[url];
  }

  imageAlt(image: ImageDto): string {
    const caption = image.caption?.trim();
    if (caption) {
      return caption;
    }

    const title = this.title().trim();
    if (title) {
      return this.t().recipe.photoOf(title);
    }

    return this.t().recipe.photos;
  }

  indicatorLabel(index: number): string {
    return this.t().recipe.photoNumber(index + 1, this.carouselImages().length);
  }

  fallbackLabel(image: ImageDto): string {
    const caption = image.caption?.trim();
    if (caption) {
      return this.t().recipe.photoUnavailable(caption);
    }

    const title = this.title().trim();
    if (title) {
      return this.t().recipe.photoUnavailable(title);
    }

    return this.t().recipe.noPhotos;
  }
}
