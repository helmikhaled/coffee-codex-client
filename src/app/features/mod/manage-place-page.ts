import { Location } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, map, Observable } from 'rxjs';
import {
  PlaceDetailDto,
  PlaceOverviewDto,
  PlaceStatus,
  PlaceTwinDto,
} from '../../contracts/overview.dto';
import { googleMapsUrl } from '../search/google-maps-url';
import { OverviewApiService } from './overview-api.service';
import { attentionTexts, placeStatuses, placeSummary, toDates } from './overview-texts';

/** A phone that is less sure than this may mean the cafe next door, or another street. */
const maxAccuracyInMetres = 100;

/** One cafe, with what a moderator can put right about it. */
@Component({
  selector: 'app-manage-place-page',
  host: { class: 'block max-w-2xl' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './manage-place-page.html',
})
export class ManagePlacePage {
  private readonly api = inject(OverviewApiService);
  private readonly location = inject(Location);
  private readonly router = inject(Router);

  private readonly id = toSignal(
    inject(ActivatedRoute).paramMap.pipe(map((params) => params.get('id')!)),
    { requireSync: true },
  );
  protected readonly found = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.api.getPlace(params),
  });
  /** Stays in sight while it loads again after a change. */
  protected readonly detail = linkedSignal<PlaceDetailDto | undefined, PlaceDetailDto | undefined>({
    source: () => (this.found.hasValue() ? this.found.value() : undefined),
    computation: (found, previous) =>
      found ?? (previous?.value?.place.id === this.id() ? previous?.value : undefined),
  });
  protected readonly address = linkedSignal(() => this.detail()?.place.address ?? '');

  protected readonly isSaving = signal(false);
  protected readonly message = signal('');
  protected readonly problem = signal('');
  /** Where the moderator stands, until they save it. */
  protected readonly here = signal<GeolocationCoordinates | null>(null);

  protected readonly attentionTexts = attentionTexts;
  protected readonly placeStatuses = placeStatuses;
  protected readonly summary = placeSummary;
  protected readonly dates = toDates;
  protected readonly mapsUrl = googleMapsUrl;
  protected readonly round = Math.round;

  /** The exact spot, as two cafes with the same name give the same search on Google Maps. */
  protected spotUrl(spot: { latitude: number | null; longitude: number | null }): string {
    return `https://www.google.com/maps/search/?api=1&query=${spot.latitude},${spot.longitude}`;
  }

  protected distance({ metres, isRoughly }: PlaceTwinDto): string {
    if (metres === null) {
      return 'We do not know how far apart they are';
    }

    const far = metres < 1000 ? `${metres} m` : `${(metres / 1000).toFixed(1)} km`;
    return `${isRoughly ? 'Roughly ' : ''}${far} apart`;
  }

  /** Back to the list as it was. */
  protected goBack(): void {
    if (this.router.lastSuccessfulNavigation()?.previousNavigation) {
      this.location.back();
    } else {
      void this.router.navigate(['/admin/overview']);
    }
  }

  protected setStatus(name: string, status: PlaceStatus): Promise<boolean> {
    const texts = {
      Active: `${name} shows to everyone.`,
      Closed: `${name} is marked as closed.`,
      Hidden: `${name} is hidden.`,
      Pending: '',
    };
    return this.save(this.api.setStatus(this.id(), status), () => texts[status]);
  }

  protected keepThis(twin: PlaceTwinDto): Promise<boolean> {
    return this.save(
      this.api.setStatus(twin.place.id, 'Hidden', this.id()),
      () => 'The other one is hidden. This one stays.',
    );
  }

  protected keepOther(twin: PlaceTwinDto): Promise<boolean> {
    return this.save(
      this.api.setStatus(this.id(), 'Hidden', twin.place.id),
      () => 'This one is hidden. The other one stays.',
    );
  }

  /** Whether hiding it would lose more. */
  protected isBetter(one: PlaceOverviewDto, other: PlaceOverviewDto): boolean {
    return one.cups === other.cups ? one.drinks > other.drinks : one.cups > other.cups;
  }

  protected bothAreReal(twin: PlaceTwinDto): Promise<boolean> {
    return this.save(
      this.api.setDifferent(this.id(), twin.place.id),
      () => 'Both stay, and we will not ask again.',
    );
  }

  protected saveAddress(): Promise<boolean> {
    return this.save(this.api.setAddress(this.id(), this.address().trim()), (detail) =>
      detail?.latitude
        ? 'The address is saved, and the cafe shows for “near me”.'
        : 'The address is saved, but its street is not on the map. Someone at the cafe can use “I’m here now”.',
    );
  }

  protected findHere(): void {
    this.message.set('');
    this.problem.set('');
    this.here.set(null);
    this.isSaving.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.isSaving.set(false);
        if (coords.accuracy > maxAccuracyInMetres) {
          this.problem.set(
            `Your phone is only sure to within ${Math.round(coords.accuracy)} m. Go outside for a moment and try again.`,
          );
        } else {
          this.here.set(coords);
        }
      },
      () => {
        this.isSaving.set(false);
        this.problem.set('Your location was not shared. Allow it in the browser and try again.');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  protected async saveHere(here: GeolocationCoordinates): Promise<void> {
    const isSaved = await this.save(
      this.api.setPosition(this.id(), here.latitude, here.longitude),
      () => 'The spot is saved, and the cafe shows for “near me”.',
    );
    if (isSaved) {
      this.here.set(null);
    }
  }

  /** @param getMessage Gets the cafe as it is after the change. */
  private async save(
    change: Observable<void>,
    getMessage: (detail: PlaceDetailDto | undefined) => string,
  ): Promise<boolean> {
    this.isSaving.set(true);
    this.message.set('');
    this.problem.set('');
    try {
      await firstValueFrom(change);
      const id = this.id();
      const detail = await firstValueFrom(this.api.getPlace(id)).catch(() => undefined);
      if (id !== this.id()) {
        return true;
      }

      if (detail) {
        this.found.set(detail);
      } else {
        this.found.reload();
      }
      this.message.set(getMessage(detail));
      return true;
    } catch (error) {
      const isRefused = error instanceof HttpErrorResponse && [400, 409].includes(error.status);
      this.problem.set((isRefused && error.error?.detail) || 'It was not saved. Please try again.');
      return false;
    } finally {
      this.isSaving.set(false);
    }
  }
}
