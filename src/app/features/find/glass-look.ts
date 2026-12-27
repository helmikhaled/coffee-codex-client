import { DrinkSummaryDto } from '../../contracts/search-results.dto';
import { DrinkStyle, drinkStyles, milk, Topping } from './drink-styles';
import { RecipeDetailDto } from '../../contracts/recipe-detail.dto';

/** A colour, how many millilitres of it, and the colour where it swirls into the layer below. Without that, it lies on top. */
export type Layer = readonly [colour: string, ml: number, mix?: string];

/** What the glass holds, from the bottom up. Each pour of a drink has the same number of layers. */
export type Pour = readonly Layer[];

export type GlassName =
  'espressoCup' | 'flatCup' | 'wideCup' | 'cup' | 'piccolo' | 'cortado' | 'kopitiamCup' | 'small' | 'tumbler' | 'tall' | 'coupe';

/** Half widths and heights in the units of the drawing. A smaller cup is also drawn smaller. */
export interface GlassShape {
  rim: number;
  foot: number;
  /** 1 for straight sides, less for a round cup. */
  curve: number;
  height: number;
  /** How thick the bottom is. */
  base: number;
  /** How high the bowl stands on its stem. */
  stem?: number;
  isCup?: boolean;
  /** The green line of a kopitiam cup. */
  hasBand?: boolean;
  /** How much it usually holds. */
  ml: number;
}

export const glassShapes: Record<GlassName, GlassShape> = {
  espressoCup: { rim: 80, foot: 46, curve: 0.5, height: 138, base: 12, isCup: true, ml: 65 },
  flatCup: { rim: 116, foot: 64, curve: 0.45, height: 192, base: 15, isCup: true, ml: 170 },
  wideCup: { rim: 138, foot: 74, curve: 0.45, height: 208, base: 16, isCup: true, ml: 200 },
  piccolo: { rim: 78, foot: 61, curve: 1, height: 176, base: 22, ml: 100 },
  cortado: { rim: 98, foot: 72, curve: 1, height: 206, base: 28, ml: 135 },
  cup: { rim: 132, foot: 78, curve: 0.5, height: 250, base: 16, isCup: true, ml: 240 },
  kopitiamCup: {
    rim: 128,
    foot: 70,
    curve: 0.6,
    height: 222,
    base: 18,
    isCup: true,
    hasBand: true,
    ml: 200,
  },
  small: { rim: 112, foot: 84, curve: 1, height: 228, base: 28, ml: 150 },
  tumbler: { rim: 134, foot: 102, curve: 1, height: 352, base: 28, ml: 300 },
  tall: { rim: 108, foot: 86, curve: 1, height: 372, base: 26, ml: 380 },
  coupe: { rim: 130, foot: 16, curve: 0.45, height: 170, base: 8, stem: 150, ml: 130 },
};

export interface GlassLook {
  glass: GlassName;
  cupInMl: number;
  ice: number;
  isFizzy: boolean;
  /** What is poured into a liquid that is there already. */
  added: string;
  topping: Topping | null;
  slice: string | null;
  /** What the glass holds after each step. The last one is the finished drink. */
  pours: Pour[];
  /** The amounts next to the layers, from the recipe. */
  marks: [string, string] | null;
}

const espresso = '#3c1b0f';

/** The slug of a drink from its name, or null for a drink that is not on the list. */
export function drinkSlug(name: string): string | null {
  const slug = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  return Object.hasOwn(drinkStyles, slug) ? slug : null;
}

/** The colour of the page for a drink. */
export function drinkTint(slug: string): string {
  return styleOf(slug).tint;
}

function styleOf(slug: string): DrinkStyle {
  return drinkStyles[slug] ?? drinkStyles['latte'];
}

/** How a drink looks in the glass, with the amounts of its recipe if there is one. */
export function glassLook(drink: DrinkSummaryDto, recipe: RecipeDetailDto | null): GlassLook {
  const style = styleOf(drink.slug);
  const { glass } = style;
  const usual = glassShapes[glass].ml * 0.74;
  const amounts = recipe && amountsOf(recipe, style.kind);
  const [coffee, rest] = amounts
    ? [amounts.coffee, amounts.rest]
    : style.kind === 'brewed'
      ? [0, usual]
      : [usual * 0.28, usual * 0.72];
  const total = coffee + rest;
  // A recipe with amounts says all that goes in.
  const sunk = !amounts && style.sunk ? total * 0.13 : 0;
  const complete = (pour: Pour): Pour =>
    sunk
      ? [
          [style.sunk![0], sunk],
          [pour[0][0], Math.max(0, pour[0][1] - sunk), style.sunk![1]],
          ...pour.slice(1),
        ]
      : pour;
  const finished = complete(finish(style, coffee, rest));
  const steps = recipe && recipe.steps.length > 1 ? recipe.steps : null;
  // Never too full to see the ice, nor nearly empty.
  const cupInMl = Math.min(
    total * 1.9,
    Math.max(recipe?.brewSpecs.cupSizeInMl || glassShapes[glass].ml, total * 1.18),
  );

  return {
    glass,
    cupInMl,
    ice: style.ice ?? 0,
    isFizzy: !!style.isFizzy,
    added: style.added ?? milk,
    topping: style.topping ?? null,
    slice: style.slice ?? null,
    pours: steps
      ? steps.map((_, index) =>
          index === steps.length - 1
            ? finished
            : complete(during(style, coffee, rest, recipe!, index)),
        )
      : style.kind === 'blended'
        ? [
            complete([
              [style.start ?? espresso, total * 0.3],
              [style.top, 0],
            ]),
            finished,
          ]
        : [finished],
    marks: amounts && amounts.marks,
  };
}

function finish(style: DrinkStyle, coffee: number, rest: number): Pour {
  if (style.kind === 'layered') {
    return [
      [style.base, rest],
      [style.top, coffee, style.mix],
    ];
  }

  const foam = (coffee + rest) * (style.foam ?? 0.04);
  return [
    [style.base, coffee + rest - foam],
    [style.top, foam],
  ];
}

/** What the glass holds after a step that is not the last. */
function during(
  style: DrinkStyle,
  coffee: number,
  rest: number,
  recipe: RecipeDetailDto,
  index: number,
): Pour {
  if (style.kind === 'layered') {
    return [
      [style.base, rest],
      [style.top, 0, style.mix],
    ];
  }

  if (style.kind === 'blended') {
    return [
      [style.start ?? espresso, coffee],
      [style.top, 0],
    ];
  }

  return [
    [style.base, Math.min(coffee + rest, pouredBy(recipe, index))],
    [style.top, 0],
  ];
}

/** Pour-over recipes say how much water is in after each pour, such as "to reach 180 ml". */
function pouredBy(recipe: RecipeDetailDto, index: number): number {
  return recipe.steps.slice(0, index + 1).reduce((ml, step) => {
    const reached = /reach (\d+) ?ml/i.exec(step.instruction);
    const added = /pour (\d+) ?ml/i.exec(step.instruction);
    return reached ? Number(reached[1]) : added ? ml + Number(added[1]) : ml;
  }, 0);
}

/** Null when the recipe does not say how much goes in. */
function amountsOf(
  recipe: RecipeDetailDto,
  kind: DrinkStyle['kind'],
): { coffee: number; rest: number; marks: [string, string] } | null {
  const coffee = recipe.brewSpecs.coffeeYieldInGrams ?? 0;
  const liquids = recipe.ingredients.filter(
    (item) => item.unit === 'ml' || (item.unit === 'g' && /water|ice cream/i.test(item.name)),
  );
  const rest = liquids.reduce((sum, item) => sum + item.quantityValue, 0);
  const restText = `${rest} ${liquids[0]?.unit}`;
  if (kind === 'layered') {
    return coffee && rest ? { coffee, rest, marks: [restText, `${coffee} g`] } : null;
  }

  const text = [coffee && `${coffee} g`, rest && restText].filter(Boolean).join(' + ');
  return coffee + rest && (kind === 'brewed' || (coffee && rest))
    ? { coffee, rest, marks: [text, ''] }
    : null;
}
