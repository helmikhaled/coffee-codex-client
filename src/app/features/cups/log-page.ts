import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { debounceTime, of } from 'rxjs';
import {
  AddOn,
  AddOnGroup,
  ComparisonAnswerDto,
  ComparisonResult,
  DrinkCategory,
  DrinkDto,
  LogCupResultDto,
  NewCup,
  QuickNote,
  Reaction,
} from '../../contracts/cups.dto';
import { PlaceSummaryDto } from '../../contracts/search-results.dto';
import { I18nService } from '../../core/i18n/i18n.service';
import { DrinkGlass } from '../find/drink-glass';
import { drinkSlug, glassLook } from '../find/glass-look';
import { tintPage } from '../find/page-tint';
import { RecipeDetailApiService } from '../recipe/recipe-detail-api.service';
import { ShareCup } from '../share/share-cup';
import { CupPhoto } from './cup-photo';
import { CupsApiService } from './cups-api.service';
import { CupsFacade } from './cups.facade';
import { GuestListFullError } from './guest-cups.service';
import { PriceForm } from './price-form';
import { readDrink } from './read-drink';
import { simplify } from './simplify';

const addOnGroups: readonly AddOnGroup[] = [
  'Temperature',
  'Milk',
  'Sweetness',
  'Shot',
  'Flavour',
  'Topping',
];
const goodNotes: readonly QuickNote[] = ['Balanced', 'Smooth', 'Rich', 'Aromatic'];
const otherNotes: readonly QuickNote[] = [
  'TooSweet',
  'TooBitter',
  'TooSour',
  'TooStrong',
  'TooWeak',
  'TooMilky',
  'TooHot',
  'NotHotEnough',
];
const opposites: Partial<Record<QuickNote, QuickNote>> = {
  TooStrong: 'TooWeak',
  TooWeak: 'TooStrong',
  TooHot: 'NotHotEnough',
  NotHotEnough: 'TooHot',
};
const maxQuickNotes = 4;
const popularDrinks = [
  'kopi',
  'teh-tarik',
  'cham',
  'latte',
  'dirty-latte',
  'americano',
  'flat-white',
  'matcha-latte',
];

@Component({
  selector: 'app-log-page',
  imports: [NgTemplateOutlet, DrinkGlass, PriceForm, RouterLink, CupPhoto, ShareCup],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './log-page.html',
})
export class LogPage {
  private readonly cupsApi = inject(CupsApiService);
  private readonly recipesApi = inject(RecipeDetailApiService);
  protected readonly cups = inject(CupsFacade);
  protected readonly i18n = inject(I18nService);
  protected readonly t = this.i18n.t;
  protected readonly reactions: readonly Reaction[] = ['Loved', 'Fine', 'NotForMe'];

  /** The id of a place chosen on another page. */
  readonly placeId = input<string | undefined>(undefined, { alias: 'place' });

  /** The slug of a drink chosen on another page. */
  readonly drinkSlug = input<string | undefined>(undefined, { alias: 'drink' });

  /** The id of a recipe that was brewed at home. */
  readonly recipeId = input<string | undefined>(undefined, { alias: 'recipe' });
  protected readonly linkedRecipe = rxResource({
    params: () => this.recipeId(),
    stream: ({ params }) => this.recipesApi.getRecipeById(params),
  });
  protected readonly recipe = signal<{ id: string; title: string } | null>(null);

  protected readonly placeQuery = signal('');
  private readonly settledQuery = toSignal(toObservable(this.placeQuery).pipe(debounceTime(250)), {
    initialValue: '',
  });
  protected readonly places = rxResource({
    params: () => (this.cups.isGuest() === undefined ? undefined : this.settledQuery().trim()),
    stream: ({ params }) => (params ? this.cups.findPlaces(params) : of([])),
  });
  private readonly linkedPlace = rxResource({
    params: () => (this.cups.isGuest() === undefined ? undefined : this.placeId()),
    stream: ({ params }) => this.cups.getPlace(params),
  });
  protected readonly place = signal<PlaceSummaryDto | null>(null);

  protected readonly drinks = rxResource({ stream: () => this.cupsApi.getDrinks() });
  protected readonly drinkQuery = signal('');
  protected readonly drink = signal<{
    id: string | null;
    name: string;
    category: DrinkCategory;
  } | null>(null);
  private readonly addOnOptions = rxResource({ stream: () => this.cupsApi.getAddOns() });
  private readonly read = computed(() =>
    readDrink(
      this.drinkQuery(),
      this.drinks.hasValue() ? this.drinks.value() : [],
      this.addOnOptions.hasValue() ? this.addOnOptions.value() : [],
    ),
  );
  protected readonly drinkMatches = computed(() => {
    const drinks = this.drinks.hasValue() ? this.drinks.value() : [];
    const { name, matches } = this.read();
    return name
      ? matches
      : popularDrinks.flatMap((slug) => drinks.find((drink) => drink.slug === slug) ?? []);
  });

  /** Offered only when the text is not already the name of a drink on the list. */
  protected readonly typedDrink = computed(() => {
    const { name, matches } = this.read();
    return !name ||
      matches.some((drink) =>
        [drink.name, ...drink.aliases].some((other) => simplify(other) === name),
      )
      ? ''
      : this.drinkQuery().trim();
  });

  /** What was added to the drink. What was typed along with it is chosen already. */
  protected readonly addOns = signal<readonly AddOn[]>([]);
  protected readonly addOnGroups = computed(() => {
    const options = this.addOnOptions.hasValue() ? this.addOnOptions.value() : [];
    const isMilo = this.drink()?.name === 'Milo';
    return addOnGroups.map((group) => ({
      group,
      options: options
        .filter((option) => option.group === group && (option.id !== 'ExtraMilo' || isMilo))
        .map((option) => option.id),
    }));
  });

  /** A reaction chosen on another page. */
  readonly chosenReaction = input<string | undefined>(undefined, { alias: 'reaction' });
  protected readonly reaction = linkedSignal<Reaction | null>(
    () => this.reactions.find((option) => option === this.chosenReaction()) ?? null,
  );
  /** What fits the reaction comes first. */
  protected readonly quickNoteOptions = computed(() =>
    this.reaction() === 'Loved' ? [...goodNotes, ...otherNotes] : [...otherNotes, ...goodNotes],
  );
  protected readonly quickNotes = signal<readonly QuickNote[]>([]);
  protected readonly note = signal('');
  protected readonly isPrivate = signal(false);
  private readonly subject = computed((): NewCup['subject'] | null => {
    const [place, drink, recipe] = [this.place(), this.drink(), this.recipe()];
    return recipe
      ? { place: null, drink: null, recipe }
      : place && drink
        ? { place, drink, recipe: null }
        : null;
  });
  protected readonly isReady = computed(
    () => !!this.subject() && !!this.reaction() && this.cups.isGuest() !== undefined,
  );

  protected readonly isSaving = signal(false);
  protected readonly problem = signal<'limit' | 'guestLimit' | 'failed' | 'compareFailed' | null>(
    null,
  );
  /** The saved cup, and another to compare it with if that helps. */
  protected readonly result = signal<LogCupResultDto | null>(null);
  private answers: ComparisonAnswerDto[] = [];

  /** The drink on the list, which fills the glass and colours the page. */
  protected readonly slug = computed(() => {
    const recipe = this.linkedRecipe.hasValue() ? this.linkedRecipe.value() : null;
    return this.recipe() ? (recipe?.drink?.slug ?? null) : drinkSlug(this.drink()?.name ?? '');
  });
  protected readonly drinkName = computed(() => this.recipe()?.title ?? this.drink()?.name ?? '');
  protected readonly look = computed(() => {
    const slug = this.slug();
    return slug ? glassLook({ id: slug, slug, name: this.drinkName() }, null) : null;
  });

  private readonly stepHeading = viewChild<ElementRef<HTMLElement>>('stepHeading');

  constructor() {
    tintPage(this.slug);
    effect(() => {
      if (this.linkedPlace.hasValue()) {
        this.place.set(this.linkedPlace.value() ?? null);
      }
    });
    effect(() => {
      const slug = this.drinkSlug();
      if (slug && this.drinks.hasValue()) {
        this.drink.set(this.drinks.value().find((drink) => drink.slug === slug) ?? null);
      }
    });
    effect(() => {
      if (this.linkedRecipe.hasValue()) {
        this.recipe.set(this.linkedRecipe.value() ?? null);
      }
    });
    // The saved cup replaces the form, so take keyboard and screen reader users there.
    effect(() => this.stepHeading()?.nativeElement.focus());
  }

  protected chooseDrink(drink: DrinkDto | null): void {
    this.addOns.set(drink ? this.read().addOns : []);
    this.drink.set(drink ?? { id: null, name: this.typedDrink(), category: 'Other' });
  }

  /** Takes the place of another of its group, such as another kind of milk. */
  protected toggle(addOn: AddOn, group: readonly AddOn[]): void {
    this.addOns.update((chosen) =>
      chosen.includes(addOn)
        ? chosen.filter((other) => other !== addOn)
        : [...chosen.filter((other) => !group.includes(other)), addOn],
    );
  }

  protected toggleNote(note: QuickNote): void {
    this.quickNotes.update((chosen) =>
      chosen.includes(note)
        ? chosen.filter((other) => other !== note)
        : [...chosen.filter((other) => other !== opposites[note]), note],
    );
  }

  /** A few exact notes help more than all of them. */
  protected isFull(note: QuickNote): boolean {
    const chosen = this.quickNotes();
    return (
      chosen.length >= maxQuickNotes &&
      !chosen.includes(note) &&
      !chosen.some((other) => other === opposites[note])
    );
  }

  /** Optional, as the cup is saved already. */
  protected async answer(result: ComparisonResult): Promise<void> {
    const logged = this.result();
    if (!logged?.compareWith || this.isSaving()) {
      return;
    }

    const answers = [...this.answers, { otherId: logged.compareWith.id, result }];
    this.isSaving.set(true);
    this.problem.set(null);
    try {
      this.show(await this.cups.compare(logged.saved.id, answers), answers);
    } catch {
      this.problem.set('compareFailed');
    } finally {
      this.isSaving.set(false);
    }
  }

  protected async save(): Promise<void> {
    const [subject, reaction] = [this.subject(), this.reaction()];
    if (!subject || !reaction || this.isSaving()) {
      return;
    }

    this.isSaving.set(true);
    this.problem.set(null);
    try {
      const result = await this.cups.log({
        subject,
        addOns: subject.recipe ? [] : [...this.addOns()],
        quickNotes: [...this.quickNotes()],
        reaction,
        note: this.note(),
        isPrivate: this.isPrivate(),
      });
      this.show(result, []);
    } catch (error) {
      this.problem.set(
        error instanceof GuestListFullError
          ? 'guestLimit'
          : error instanceof HttpErrorResponse && error.status === 429
            ? 'limit'
            : 'failed',
      );
    } finally {
      this.isSaving.set(false);
    }
  }

  private show(result: LogCupResultDto, answers: ComparisonAnswerDto[]): void {
    // The list may have changed on another device: keep only the answers that still fit it.
    this.answers = answers.slice(0, result.acceptedComparisons);
    this.result.set(result);
  }

  /** Keeps the place, as people often have more than one drink there. */
  protected logAnother(): void {
    this.answers = [];
    this.problem.set(null);
    this.result.set(null);
    this.recipe.set(null);
    this.drink.set(null);
    this.addOns.set([]);
    this.drinkQuery.set('');
    this.reaction.set(null);
    this.quickNotes.set([]);
    this.note.set('');
    this.isPrivate.set(false);
  }
}
