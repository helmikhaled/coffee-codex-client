import { Location, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, map, Observable } from 'rxjs';
import {
  AddressCheckDto,
  PlaceDetailDto,
  PlaceOverviewDto,
  PlaceStatus,
  PlaceTwinDto,
} from '../../contracts/overview.dto';
import { googleMapsUrl } from '../search/google-maps-url';
import { OverviewApiService, Spot } from './overview-api.service';
import { SpotMap } from './spot-map';
import { attentionTexts, placeStatuses, placeSummary, toDates } from './overview-texts';

/** A phone that is less sure than this may mean the cafe next door, or another street. */
const maxAccuracyInMetres = 100;

interface Draft extends Spot {
  from: 'typed' | 'here' | 'address';
  /** What the moderator is asked about it. */
  question: string;
}

/** One cafe, with what a moderator can put right about it. */
@Component({
  selector: 'app-manage-place-page',
  imports: [NgTemplateOutlet, SpotMap],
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
  protected readonly typed = signal('');
  /** Shown on the map until the moderator says whether it is right. */
  protected readonly draft = signal<Draft | null>(null);
  /** Why the address has no spot. */
  protected readonly addressProblem = signal('');

  protected readonly attentionTexts = attentionTexts;
  protected readonly placeStatuses = placeStatuses;
  protected readonly summary = placeSummary;
  protected readonly dates = toDates;
  protected readonly mapsUrl = googleMapsUrl;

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

  /** It stays when the address changes, so the street does not matter. */
  protected hasExactSpot({ place, isStreetPosition }: PlaceDetailDto): boolean {
    return place.hasPosition && !isStreetPosition;
  }

  /** Two numbers, such as "3.13012, 101.67123" from Google Maps. */
  protected showTyped(): void {
    this.clear();
    const [latitude, longitude] = this.typed().match(/\d+\.\d{4,}/g) ?? [];
    if (!latitude || !longitude) {
      this.problem.set('Paste two numbers with all their digits, such as 3.13012, 101.67123.');
    } else if (!isNearKlangValley(+latitude, +longitude)) {
      this.problem.set(
        'These numbers are not in Klang Valley. The one that starts with 3 or 2 goes first.',
      );
    } else {
      this.draft.set({
        from: 'typed',
        latitude: +latitude,
        longitude: +longitude,
        question: 'Is the pin on the cafe?',
      });
    }
  }

  protected async checkAddress(): Promise<void> {
    this.clear();
    this.isSaving.set(true);
    try {
      const id = this.id();
      const check = await firstValueFrom(this.api.checkAddress(id, this.address().trim()));
      if (id !== this.id()) {
        return;
      }

      if (check.latitude !== null && check.longitude !== null) {
        this.draft.set({
          from: 'address',
          latitude: check.latitude,
          longitude: check.longitude,
          question: `The pin is the middle of ${check.found}. Is the cafe there, or close by?`,
        });
      } else {
        this.addressProblem.set(whyNotFound(check));
      }
    } catch (error) {
      this.problem.set(refusal(error) ?? 'The address could not be checked. Please try again.');
    } finally {
      this.isSaving.set(false);
    }
  }

  /** @param withSpot Whether the spot on the map is right. */
  protected async saveAddress(withSpot: boolean): Promise<void> {
    const isSaved = await this.save(
      this.api.setAddress(this.id(), this.address().trim(), withSpot ? this.draft() : null),
      (detail) =>
        detail?.place.hasPosition
          ? 'The address is saved, and the cafe shows for “near me”.'
          : 'The address is saved. The cafe still needs a spot to show for “near me”.',
    );
    if (isSaved) {
      this.draft.set(null);
      this.addressProblem.set('');
    }
  }

  protected findHere(): void {
    this.clear();
    this.isSaving.set(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        this.isSaving.set(false);
        if (coords.accuracy > maxAccuracyInMetres) {
          this.problem.set(
            `Your phone is only sure to within ${Math.round(coords.accuracy)} m. Go outside for a moment and try again.`,
          );
        } else {
          this.draft.set({
            from: 'here',
            latitude: coords.latitude,
            longitude: coords.longitude,
            question: `Your phone is sure to within ${Math.round(coords.accuracy)} m. Is the pin on the cafe?`,
          });
        }
      },
      () => {
        this.isSaving.set(false);
        this.problem.set('Your location was not shared. Allow it in the browser and try again.');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  protected async saveSpot(spot: Draft): Promise<void> {
    const isSaved = await this.save(
      this.api.setPosition(this.id(), spot, spot.from === 'typed'),
      () => 'The spot is saved, and the cafe shows for “near me”.',
    );
    if (isSaved) {
      this.draft.set(null);
      this.typed.set('');
    }
  }

  private clear(): void {
    this.message.set('');
    this.problem.set('');
    this.addressProblem.set('');
    this.draft.set(null);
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
      this.problem.set(refusal(error) ?? 'It was not saved. Please try again.');
      return false;
    } finally {
      this.isSaving.set(false);
    }
  }
}

function refusal(error: unknown): string | null {
  return error instanceof HttpErrorResponse && [400, 409].includes(error.status)
    ? (error.error?.detail ?? null)
    : null;
}

/** Catches a mix-up before the map shows another country. The service has the exact rule. */
function isNearKlangValley(latitude: number, longitude: number): boolean {
  return latitude > 2.5 && latitude < 3.7 && longitude > 100.9 && longitude < 102.2;
}

function whyNotFound({ unknown, tooLong, hasAnswer }: AddressCheckDto): string {
  if (!hasAnswer) {
    return 'The map did not answer. Wait a moment and check again.';
  }

  const names = (list: string[]) => list.map((name) => `“${name}”`).join(' or ');
  const reasons = [
    ...(unknown.length ? [`The map has no ${names(unknown)} in this area.`] : []),
    ...(tooLong.length
      ? [
          `${names(tooLong)} is too long, or there is more than one, so the map cannot say where the cafe is.`,
        ]
      : []),
  ];
  return reasons.length
    ? `${reasons.join(' ')} Check the spelling, or use one of the two ways above.`
    : 'There is no street in this address. Write it like “5, Jalan Telawi 3”.';
}
