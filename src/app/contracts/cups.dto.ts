import { PlaceKind, PlaceSummaryDto } from './search-results.dto';

export type Reaction = 'Loved' | 'Fine' | 'NotForMe';
export type ComparisonResult = 'Better' | 'Tie' | 'Worse';
export type DrinkCategory = 'Other' | 'EspressoMilk' | 'Black' | 'Kopitiam' | 'Tea' | 'Matcha';

export type AddOn =
  | 'Iced'
  | 'Hot'
  | 'LessSweet'
  | 'NoSugar'
  | 'ExtraShot'
  | 'OatMilk'
  | 'SoyMilk'
  | 'AlmondMilk'
  | 'CoconutMilk'
  | 'SaltedCaramel'
  | 'Caramel'
  | 'Vanilla'
  | 'Hazelnut'
  | 'Pistachio'
  | 'GulaMelaka'
  | 'Boba'
  | 'ExtraMilo';
/** What the person tasted. Others only ever see totals. */
export type QuickNote =
  | 'Balanced'
  | 'Smooth'
  | 'Rich'
  | 'Aromatic'
  | 'TooSweet'
  | 'TooBitter'
  | 'TooSour'
  | 'TooStrong'
  | 'TooWeak'
  | 'TooMilky'
  | 'TooHot'
  | 'NotHotEnough';

export type AddOnGroup = 'Temperature' | 'Sweetness' | 'Shot' | 'Milk' | 'Flavour' | 'Topping';

/** Something a drink can be ordered with. A cup has at most one of each group. */
export interface AddOnDto {
  id: AddOn;
  group: AddOnGroup;
  /** What people type for it. */
  words: string[];
}

export interface DrinkDto {
  id: string;
  slug: string;
  name: string;
  category: DrinkCategory;
  aliases: string[];
}

export interface CupDto {
  id: string;
  /** A home brew has no place, area or category, and its drink is the recipe's title. */
  placeId: string | null;
  place: string | null;
  area: string | null;
  drink: string;
  drinkCategory: DrinkCategory | null;
  /** How it was ordered. The score is for the drink itself. */
  addOns: AddOn[];
  quickNotes: QuickNote[];
  reaction: Reaction;
  score: number;
  rank: number;
  note: string | null;
  isPrivate: boolean;
  createdAt: string;
  /** What the person paid, in ringgit. */
  price: number | null;
  recipeId: string | null;
  photoId: string | null;
}

export interface ComparisonAnswerDto {
  otherId: string;
  result: ComparisonResult;
}

/** A place with one drink, or a recipe alone. */
export interface LogCupDto {
  placeId: string | null;
  recipeId: string | null;
  drinkId: string | null;
  customDrink: string | null;
  addOns: AddOn[];
  quickNotes: QuickNote[];
  reaction: Reaction;
  note: string;
  isPrivate: boolean;
  /** Saves the cup before asking which was better. */
  saveFirst: true;
}

/** The saved cup, and another to compare it with if an answer makes its score more exact. */
export interface LogCupResultDto {
  compareWith: CupDto | null;
  acceptedComparisons: number;
  saved: CupDto;
  listCount: number;
}

/** What the log form collects. */
export interface NewCup {
  /** What was had: a drink at a place, or a home brew of a recipe. */
  subject:
    | {
        place: PlaceSummaryDto;
        drink: { id: string | null; name: string; category: DrinkCategory };
        recipe: null;
      }
    | { place: null; drink: null; recipe: { id: string; title: string } };
  addOns: AddOn[];
  quickNotes: QuickNote[];
  reaction: Reaction;
  note: string;
  isPrivate: boolean;
}

/** A cup that was logged before signing in. */
export type GuestCupDto = Omit<LogCupDto, 'saveFirst' | 'note'> & {
  id: string;
  note: string | null;
  price: number | null;
};

export interface ImportCupsResultDto {
  imported: number;
  /** Cups over today's limit, to send another day. */
  remaining: string[];
}

export interface AddPlaceDto {
  name: string;
  kind: PlaceKind;
  areaSlug: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  isDifferent: boolean;
}

/** What a Google link says about a place. The area and address are null when not known. */
export interface PlaceFromLinkDto {
  name: string;
  kind: PlaceKind;
  areaSlug: string | null;
  address: string | null;
  /** It is not in Klang Valley, so it cannot be added. */
  isOutside: boolean;
}

/** Either the added place, or places it may be a copy of. */
export interface AddPlaceResultDto {
  added: PlaceSummaryDto | null;
  similar: PlaceSummaryDto[];
  /** The one in similar is the same place, so it cannot be added again. */
  isSame: boolean;
}
