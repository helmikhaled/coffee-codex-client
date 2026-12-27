import { AddOnDto, AddOn, DrinkDto } from '../../contracts/cups.dto';
import { simplify } from './simplify';

const maxMatches = 8;

/**
 * Finds drinks for what someone typed. Words such as "iced" or "oat milk" are only taken off when nothing has them in
 * its name, so a coconut americano stays one, and an iced oat latte is a latte with two add-ons. The API reads names in
 * the same way when a cup comes in.
 */
export function readDrink(typed: string, drinks: readonly DrinkDto[], options: readonly AddOnDto[]): { name: string; matches: DrinkDto[]; addOns: AddOn[] } {
  const asTyped = simplify(typed);
  const taken: AddOnDto[] = [];
  let name = asTyped;
  let matches = find(name, drinks);
  for (const option of options) {
    if (!name || matches.length) {
      break;
    }

    const rest = taken.some((other) => other.group === option.group) ? undefined : option.words.map((word) => without(name, word)).find((text) => text !== name);
    if (rest !== undefined) {
      taken.push(option);
      name = rest;
      matches = find(name, drinks);
    }
  }

  return matches.length || !name ? { name, matches, addOns: taken.map((option) => option.id) } : { name: asTyped, matches: [], addOns: [] };
}

function without(text: string, word: string): string {
  const rest = ` ${text} `.replace(` ${word} `, ' ');
  return rest.trim() === text ? text : rest.replace(' with ', ' ').trim();
}

/** Exact names first, then names that start with the text, so "latte" is not lost among other lattes. */
function find(text: string, drinks: readonly DrinkDto[]): DrinkDto[] {
  const distance = (name: string) => (name === text ? 0 : name.startsWith(text) ? 1 : name.includes(text) ? 2 : 3);
  return !text
    ? []
    : drinks
        .map((drink) => ({ drink, rank: Math.min(...[drink.name, ...drink.aliases].map((name) => distance(simplify(name)))) }))
        .filter(({ rank }) => rank < 3)
        .sort((a, b) => a.rank - b.rank)
        .slice(0, maxMatches)
        .map(({ drink }) => drink);
}
