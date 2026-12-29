import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { DrinkWhereDto } from '../../contracts/search-results.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { CatalogApiService } from '../search/catalog-api.service';

const areaKey = 'coffee-codex-area';
/** The choice for the person's own position, next to the slugs of areas. */
export const nearMe = 'me';

/** Where to look for cafes. The area is remembered on this device. The position is not. */
@Injectable({ providedIn: 'root' })
export class WhereService {
  private readonly catalogApi = inject(CatalogApiService);
  private readonly t = inject(I18nService).t;

  private readonly storage = inject(DOCUMENT).defaultView?.localStorage;
  readonly where = signal<DrinkWhereDto>({ area: this.storage?.getItem(areaKey) || undefined });
  readonly positionState = signal<'none' | 'finding' | 'failed'>('none');
  readonly areas = rxResource({ stream: () => this.catalogApi.getAreas() });

  /** An area, the position, or empty for anywhere. */
  readonly choice = computed(() => (this.where().latitude ? nearMe : (this.where().area ?? '')));
  /** Without its preposition, such as "me" or "Bangsar". */
  readonly name = computed(() => {
    const choice = this.choice();
    const area = this.areas.hasValue() ? this.areas.value().find((option) => option.slug === choice)?.name : undefined;
    return choice === nearMe ? this.t().find.me : choice ? (area ?? '…') : this.t().find.anywhere;
  });
  /** Such as "near Bangsar" or "in Klang Valley". */
  readonly phrase = computed(() => {
    const t = this.t().find;
    return this.choice() === nearMe ? t.nearYou : (this.choice() ? t.near : t.in) + this.name();
  });

  /** The area this person chose before, also while they look at another one from a link. */
  readonly mine = signal(this.storage?.getItem(areaKey) ?? '');

  /** Shows the area of a link that someone shared, without remembering it. */
  visit(area: string): void {
    this.positionState.set('none');
    this.where.set({ area });
  }

  areaSlug(name: string | null | undefined): string | undefined {
    return this.areas.hasValue()
      ? this.areas.value().find((area) => area.name === name)?.slug
      : undefined;
  }

  choose(choice: string): void {
    if (choice === nearMe) {
      this.findPosition();
      return;
    }

    this.positionState.set('none');
    this.storage?.setItem(areaKey, choice);
    this.mine.set(choice);
    this.where.set({ area: choice || undefined });
  }

  private findPosition(): void {
    this.positionState.set('finding');
    // Another choice in the meantime counts more than a late position.
    const isWaiting = () => this.positionState() === 'finding';
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (isWaiting()) {
          this.where.set({ latitude: coords.latitude, longitude: coords.longitude });
          this.positionState.set('none');
        }
      },
      () => isWaiting() && this.positionState.set('failed'),
      { timeout: 15000, maximumAge: 60000 },
    );
  }
}
