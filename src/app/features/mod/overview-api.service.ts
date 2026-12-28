import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AddressCheckDto,
  OverviewPageDto,
  OverviewQuery,
  PlaceColumn,
  PlaceDetailDto,
  PlaceOverviewDto,
  PlaceStatus,
  RecipeColumn,
  RecipeOverviewDto,
} from '../../contracts/overview.dto';

export interface Spot {
  latitude: number;
  longitude: number;
}

@Injectable({ providedIn: 'root' })
export class OverviewApiService {
  private readonly httpClient = inject(HttpClient);
  private readonly modUrl = `${environment.apiBaseUrl.replace(/\/+$/, '')}/mod`;
  private readonly url = `${this.modUrl}/overview`;

  getPlaces(query: OverviewQuery<PlaceColumn>): Observable<OverviewPageDto<PlaceOverviewDto>> {
    return this.get('places', query);
  }

  getRecipes(query: OverviewQuery<RecipeColumn>): Observable<OverviewPageDto<RecipeOverviewDto>> {
    return this.get('recipes', query);
  }

  getPlace(id: string): Observable<PlaceDetailDto> {
    return this.httpClient.get<PlaceDetailDto>(`${this.url}/places/${encodeURIComponent(id)}`);
  }

  /** `sameAs` is the cafe that stays, when this one was listed twice. */
  setStatus(id: string, status: PlaceStatus, sameAs: string | null = null): Observable<void> {
    return this.change(id, 'status', { status, sameAs });
  }

  /** Looks for its street on the map, and saves nothing. */
  checkAddress(id: string, address: string): Observable<AddressCheckDto> {
    return this.httpClient.post<AddressCheckDto>(
      `${this.modUrl}/places/${encodeURIComponent(id)}/address/check`,
      { address },
    );
  }

  /** With the middle of its street, when the moderator saw that it is right. */
  setAddress(id: string, address: string, street: Spot | null): Observable<void> {
    return this.change(id, 'address', {
      address,
      latitude: street?.latitude ?? null,
      longitude: street?.longitude ?? null,
    });
  }

  setPosition(id: string, { latitude, longitude }: Spot, isTyped: boolean): Observable<void> {
    return this.change(id, 'position', { latitude, longitude, isTyped });
  }

  setDifferent(id: string, otherId: string): Observable<void> {
    return this.change(id, `different/${encodeURIComponent(otherId)}`, null);
  }

  private change(id: string, what: string, body: unknown): Observable<void> {
    return this.httpClient.put<void>(
      `${this.modUrl}/places/${encodeURIComponent(id)}/${what}`,
      body,
    );
  }

  private get<T>(list: string, query: OverviewQuery<string>): Observable<OverviewPageDto<T>> {
    const { search, ...rest } = query;
    return this.httpClient.get<OverviewPageDto<T>>(`${this.url}/${list}`, {
      params: { ...rest, ...(search ? { search } : {}) },
    });
  }
}
