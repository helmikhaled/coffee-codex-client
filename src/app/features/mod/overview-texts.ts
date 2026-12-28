import { formatDate } from '@angular/common';
import { Attention, PlaceOverviewDto, PlaceStatus } from '../../contracts/overview.dto';

export const attentionTexts: Record<Attention, string> = {
  Reported: 'Reported',
  NoPosition: 'Not in “near me”',
  OutsideKlangValley: 'Outside Klang Valley',
  MaybeTwice: 'Maybe listed twice',
  WaitsForApproval: 'Waits for approval',
  NewPictures: 'New pictures to approve',
  Changed: 'Changed by its author',
};

export const placeStatuses: Record<PlaceStatus, string> = {
  Active: 'Open',
  Pending: 'Not confirmed',
  Closed: 'Closed',
  Hidden: 'Hidden',
};

/** Such as "Bangsar, 12 drinks on the menu, 1 cup". */
export function placeSummary(place: PlaceOverviewDto): string {
  return [
    place.area,
    place.drinks ? `${count(place.drinks, 'drink')} on the menu` : 'no menu yet',
    count(place.cups, 'cup'),
    ...(place.status === 'Active' ? [] : [placeStatuses[place.status].toLowerCase()]),
  ].join(', ');
}

export function count(number: number, word: string): string {
  return `${number} ${word}${number === 1 ? '' : 's'}`;
}

export function toDate(date: string): string {
  return formatDate(date, 'd MMM y', 'en-US');
}

export function toDates(item: { createdAt: string; updatedAt: string }): string {
  const [added, updated] = [toDate(item.createdAt), toDate(item.updatedAt)];
  return added === updated ? `Added ${added}` : `Added ${added}, updated ${updated}`;
}
