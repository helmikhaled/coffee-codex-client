/** Why a moderator may want to look at a cafe or a recipe. */
export type Attention =
  | 'Reported'
  | 'Hidden'
  | 'NoPosition'
  | 'OutsideKlangValley'
  | 'MaybeTwice'
  | 'WaitsForApproval'
  | 'NewPictures'
  | 'Changed';

export type PlaceColumn =
  'Name' | 'Area' | 'Drinks' | 'Cups' | 'Position' | 'Status' | 'Added' | 'Updated';
export type RecipeColumn = 'Name' | 'Author' | 'Brews' | 'Status' | 'Added' | 'Updated';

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
  status: 'Active' | 'Pending' | 'Closed' | 'Hidden';
  createdAt: string;
  updatedAt: string;
  attention: Attention[];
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
