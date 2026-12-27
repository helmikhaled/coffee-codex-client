import { PlaceSummaryDto } from '../../contracts/search-results.dto';

/** Name and address find the cafe's own listing on Google Maps; coordinates alone would only show a pin. */
export function googleMapsUrl(place: PlaceSummaryDto): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name}, ${place.address ?? place.area}`)}`;
}
