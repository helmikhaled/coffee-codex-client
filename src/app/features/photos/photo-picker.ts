import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

/** A button that opens the phone's camera or photo library, or the computer's files. */
@Component({
  selector: 'app-photo-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-block' },
  template: `
    <label
      class="relative cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink"
      [class]="isPlain() ? 'inline-flex min-h-11 items-center text-sm underline' : 'btn-outline'"
      [class.opacity-60]="isBusy()"
    >
      {{ label() }}
      <input
        #field
        type="file"
        accept="image/*"
        class="sr-only"
        [attr.aria-label]="name() || null"
        [disabled]="isBusy()"
        (change)="pick(field)"
      />
    </label>
  `,
})
export class PhotoPicker {
  readonly label = input.required<string>();
  /** Says which photo it is about, when there are several on a page. */
  readonly name = input('');
  readonly isBusy = input(false);
  /** Looks like a link instead of a button. */
  readonly isPlain = input(false);
  readonly picked = output<File>();

  protected pick(field: HTMLInputElement): void {
    const file = field.files?.[0];
    // So that choosing the same file again counts too.
    field.value = '';
    if (file) {
      this.picked.emit(file);
    }
  }
}
