/** Why a moderator may want to look at a cafe or a recipe. */
export type Attention =
  | 'Reported'
  | 'NoPosition'
  | 'OutsideKlangValley'
  | 'MaybeTwice'
  | 'WaitsForApproval'
  | 'NewPictures'
  | 'Changed';

export type PlaceColumn =
  'Name' | 'Area' | 'Drinks' | 'Cups' | 'Position' | 'Status' | 'Added' | 'Updated';
export type RecipeColumn = 'Name' | 'Author' | 'Brews' | 'Status' | 'Added' | 'Updated';

export type PlaceStatus = 'Active' | 'Pending' | 'Closed' | 'Hidden';

export interface PlaceOverviewDto {
  id: string;
  name: string;
  area: string;
  address: string | null;
  /** How many are on its menu. */
  drinks: number;
  /** How many cups people logged there. */
  cups: number;
  hasPosition: boolean;
  status: PlaceStatus;
  createdAt: string;
  updatedAt: string;
  attention: Attention[];
}

export interface PlaceDetailDto {
  place: PlaceOverviewDto;
  latitude: number | null;
  longitude: number | null;
  /** The position is only the middle of its street or building. */
  isStreetPosition: boolean;
  /** Null for a cafe that someone added. The others follow the map. */
  osmId: string | null;
  /** Cafes that may be the same one. */
  twins: PlaceTwinDto[];
}

/** What the map makes of an address. */
export interface AddressCheckDto {
  /** The middle of the street or building, or null when nothing was found. */
  latitude: number | null;
  longitude: number | null;
  /** The name of that street or building. */
  found: string | null;
  /** Names that the map does not have in that area. */
  unknown: string[];
  /** Streets that are on the map, but whose middle says too little. */
  tooLong: string[];
  /** False when the map did not answer in time. */
  hasAnswer: boolean;
}

export interface PlaceTwinDto {
  place: PlaceOverviewDto;
  latitude: number | null;
  longitude: number | null;
  /** From the other cafe, when both have a position. */
  metres: number | null;
  isRoughly: boolean;
}

export interface RecipeOverviewDto {
  id: string;
  name: string;
  /** Empty when they deleted their account. */
  author: string;
  brews: number;
  status: 'Live' | 'Pending' | 'Rejected' | 'Hidden';
  createdAt: string;
  updatedAt: string;
  attention: Attention[];
}

export interface OverviewPageDto<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  /** How many of everything that matches the search need attention. */
  attentionCount: number;
}

export interface OverviewQuery<TColumn> {
  search: string;
  sort: TColumn;
  descending: boolean;
  attention: boolean;
  page: number;
}
