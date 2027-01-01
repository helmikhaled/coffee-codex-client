import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { firstValueFrom, map, Observable, of } from 'rxjs';
import { ComparisonAnswerDto, CupDto, LogCupResultDto, NewCup } from '../../contracts/cups.dto';
import { PlaceSummaryDto } from '../../contracts/search-results.dto';
import { AuthFacade } from '../../core/auth/auth.facade';
import { I18nService } from '../../core/i18n/i18n.service';
import { UserFacade } from '../../core/user/user.facade';
import { CatalogApiService } from '../search/catalog-api.service';
import { CupsApiService } from './cups-api.service';
import { GuestCupsService } from './guest-cups.service';

/** Someone's cups: in their account, or on this phone until they sign in. */
@Injectable({ providedIn: 'root' })
export class CupsFacade {
  private readonly auth = inject(AuthFacade);
  private readonly user = inject(UserFacade);
  private readonly i18n = inject(I18nService);
  private readonly api = inject(CupsApiService);
  private readonly catalogApi = inject(CatalogApiService);
  private readonly guestCups = inject(GuestCupsService);

  /** Undefined until we know whether the person is signed in. */
  readonly isGuest = computed(() =>
    this.auth.isLoading() ? undefined : !this.auth.isAuthenticated(),
  );

  /** Cups from before signing in that are not in the account yet. */
  readonly waitingCount = computed(() => (this.isGuest() === false ? this.guestCups.count() : 0));
  readonly importState = signal<'idle' | 'busy' | 'failed'>('idle');
  readonly importedCount = signal(0);

  /** Changes when the list has to be loaded again. Undefined while it is not ready. */
  readonly listKey = computed(() => {
    if (this.isGuest()) {
      return 'guest';
    }

    const id = this.user.profile()?.id;
    return id && this.importState() !== 'busy' ? `${id}/${this.importedCount()}` : undefined;
  });

  constructor() {
    effect(() => {
      if (this.isGuest() === false && this.user.profile()) {
        untracked(() => void this.importGuestCups());
      }
    });
  }

  list(): Observable<CupDto[]> {
    return this.isGuest() ? of(this.guestCups.cups()) : this.api.getMyCups();
  }

  log(cup: NewCup): Promise<LogCupResultDto> {
    if (this.isGuest()) {
      return Promise.resolve().then(() => this.guestCups.log(cup));
    }

    const { place, drink, recipe } = cup.subject;
    return firstValueFrom(
      this.api.logCup({
        placeId: place?.id ?? null,
        recipeId: recipe?.id ?? null,
        drinkId: drink?.id ?? null,
        customDrink: drink && !drink.id ? drink.name : null,
        addOns: cup.addOns,
        quickNotes: cup.quickNotes,
        reaction: cup.reaction,
        note: cup.note,
        isPrivate: cup.isPrivate,
        saveFirst: true,
      }),
    );
  }

  /** Moves a saved cup to where the answers put it. */
  compare(id: string, answers: ComparisonAnswerDto[]): Promise<LogCupResultDto> {
    return this.isGuest()
      ? Promise.resolve().then(() => this.guestCups.compare(id, answers))
      : firstValueFrom(this.api.compareCup(id, answers));
  }

  async setPrice(id: string, price: number): Promise<void> {
    if (this.isGuest()) {
      this.guestCups.setPrice(id, price);
    } else {
      await firstValueFrom(this.api.setPrice(id, price));
    }
  }

  async remove(id: string): Promise<void> {
    if (this.isGuest()) {
      this.guestCups.remove(id);
    } else {
      await firstValueFrom(this.api.removeCup(id));
    }
  }

  /** Members also find new places that nobody else has confirmed yet. */
  findPlaces(query: string): Observable<PlaceSummaryDto[]> {
    return this.isGuest()
      ? this.catalogApi.search(query, '').pipe(map((results) => results.places))
      : this.api.findPlaces(query);
  }

  getPlace(id: string): Observable<PlaceSummaryDto> {
    return this.isGuest() ? this.catalogApi.getPlace(id) : this.api.getPlace(id);
  }

  /** Comes back to the list, with the cups from this device in it. */
  signIn(): void {
    void this.auth.login(this.i18n.link('/my-list'));
  }

  /** Moves the cups on this phone into the account. Sending them again after a lost connection adds nothing twice. */
  async importGuestCups(): Promise<void> {
    const cups = this.guestCups.toImport();
    if (!cups.length || this.importState() === 'busy') {
      return;
    }

    this.importState.set('busy');
    try {
      const { imported, remaining } = await firstValueFrom(this.api.importCups(cups));
      this.guestCups.removeImported(cups, remaining);
      this.importedCount.update((count) => count + imported);
      this.importState.set('idle');
    } catch {
      this.importState.set('failed');
    }
  }
}
