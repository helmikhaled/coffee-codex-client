import { DOCUMENT } from '@angular/common';
import { computed, inject, Injectable, signal } from '@angular/core';
import {
  ComparisonAnswerDto,
  CupDto,
  GuestCupDto,
  LogCupResultDto,
  NewCup,
  Reaction,
} from '../../contracts/cups.dto';
import { simplify } from './simplify';
import { placeCup, scoreCup } from './cup-ranking';

type StoredCup = Omit<CupDto, 'score' | 'rank'> & { drinkId: string | null };

const storageKey = 'coffee-codex-guest-cups';
const reactions: readonly Reaction[] = ['Loved', 'Fine', 'NotForMe'];

/** Someone who has not signed in has as many cups as this phone keeps for them. */
export class GuestListFullError extends Error {}

/** The ranked list of someone who has not signed in. It is only in this browser. */
@Injectable({ providedIn: 'root' })
export class GuestCupsService {
  static readonly maxCups = 30;

  private readonly storage = inject(DOCUMENT).defaultView?.localStorage;
  /** Best first. */
  private readonly stored = signal<readonly StoredCup[]>(this.read());

  readonly count = computed(() => this.stored().length);
  readonly cups = computed<CupDto[]>(() => {
    const cups = this.stored();
    return cups.map((cup, index) => {
      const band = cups.filter((other) => other.reaction === cup.reaction);
      return {
        ...cup,
        addOns: cup.addOns ?? [],
        quickNotes: cup.quickNotes ?? [],
        score: scoreCup(cup.reaction, band.indexOf(cup), band.length),
        rank: index + 1,
      };
    });
  });

  log(cup: NewCup): LogCupResultDto {
    // Another tab may have changed the list.
    this.stored.set(this.read());
    const others = this.stored().filter((other) => !this.isSame(other, cup));
    if (others.length >= GuestCupsService.maxCups) {
      throw new GuestListFullError();
    }

    const { place, drink, recipe } = cup.subject;
    return this.put(others, {
      id: crypto.randomUUID(),
      placeId: place?.id ?? null,
      place: place?.name ?? null,
      area: place?.area ?? null,
      recipeId: recipe?.id ?? null,
      drinkId: drink?.id ?? null,
      drink: recipe?.title ?? drink!.name,
      drinkCategory: drink?.category ?? null,
      addOns: cup.addOns,
      quickNotes: cup.quickNotes,
      reaction: cup.reaction,
      note: cup.note.trim() || null,
      isPrivate: cup.isPrivate,
      createdAt: new Date().toISOString(),
      price: null,
      photoId: null,
    });
  }

  /** Moves a cup to where the answers put it. */
  compare(id: string, answers: readonly ComparisonAnswerDto[]): LogCupResultDto {
    const cups = this.read();
    const cup = cups.find((other) => other.id === id);
    if (!cup) {
      throw new Error('This cup is not on the list any more.');
    }

    return this.put(
      cups.filter((other) => other !== cup),
      cup,
      answers,
    );
  }

  private put(
    others: readonly StoredCup[],
    cup: StoredCup,
    answers: readonly ComparisonAnswerDto[] = [],
  ): LogCupResultDto {
    const band = others.filter((other) => other.reaction === cup.reaction);
    const step = placeCup(
      band.map((other) => other.id),
      answers,
    );
    band.splice(step.position, 0, cup);
    this.write(
      reactions.flatMap((reaction) =>
        reaction === cup.reaction ? band : others.filter((other) => other.reaction === reaction),
      ),
    );

    const find = (id: string | null) => this.cups().find((other) => other.id === id);
    return {
      compareWith: find(step.compareWith) ?? null,
      acceptedComparisons: step.accepted,
      saved: find(cup.id)!,
      listCount: this.count(),
    };
  }

  setPrice(id: string, price: number): void {
    this.write(this.read().map((cup) => (cup.id === id ? { ...cup, price } : cup)));
  }

  remove(id: string): void {
    this.write(this.read().filter((cup) => cup.id !== id));
  }

  /** The cups to add to an account. */
  toImport(): GuestCupDto[] {
    return this.read().map((cup) => ({
      id: cup.id,
      placeId: cup.placeId,
      drinkId: cup.drinkId,
      recipeId: cup.recipeId ?? null,
      // The name too, as a drink may have left the list since.
      customDrink: cup.recipeId ? null : cup.drink,
      addOns: cup.addOns ?? [],
      quickNotes: cup.quickNotes ?? [],
      reaction: cup.reaction,
      note: cup.note,
      isPrivate: cup.isPrivate,
      price: cup.price ?? null,
    }));
  }

  /** Forgets cups that are in the account now. */
  removeImported(sent: readonly GuestCupDto[], remaining: readonly string[]): void {
    const done = new Set(sent.map((cup) => cup.id).filter((id) => !remaining.includes(id)));
    this.write(this.read().filter((cup) => !done.has(cup.id)));
  }

  private isSame(stored: StoredCup, { subject: { place, drink, recipe } }: NewCup): boolean {
    if (recipe) {
      return stored.recipeId === recipe.id;
    }

    return (
      stored.placeId === place.id &&
      stored.drinkId === drink.id &&
      (!!drink.id || simplify(stored.drink) === simplify(drink.name))
    );
  }

  private read(): StoredCup[] {
    try {
      const cups: unknown = JSON.parse(this.storage?.getItem(storageKey) ?? '[]');
      return Array.isArray(cups)
        ? cups.filter((cup) => cup?.id && reactions.includes(cup.reaction))
        : [];
    } catch {
      return [];
    }
  }

  /** Throws when the browser does not allow storage, so that nobody is told that a cup was saved when it was not. */
  private write(cups: readonly StoredCup[]): void {
    if (!this.storage) {
      throw new Error('This browser does not allow storage.');
    }

    this.storage.setItem(storageKey, JSON.stringify(cups));
    this.stored.set(cups);
  }
}
