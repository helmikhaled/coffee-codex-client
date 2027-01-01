import { ComparisonAnswerDto, Reaction } from '../../contracts/cups.dto';

/**
 * The same rules as RankingRules in the API, for people who have not signed in: their list is only on
 * their phone. Change both together.
 */
export const maxComparisons = 3;

export interface PlacingStep {
  /** Where the cup goes in its band, as far as the answers tell. */
  position: number;
  /** The cup to ask about next. Null once the position is known. */
  compareWith: string | null;
  /** How many of the answers still fit the list. */
  accepted: number;
}

/** @param band The other cups with the same reaction, best first. */
export function placeCup(band: readonly string[], answers: readonly ComparisonAnswerDto[]): PlacingStep {
  let [low, high, accepted] = [0, band.length, 0];
  while (low < high && accepted < maxComparisons) {
    const middle = Math.floor((low + high) / 2);
    const answer = answers[accepted];
    if (answer?.otherId !== band[middle]) {
      return { position: middle, compareWith: band[middle], accepted };
    }

    accepted++;
    if (answer.result === 'Tie') {
      return { position: middle, compareWith: null, accepted };
    }

    if (answer.result === 'Better') {
      high = middle;
    } else {
      low = middle + 1;
    }
  }

  return { position: Math.floor((low + high) / 2), compareWith: null, accepted };
}

/** Bottom and top score of each band, times 10 to avoid rounding errors. */
const bands: Record<Reaction, readonly [number, number]> = { Loved: [67, 100], Fine: [34, 66], NotForMe: [0, 33] };

export function scoreCup(reaction: Reaction, position: number, bandCount: number): number {
  const [bottom, top] = bands[reaction];
  return Math.round(top - ((position + 0.5) * (top - bottom)) / bandCount + 1e-9) / 10;
}
