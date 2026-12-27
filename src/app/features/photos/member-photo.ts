import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { photoId, PhotosService } from './photos.service';

/** A photo that only its owner or a moderator may see. An image tag cannot sign in, so it is loaded first. */
@Component({
  selector: 'app-member-photo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block overflow-hidden bg-ink/10 ' },
  template: `
    @if (source(); as src) {
      <img [src]="src" [alt]="alt()" class="h-full w-full object-cover" />
    }
  `,
})
export class MemberPhoto {
  private readonly photos = inject(PhotosService);

  readonly url = input.required<string>();
  readonly alt = input.required<string>();
  /** The photo is no longer there. */
  readonly missing = output();

  protected readonly source = signal<string | null>(null);
  private readonly isNear = signal(typeof IntersectionObserver === 'undefined');

  constructor() {
    if (!this.isNear()) {
      // A long list should not load all of its photos at once.
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            this.isNear.set(true);
            observer.disconnect();
          }
        },
        { rootMargin: '300px' },
      );
      observer.observe(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
      inject(DestroyRef).onDestroy(() => observer.disconnect());
    }

    effect((onCleanup) => {
      const [url, isNear] = [this.url(), this.isNear()];
      const id = photoId(url);
      this.source.set(id ? null : url);
      if (!id || !isNear) {
        return;
      }

      let address: string | undefined;
      const loading = this.photos.load(id).subscribe({
        next: (photo) => {
          address = URL.createObjectURL(photo);
          this.source.set(address);
        },
        error: (error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 404) {
            this.missing.emit();
          }
        },
      });
      onCleanup(() => {
        loading.unsubscribe();
        if (address) {
          URL.revokeObjectURL(address);
        }
      });
    });
  }
}
