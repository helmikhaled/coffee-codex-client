import { DrinkSummaryDto } from './search-results.dto';

export type RecipeCategory = 'Classic' | 'Modern' | 'Citrus' | 'Dessert' | 'Iced';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface RecipeSummaryDto {
  id: string;
  slug: string;
  title: string;
  category: RecipeCategory;
  thumbnailUrl: string;
  brewCount: number;
  authorName: string;
  difficulty: DifficultyLevel;
  timeInMinutes: number | null;
  /** The main drink that it makes. */
  drink: DrinkSummaryDto | null;
  /** Up to 3, the main one first. */
  drinks: DrinkSummaryDto[];
  /** From people who brewed it, 0 to 10, or null below 3 people. */
  rating: number | null;
  raters: number;
}
