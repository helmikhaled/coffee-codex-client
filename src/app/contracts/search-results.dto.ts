import { Reaction } from './cups.dto';
import { RecipeSummaryDto } from './recipe-summary.dto';

export interface DrinkPriceDto {
  drink: string;
  low: number;
  high: number;
}

export type PlaceKind = 'Other' | 'Specialty' | 'Kopitiam' | 'Mamak' | 'ChainOutlet';

export interface AreaDto {
  slug: string;
  name: string;
}

export interface PlaceSummaryDto {
  id: string;
  slug: string;
  name: string;
  aliases: string[];
  kind: PlaceKind;
  area: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  isPending: boolean;
  /** What members usually pay here, for up to 3 drinks. */
  prices: DrinkPriceDto[];
}

export interface DrinkSummaryDto {
  id: string;
  slug: string;
  name: string;
}

/** An area, a position, or neither for the best rated anywhere. */
export interface DrinkWhereDto {
  area?: string;
  latitude?: number;
  longitude?: number;
}

/** A cafe that serves a drink, and how we know. */
export interface DrinkPlaceDto {
  place: PlaceSummaryDto;
  /** Null below 3 raters. */
  drinkRating: number | null;
  drinkRaters: number;
  distanceKm: number | null;
  /** The last cup there that is not private. */
  lastHadAt: string | null;
  hadBy: number;
  /** How many people say that it is served. */
  saidYes: number;
  /** Null when it is not on a menu that we know. */
  menuCheckedAt: string | null;
}

export interface DrinkPlacesDto {
  drink: DrinkSummaryDto;
  /** What it is, in a few words. */
  about: { en: string; ms: string } | null;
  /** Best rated for the drink first. */
  places: DrinkPlaceDto[];
  /** Cafes that may serve it. We know nothing yet, so people are asked. */
  ask: PlaceSummaryDto[];
  recipes: RecipeSummaryDto[];
}

/** A cup someone logged, at a place or at home. It never says who. */
export interface LatestCupDto {
  drink: string | null;
  drinkSlug: string | null;
  placeId: string | null;
  place: string | null;
  area: string | null;
  recipeId: string | null;
  recipe: string | null;
  reaction: Reaction;
  loggedAt: string;
}

export interface SearchResultsDto {
  places: PlaceSummaryDto[];
  placeTotal: number;
  drinks: DrinkSummaryDto[];
  recipes: { id: string; title: string }[];
}

export interface PlaceImportResultDto {
  added: number;
  updated: number;
  skipped: number;
  goneFromMap: number;
}
