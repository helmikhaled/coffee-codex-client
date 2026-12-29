import { RecipeDetailDto } from '../../contracts/recipe-detail.dto';

/** A recipe as schema.org data, so that search engines can show its photo, time and rating. */
export function recipeData(recipe: RecipeDetailDto, address: string): object {
  const { title, author, brewSpecs, ingredients, steps, images, rating, raters } = recipe;
  const dose = brewSpecs.coffeeDoseInGrams;
  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    name: title,
    url: address,
    description: recipe.description,
    image: images.length ? images.map((image) => image.url) : undefined,
    author: {
      '@type': author.name === 'Coffee Codex' ? 'Organization' : 'Person',
      name: author.name,
    },
    totalTime: brewSpecs.timeInMinutes ? `PT${brewSpecs.timeInMinutes}M` : undefined,
    recipeYield: '1',
    recipeCategory: 'Drink',
    keywords:
      [...new Set([...recipe.drinks.map((drink) => drink.name), ...recipe.tags])].join(', ') ||
      undefined,
    recipeIngredient: [
      ...(dose ? [`${dose} g coffee`] : []),
      ...ingredients.map(({ name, quantityValue, unit }) =>
        [quantityValue || '', quantityValue ? unit : '', name].filter(Boolean).join(' '),
      ),
    ],
    recipeInstructions: steps.map((step) => ({ '@type': 'HowToStep', text: step.instruction })),
    // Below 3 people there is no rating.
    aggregateRating: rating
      ? {
          '@type': 'AggregateRating',
          ratingValue: rating,
          bestRating: 10,
          worstRating: 0,
          ratingCount: raters,
        }
      : undefined,
  };
}
