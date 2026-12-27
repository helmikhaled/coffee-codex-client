import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AreaDto,
  DrinkPlacesDto,
  DrinkWhereDto,
  LatestCupDto,
  PlaceImportResultDto,
  PlaceSummaryDto,
  SearchResultsDto,
} from '../../contracts/search-results.dto';

import { publicPhotoUrl } from '../photos/photos.service';

@Injectable({ providedIn: 'root' })
export class CatalogApiService {
  private readonly httpClient = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  getAreas(): Observable<AreaDto[]> {
    return this.httpClient.get<AreaDto[]>(`${this.baseUrl}/areas`);
  }

  search(query: string, area: string): Observable<SearchResultsDto> {
    return this.httpClient.get<SearchResultsDto>(`${this.baseUrl}/search`, {
      params: { ...(query && { q: query }), ...(area && { area }) },
    });
  }

  /** The position goes in the body, so that it is not in any address or log. */
  findForDrink(slug: string, where: DrinkWhereDto): Observable<DrinkPlacesDto> {
    return this.httpClient
      .post<DrinkPlacesDto>(`${this.baseUrl}/drinks/${encodeURIComponent(slug)}/places`, where)
      .pipe(
        map((found) => ({
          ...found,
          recipes: found.recipes.map((recipe) => ({
            ...recipe,
            thumbnailUrl: publicPhotoUrl(recipe.thumbnailUrl ?? ''),
          })),
        })),
      );
  }

  getLatestCups(): Observable<LatestCupDto[]> {
    return this.httpClient.get<LatestCupDto[]>(`${this.baseUrl}/cups/latest`);
  }

  getPlace(id: string): Observable<PlaceSummaryDto> {
    return this.httpClient.get<PlaceSummaryDto>(`${this.baseUrl}/places/${encodeURIComponent(id)}`);
  }

  importPlaces(): Observable<PlaceImportResultDto> {
    return this.httpClient.post<PlaceImportResultDto>(`${this.baseUrl}/admin/places/import`, null);
  }
}
