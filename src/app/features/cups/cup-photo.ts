import { ChangeDetectionStrategy, Component, inject, input, linkedSignal, signal } from '@angular/core';
import { CupDto } from '../../contracts/cups.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { MemberPhoto } from '../photos/member-photo';
import { PhotoPicker } from '../photos/photo-picker';
import { PhotoProblem, photoProblem } from '../photos/photo-problem';
import { PhotosService } from '../photos/photos.service';

/** Shows, adds, changes or removes the photo of a cup in someone's account. */
@Component({
  selector: 'app-cup-photo',
  imports: [MemberPhoto, PhotoPicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    @if (photoId(); as id) {
      <app-member-photo class="mt-2 h-40 w-40" [url]="'/photos/' + id" [alt]="t().photo.of(cup().drink)" />
    }
    <div class="mt-2 flex flex-wrap items-center gap-x-4">
      <app-photo-picker
        [label]="isBusy() ? t().photo.saving : photoId() ? t().photo.change : t().photo.add"
        [name]="photoId() ? t().photo.changeOf(cup().drink) : t().photo.addTo(cup().drink)"
        [isBusy]="isBusy()"
        [isPlain]="isPlain()"
        (picked)="save($event)"
      />
      @if (photoId()) {
        <button type="button" class="min-h-11 text-sm underline" [disabled]="isBusy()" (click)="remove()">{{ t().photo.remove }}</button>
      }
    </div>
    @if (problem(); as kind) {
      <p role="alert" class="problem">{{ t().photo[kind] }}</p>
    }
  `,
})
export class CupPhoto {
  private readonly photos = inject(PhotosService);
  protected readonly t = inject(I18nService).t;

  readonly cup = input.required<CupDto>();
  readonly isPlain = input(false);

  protected readonly photoId = linkedSignal(() => this.cup().photoId);
  protected readonly isBusy = signal(false);
  protected readonly problem = signal<PhotoProblem | null>(null);

  protected save(file: File): Promise<void> {
    return this.change(() => this.photos.setCupPhoto(this.cup().id, file));
  }

  protected remove(): Promise<void> {
    return this.change(() => this.photos.removeCupPhoto(this.cup().id).then(() => null));
  }

  private async change(action: () => Promise<string | null>): Promise<void> {
    this.isBusy.set(true);
    this.problem.set(null);
    try {
      this.photoId.set(await action());
    } catch (error) {
      this.problem.set(photoProblem(error));
    } finally {
      this.isBusy.set(false);
    }
  }
}
