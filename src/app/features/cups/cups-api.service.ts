import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AddOnDto,
  AddPlaceDto,
  AddPlaceResultDto,
  ComparisonAnswerDto,
  CupDto,
  DrinkDto,
  GuestCupDto,
  ImportCupsResultDto,
  LogCupDto,
  LogCupResultDto,
  PlaceFromLinkDto,
} from '../../contracts/cups.dto';
import { PlaceSummaryDto } from '../../contracts/search-results.dto';

@Injectable({ providedIn: 'root' })
export class CupsApiService {
  private readonly httpClient = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  getDrinks(): Observable<DrinkDto[]> {
    return this.httpClient.get<DrinkDto[]>(`${this.baseUrl}/drinks`);
  }

  getAddOns(): Observable<AddOnDto[]> {
    return this.httpClient.get<AddOnDto[]>(`${this.baseUrl}/add-ons`);
  }

  getMyCups(): Observable<CupDto[]> {
    return this.httpClient.get<CupDto[]>(`${this.baseUrl}/me/cups`);
  }

  logCup(cup: LogCupDto): Observable<LogCupResultDto> {
    return this.httpClient.post<LogCupResultDto>(`${this.baseUrl}/me/cups`, cup);
  }

  /** @param comparisons Every answer so far. */
  compareCup(id: string, comparisons: ComparisonAnswerDto[]): Observable<LogCupResultDto> {
    return this.httpClient.put<LogCupResultDto>(`${this.baseUrl}/me/cups/${id}/comparisons`, {
      comparisons,
    });
  }

  /** @param cups Best first. */
  importCups(cups: GuestCupDto[]): Observable<ImportCupsResultDto> {
    return this.httpClient.post<ImportCupsResultDto>(`${this.baseUrl}/me/cups/import`, { cups });
  }

  setPrice(id: string, price: number): Observable<void> {
    return this.httpClient.put<void>(`${this.baseUrl}/me/cups/${id}/price`, { price });
  }

  removeCup(id: string): Observable<void> {
    return this.httpClient.delete<void>(`${this.baseUrl}/me/cups/${id}`);
  }

  /** Whether the person says that a cafe serves a drink. */
  answerServes(placeId: string, drinkId: string, serves: boolean): Observable<void> {
    return this.httpClient.put<void>(`${this.baseUrl}/me/serves`, { placeId, drinkId, serves });
  }

  findPlaces(query: string): Observable<PlaceSummaryDto[]> {
    return this.httpClient.get<PlaceSummaryDto[]>(`${this.baseUrl}/me/places`, { params: { q: query } });
  }

  getPlace(id: string): Observable<PlaceSummaryDto> {
    return this.httpClient.get<PlaceSummaryDto>(`${this.baseUrl}/me/places/${encodeURIComponent(id)}`);
  }

  readPlaceLink(link: string): Observable<PlaceFromLinkDto> {
    return this.httpClient.post<PlaceFromLinkDto>(`${this.baseUrl}/me/places/from-link`, { link });
  }

  addPlace(place: AddPlaceDto): Observable<AddPlaceResultDto> {
    return this.httpClient.post<AddPlaceResultDto>(`${this.baseUrl}/me/places`, place);
  }
}
