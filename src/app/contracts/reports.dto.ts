export type ReportTarget = 'Recipe' | 'Place';
export type ReportReason =
  'WrongDetails' | 'Offensive' | 'Unsafe' | 'Copied' | 'Closed' | 'Duplicate' | 'Other';
export type ReportDecision = 'Keep' | 'TakeDown' | 'Closed';

export interface ReportDto {
  target: ReportTarget;
  targetId: string;
  reason: ReportReason;
  note: string;
}

/** Everything reported about one recipe or place. It never says who reported it. */
export interface ReportedItemDto {
  target: ReportTarget;
  targetId: string;
  name: string;
  /** The author of a recipe, or the area of a place. */
  detail: string;
  isHidden: boolean;
  reports: { reason: ReportReason; note: string | null; createdAt: string }[];
}

/** Someone behind a score, without saying which score they gave. */
export interface ScorerDto {
  id: string;
  name: string;
  joinedAt: string;
  cups: number;
}

/** A drink at a cafe where most people behind the score joined in the past 48 hours. */
export interface YoungScoreDto {
  placeId: string;
  place: string;
  area: string;
  drink: string;
  rating: number;
  raters: number;
  people: ScorerDto[];
}

export interface YoungScoresDto {
  scores: YoungScoreDto[];
  leftOut: ScorerDto[];
}
