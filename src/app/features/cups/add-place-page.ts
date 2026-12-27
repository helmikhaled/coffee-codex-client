import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, ElementRef, inject, input, signal, untracked, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AddPlaceDto } from '../../contracts/cups.dto';
import { PlaceKind, PlaceSummaryDto } from '../../contracts/search-results.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserFacade } from '../../core/user/user.facade';
import { CatalogApiService } from '../search/catalog-api.service';
import { CupsApiService } from './cups-api.service';

@Component({
  selector: 'app-add-place-page',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './add-place-page.html',
})
export class AddPlacePage {
  private readonly cupsApi = inject(CupsApiService);
  private readonly catalogApi = inject(CatalogApiService);
  private readonly router = inject(Router);
  protected readonly user = inject(UserFacade);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly kinds: readonly PlaceKind[] = ['Kopitiam', 'Specialty', 'Mamak', 'ChainOutlet', 'Other'];

  /** What the person searched for before coming here: a name, or a Google link. */
  readonly name = input<string>();
  protected readonly startsWithLink = computed(() => /https?:\/\//i.test(this.name() ?? ''));
  private readonly nameField = viewChild.required<ElementRef<HTMLInputElement>>('nameField');
  private readonly kindField = viewChild.required<ElementRef<HTMLSelectElement>>('kindField');
  private readonly areaField = viewChild.required<ElementRef<HTMLSelectElement>>('areaField');
  private readonly addressField = viewChild.required<ElementRef<HTMLInputElement>>('addressField');
  protected readonly linkState = signal<'none' | 'reading' | 'read' | 'outside' | 'failed'>('none');
  /** Undefined until a link was read, then the area it gave, if any. */
  protected readonly linkArea = signal<string | null | undefined>(undefined);

  protected readonly areas = rxResource({ stream: () => this.catalogApi.getAreas() });
  protected readonly position = signal<{ latitude: number; longitude: number } | null>(null);
  protected readonly positionState = signal<'none' | 'finding' | 'failed'>('none');
  protected readonly similar = signal<PlaceSummaryDto[]>([]);
  /** The one in the list is this place, so it cannot be added again. */
  protected readonly isSame = signal(false);
  protected readonly isSaving = signal(false);
  protected readonly problem = signal<'limit' | 'invalid' | 'failed' | null>(null);

  constructor() {
    effect(() => {
      if (this.startsWithLink()) {
        void this.readLink(this.name()!);
      }
    });
  }

  protected pasteLink(event: ClipboardEvent, field: HTMLInputElement): void {
    const text = event.clipboardData?.getData('text') ?? '';
    if (/https?:\/\//i.test(text)) {
      event.preventDefault();
      field.value = text.replace(/\s+/g, ' ').trim();
      void this.readLink(text);
    }
  }

  /** Fills in the form. The person checks it and adds the place. */
  protected async readLink(link: string): Promise<void> {
    if (!link.trim() || untracked(this.linkState) === 'reading') {
      return;
    }

    this.linkState.set('reading');
    try {
      const place = await firstValueFrom(this.cupsApi.readPlaceLink(link));
      if (place.isOutside) {
        this.linkState.set('outside');
        return;
      }

      this.nameField().nativeElement.value = place.name;
      this.kindField().nativeElement.value = place.kind;
      this.linkArea.set(place.areaSlug);
      this.areaField().nativeElement.value = place.areaSlug ?? '';
      this.addressField().nativeElement.value = place.address ?? '';
      this.similar.set([]);
      this.linkState.set('read');
    } catch {
      this.linkState.set('failed');
    }
  }

  protected usePosition(): void {
    this.positionState.set('finding');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.position.set({ latitude: coords.latitude, longitude: coords.longitude });
        this.positionState.set('none');
      },
      () => this.positionState.set('failed'),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  protected async save(name: string, kind: string, areaSlug: string, address: string, isDifferent = false): Promise<void> {
    if (this.isSaving()) {
      return;
    }

    this.isSaving.set(true);
    this.problem.set(null);
    try {
      const place: AddPlaceDto = {
        name,
        kind: kind as PlaceKind,
        areaSlug,
        address,
        latitude: this.position()?.latitude ?? null,
        longitude: this.position()?.longitude ?? null,
        isDifferent,
      };
      const result = await firstValueFrom(this.cupsApi.addPlace(place));
      this.similar.set(result.similar);
      this.isSame.set(result.isSame);
      if (result.added) {
        await this.router.navigate([this.i18n.link('/log')], { queryParams: { place: result.added.id } });
      }
    } catch (error) {
      const status = error instanceof HttpErrorResponse ? error.status : 0;
      this.problem.set(status === 429 ? 'limit' : status === 400 ? 'invalid' : 'failed');
    } finally {
      this.isSaving.set(false);
    }
  }
}
