import { DifficultyLevel, RecipeCategory } from './recipe-summary.dto';
import { DrinkSummaryDto } from './search-results.dto';

export interface AuthorDto {
  id: string;
  name: string;
  avatarUrl: string;
}

export interface BrewSpecsDto {
  coffeeDoseInGrams: number | null;
  coffeeYieldInGrams: number | null;
  milkInMl: number;
  cupSizeInMl: number;
  difficulty: DifficultyLevel;
  timeInMinutes: number;
}

export interface IngredientDto {
  name: string;
  quantityValue: number;
  unit: string;
}

export interface StepDto {
  order: number;
  instruction: string;
}

export interface ImageDto {
  id: string;
  /** Starts with /photos/ when the photo is on our API. */
  url: string;
  caption: string;
  order: number;
}

export interface RecipeDetailDto {
  id: string;
  title: string;
  description: string;
  category: RecipeCategory;
  brewCount: number;
  author: AuthorDto;
  brewSpecs: BrewSpecsDto;
  ingredients: IngredientDto[];
  steps: StepDto[];
  images: ImageDto[];
  tags: string[];
  /** How many times people logged that they brewed it. brewCount is the old count of page views, no longer raised. */
  homeBrews: number;
  tastesLike: string | null;
  /** The main drink that it makes. */
  drink: DrinkSummaryDto | null;
  /** Up to 3, the main one first. */
  drinks: DrinkSummaryDto[];
  /** From people who brewed it, 0 to 10, or null below 3 people. */
  rating: number | null;
  raters: number;
  remixOf: { id: string; title: string } | null;
  /** Null when the author has no account. */
  ownerProfileId: string | null;
}
