import { RecipeDetailDto } from './recipe-detail.dto';
import { DifficultyLevel, RecipeCategory } from './recipe-summary.dto';

export type RecipeStatus = 'Live' | 'Pending' | 'Rejected' | 'Hidden';

export interface OwnRecipeDto {
  id: string;
  title: string;
  category: RecipeCategory;
  thumbnailUrl: string | null;
  status: RecipeStatus;
  rejectionReason: string | null;
}

export interface RecipeForReviewDto {
  recipe: RecipeDetailDto;
  status: RecipeStatus;
  rejectionReason: string | null;
  /** Sent back with a decision, so nobody approves text they have not seen. */
  updatedAt: string;
}

export interface RecipeDraftDto {
  title: string;
  description: string;
  category: RecipeCategory;
  difficulty: DifficultyLevel;
  timeInMinutes: number;
  coffeeDoseInGrams: number | null;
  coffeeYieldInGrams: number | null;
  milkInMl: number | null;
  cupSizeInMl: number | null;
  tastesLike: string;
  remixOfId: string | null;
  ingredients: { name: string; quantityValue: number; unit: string }[];
  steps: string[];
  /** Ids of up to 3 drinks that it makes, the main one first. */
  drinks: string[];
  /** Ids of photos already on the recipe and of new uploads, the cover first. */
  photos: string[];
}

export interface ReviewRecipeDto {
  approve: boolean;
  reason: string | null;
  updatedAt: string;
}
