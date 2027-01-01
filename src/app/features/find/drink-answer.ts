import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import {
  ComparisonAnswerDto,
  ComparisonResult,
  LogCupResultDto,
  Reaction,
} from '../../contracts/cups.dto';
import {
  DrinkPlaceDto,
  DrinkPlacesDto,
  DrinkSummaryDto,
  PlaceSummaryDto,
} from '../../contracts/search-results.dto';
import { AuthFacade } from '../../core/auth/auth.facade';
import { I18nService } from '../../core/i18n/i18n.service';
import { CupsApiService } from '../cups/cups-api.service';
import { CupsFacade } from '../cups/cups.facade';
import { googleMapsUrl } from '../search/google-maps-url';
import { WhereService } from './where.service';

/** The cafes for a drink and how we know, a question about one we are not sure of, and a way to rate a cup. */
@Component({
  selector: 'app-drink-answer',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './drink-answer.html',
})
export class DrinkAnswer {
  private readonly auth = inject(AuthFacade);
  private readonly cupsApi = inject(CupsApiService);
  protected readonly cups = inject(CupsFacade);
  protected readonly whereService = inject(WhereService);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly mapsUrl = googleMapsUrl;
  protected readonly reactions: readonly Reaction[] = ['Loved', 'Fine', 'NotForMe'];

  readonly found = input.required<DrinkPlacesDto | undefined>();
  readonly hasFailed = input(false);
  readonly retry = output<void>();

  /** Everything below starts again for another drink. */
  private readonly slug = computed(() => this.found()?.drink.slug);
  protected readonly drinkName = computed(() =>
    this.i18n.drinkName(this.found()?.drink.name ?? ''),
  );
  protected readonly hasWinner = computed(
    () => !!this.found()?.places.some((item) => item.drinkRating !== null),
  );
  protected readonly isAll = linkedSignal({ source: this.found, computation: () => false });
  protected readonly shown = computed(() =>
    (this.found()?.places ?? []).slice(0, this.isAll() ? undefined : 5),
  );

  /** Cafes that got a cup just now, as the list on the server follows a little later. */
  protected readonly justHad = linkedSignal<string | undefined, readonly string[]>({
    source: this.slug,
    computation: () => [],
  });

  protected readonly answered = linkedSignal<string | undefined, readonly string[]>({
    source: this.slug,
    computation: () => [],
  });
  protected readonly askAbout = computed(() =>
    this.found()?.ask.find((place) => !this.answered().includes(place.id)),
  );
  protected readonly askState = linkedSignal<
    string | undefined,
    'none' | 'saving' | 'yes' | 'no' | 'signIn' | 'failed'
  >({ source: this.slug, computation: () => 'none' });

  protected readonly reaction = linkedSignal<string | undefined, Reaction | null>({
    source: this.slug,
    computation: () => null,
  });
  protected readonly had = linkedSignal<
    string | undefined,
    (LogCupResultDto & { place: PlaceSummaryDto }) | null
  >({ source: this.slug, computation: () => null });
  protected readonly cupState = signal<'none' | 'saving' | 'failed' | 'compareFailed'>('none');
  private comparisons: ComparisonAnswerDto[] = [];
  protected readonly choices = computed(() => {
    const found = this.found();
    return found ? [...found.places.slice(0, 5).map((item) => item.place), ...found.ask] : [];
  });

  /** How we know that a cafe serves the drink. */
  protected evidence(item: DrinkPlaceDto): string {
    const t = this.t().find;
    if (this.justHad().includes(item.place.id)) {
      return t.had(this.i18n.ago(new Date().toISOString()));
    }

    return item.lastHadAt
      ? t.had(this.i18n.ago(item.lastHadAt))
      : item.saidYes
        ? t.saidYes(item.saidYes)
        : item.menuCheckedAt
          ? t.onMenu(this.i18n.month(item.menuCheckedAt))
          : '';
  }

  protected details(item: DrinkPlaceDto): string {
    return [
      item.distanceKm === null ? item.place.area : this.t().find.away(item.distanceKm),
      item.drinkRating === null ? '' : this.t().search.ratings(item.drinkRaters),
      this.evidence(item),
    ]
      .filter(Boolean)
      .join(' · ');
  }

  /** How many of the 3 cups that make a score are there. */
  protected cupsSoFar(item: DrinkPlaceDto): number {
    return Math.min(3, item.hadBy + (this.justHad().includes(item.place.id) ? 1 : 0));
  }

  protected async answer(
    place: PlaceSummaryDto,
    drink: DrinkSummaryDto,
    serves: boolean,
  ): Promise<void> {
    if (this.cups.isGuest()) {
      this.askState.set('signIn');
      return;
    }

    this.askState.set('saving');
    try {
      await firstValueFrom(this.cupsApi.answerServes(place.id, drink.id, serves));
      this.answered.update((ids) => [...ids, place.id]);
      this.askState.set(serves ? 'yes' : 'no');
    } catch {
      this.askState.set('failed');
    }
  }

  protected signIn(): void {
    void this.auth.login();
  }

  /** Optional, as the cup is saved already. */
  protected async compare(result: ComparisonResult): Promise<void> {
    const had = this.had();
    if (!had?.compareWith || this.cupState() === 'saving') {
      return;
    }

    const answers = [...this.comparisons, { otherId: had.compareWith.id, result }];
    this.cupState.set('saving');
    try {
      const moved = await this.cups.compare(had.saved.id, answers);
      // Another drink may be on the page by now.
      if (this.had() === had) {
        this.comparisons = answers.slice(0, moved.acceptedComparisons);
        this.had.set({ ...moved, place: had.place });
      }

      this.cupState.set('none');
    } catch {
      this.cupState.set('compareFailed');
    }
  }

  protected async log(place: PlaceSummaryDto): Promise<void> {
    const [drink, reaction] = [this.found()?.drink, this.reaction()];
    if (!drink || !reaction || this.cupState() === 'saving') {
      return;
    }

    this.cupState.set('saving');
    try {
      const result = await this.cups.log({
        subject: { place, drink: { ...drink, category: 'Other' }, recipe: null },
        addOns: [],
        quickNotes: [],
        reaction,
        note: '',
        isPrivate: false,
      });
      this.comparisons = [];
      this.had.set({ ...result, place });
      // A cup on this device counts for others only after signing in.
      if (!this.cups.isGuest()) {
        this.justHad.update((ids) => [...ids, place.id]);
      }

      this.cupState.set('none');
    } catch {
      this.cupState.set('failed');
    }
  }
}
