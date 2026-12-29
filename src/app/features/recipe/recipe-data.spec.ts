import { RecipeDetailDto } from '../../contracts/recipe-detail.dto';
import { recipeData } from './recipe-data';

const magic: RecipeDetailDto = {
  id: '1',
  title: 'Magic',
  description: 'A double ristretto under silky milk.',
  category: 'Classic',
  brewCount: 0,
  author: { id: '2', name: 'Coffee Codex', avatarUrl: '' },
  brewSpecs: {
    coffeeDoseInGrams: 19,
    coffeeYieldInGrams: 22,
    milkInMl: 110,
    cupSizeInMl: 160,
    difficulty: 'Advanced',
    timeInMinutes: 4,
  },
  ingredients: [
    { name: 'Fresh milk', quantityValue: 110, unit: 'ml' },
    { name: 'Ice', quantityValue: 0, unit: 'g' },
  ],
  steps: [{ order: 1, instruction: 'Warm the cup.' }],
  images: [{ id: '3', url: 'https://api/photos/3', caption: '', order: 1 }],
  tags: [],
  homeBrews: 0,
  tastesLike: null,
  drink: null,
  drinks: [{ id: '4', slug: 'magic', name: 'Magic' }],
  rating: null,
  raters: 2,
  remixOf: null,
  ownerProfileId: null,
};

describe('recipeData', () => {
  const read = (recipe: Partial<RecipeDetailDto> = {}) =>
    JSON.parse(JSON.stringify(recipeData({ ...magic, ...recipe }, 'https://site/r/1')));

  it('should say what a search engine shows of a recipe', () => {
    expect(read()).toMatchObject({
      '@type': 'Recipe',
      name: 'Magic',
      url: 'https://site/r/1',
      image: ['https://api/photos/3'],
      author: { '@type': 'Organization', name: 'Coffee Codex' },
      totalTime: 'PT4M',
      keywords: 'Magic',
      recipeIngredient: ['19 g coffee', '110 ml Fresh milk', 'Ice'],
      recipeInstructions: [{ '@type': 'HowToStep', text: 'Warm the cup.' }],
    });
  });

  it('should name a member as a person', () => {
    expect(read({ author: { id: '5', name: 'Aina', avatarUrl: '' } }).author).toEqual({
      '@type': 'Person',
      name: 'Aina',
    });
  });

  it('should have a rating only when people gave one', () => {
    expect(read().aggregateRating).toBeUndefined();
    expect(read({ rating: 8.4, raters: 3 }).aggregateRating).toMatchObject({
      ratingValue: 8.4,
      bestRating: 10,
      ratingCount: 3,
    });
  });

  it('should leave out what is not known', () => {
    const data = read({ images: [], brewSpecs: { ...magic.brewSpecs, timeInMinutes: 0 } });
    expect(data).not.toHaveProperty('image');
    expect(data).not.toHaveProperty('totalTime');
  });
});
