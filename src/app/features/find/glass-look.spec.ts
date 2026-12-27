import { RecipeDetailDto } from '../../contracts/recipe-detail.dto';
import { drinkStyles } from './drink-styles';
import { glassLook, glassShapes } from './glass-look';

const recipe = (specs: Partial<RecipeDetailDto['brewSpecs']>, ingredients: [string, number, string][], steps: string[]) =>
  ({
    brewSpecs: { coffeeDoseInGrams: 17, coffeeYieldInGrams: 34, milkInMl: 0, cupSizeInMl: 200, difficulty: 'Beginner', timeInMinutes: 3, ...specs },
    ingredients: ingredients.map(([name, quantityValue, unit]) => ({ name, quantityValue, unit })),
    steps: steps.map((instruction, index) => ({ order: index + 1, instruction })),
  }) as RecipeDetailDto;
const drink = (slug: string) => ({ id: slug, slug, name: slug });
const amounts = (slug: string, value: RecipeDetailDto | null) => glassLook(drink(slug), value).pours.map((pour) => pour.map(([, ml]) => Math.round(ml)));

describe('glassLook', () => {
  it('should give every drink a glass that suits it', () => {
    const glasses = ['espresso', 'cortado', 'piccolo', 'latte', 'dirty-latte', 'dirty-matcha', 'kopi-c', 'hainan-coffee', 'kopi-c-special', 'teh-tarik', 'teh-o-limau', 'shakerato', 'caramel-macchiato', 'batch-brew'];
    expect(glasses.map((slug) => glassLook(drink(slug), null).glass)).toEqual([
      'espressoCup', 'cortado', 'piccolo', 'cup', 'tumbler', 'tumbler', 'kopitiamCup', 'kopitiamCup', 'tall', 'tumbler', 'tall', 'coupe', 'tumbler', 'cup',
    ]);
  });

  it('should draw a small coffee smaller than a large one', () => {
    const heights = ['espresso', 'piccolo', 'cortado', 'latte', 'cold-brew'].map((slug) => glassShapes[glassLook(drink(slug), null).glass].height);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(new Set(heights).size).toBe(5);
  });

  it('should show each of the 48 drinks in its own way, without a recipe', () => {
    const slugs = Object.keys(drinkStyles);
    const looks = slugs.map((slug) => glassLook(drink(slug), null));
    expect(slugs.length).toBe(48);
    expect(new Set(looks.map((look) => JSON.stringify(look))).size).toBe(48);
    for (const look of looks) {
      const ml = look.pours.at(-1)!.reduce((sum, [, layer]) => sum + layer, 0);
      expect(ml).toBeGreaterThan(look.cupInMl * 0.5);
      expect(ml).toBeLessThan(look.cupInMl);
      // The drawing goes from one pour to the next, so all have the same layers.
      expect(new Set(look.pours.map((pour) => pour.length)).size).toBe(1);
    }
  });

  it('should start a flat white with espresso, and a kopi with condensed milk', () => {
    const [start, end] = glassLook(drink('flat-white'), null).pours;
    expect([start[0][0], end[0][0]]).toEqual(['#3c1b0f', '#b57a49']);
    expect(end[0][1]).toBeGreaterThan(start[0][1]);
    expect(glassLook(drink('kopi'), null).pours[0].map(([colour]) => colour)).toEqual(['#f1dcb0', '#5f3219', '#b98553']);
  });

  it('should pour coffee over milk in the last step, with the amounts of the recipe', () => {
    const dirty = recipe({}, [['Cold Milk', 100, 'ml']], ['Milk.', 'Pull.', 'Pour.']);
    expect(amounts('dirty-latte', dirty)).toEqual([[100, 0], [100, 0], [100, 34]]);
    expect(glassLook(drink('dirty-latte'), dirty)).toMatchObject({ cupInMl: 200, marks: ['100 ml', '34 g'] });
  });

  it('should pour milk into the coffee, with a little foam', () => {
    const cortado = recipe({ cupSizeInMl: 120 }, [['Milk', 35, 'ml']], ['Pull.', 'Steam.', 'Pour.']);
    expect(amounts('cortado', cortado)).toEqual([[34, 0], [34, 0], [64, 5]]);
    expect(glassLook(drink('cortado'), cortado).marks).toEqual(['34 g + 35 ml', '']);
  });

  it('should follow the water of a pour-over', () => {
    const v60 = recipe({ coffeeYieldInGrams: null, cupSizeInMl: undefined }, [['Water at 92°C', 300, 'ml'], ['Coffee', 20, 'g']], [
      'Rinse.', 'Pour 50 ml of water.', 'Pour 70 ml, to reach 120 ml in total.', 'Serve.',
    ]);
    expect(amounts('pour-over', v60)).toEqual([[0, 0], [50, 0], [120, 0], [294, 6]]);
  });

  it('should count ice cream', () => {
    expect(amounts('affogato', recipe({}, [['Vanilla Ice Cream', 90, 'g']], ['Scoop.', 'Pour.']))).toEqual([[90, 0], [90, 34]]);
  });

  it('should show a drink without a recipe, or with an incomplete one, without amounts', () => {
    for (const value of [null, recipe({ coffeeYieldInGrams: null }, [], ['Stir.', 'Serve.'])]) {
      const look = glassLook(drink('cold-brew'), value);
      expect(look.marks).toBeNull();
      expect(look.ice).toBe(3);
      expect(look.pours.at(-1)![0][1]).toBeGreaterThan(100);
    }
  });
});
