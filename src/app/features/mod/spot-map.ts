import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

/** About 350 m to each side, so the names of the streets around it show. */
const reach = 0.003;

/** A small OpenStreetMap with a pin. */
@Component({
  selector: 'app-spot-map',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <iframe
      [src]="url()"
      title="Map with a pin"
      loading="lazy"
      class="h-72 w-full rounded-2xl border border-line"
    ></iframe>
  `,
})
export class SpotMap {
  private readonly sanitizer = inject(DomSanitizer);

  readonly latitude = input.required<number>();
  readonly longitude = input.required<number>();

  protected readonly url = computed(() => {
    const [latitude, longitude] = [Number(this.latitude()), Number(this.longitude())];
    const box = [longitude - reach, latitude - reach, longitude + reach, latitude + reach];
    // Safe, as only numbers go into the address.
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.openstreetmap.org/export/embed.html?bbox=${box.map((side) => side.toFixed(5)).join('%2C')}&layer=mapnik&marker=${latitude.toFixed(6)}%2C${longitude.toFixed(6)}`,
    );
  });
}
