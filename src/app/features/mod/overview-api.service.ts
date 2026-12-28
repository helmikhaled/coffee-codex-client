import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  OverviewPageDto,
  OverviewQuery,
  PlaceColumn,
  PlaceOverviewDto,
  RecipeColumn,
  RecipeOverviewDto,
} from '../../contracts/overview.dto';

@Injectable({ providedIn: 'root' })
export class OverviewApiService {
  private readonly httpClient = inject(HttpClient);
  private readonly url = `${environment.apiBaseUrl.replace(/\/+$/, '')}/mod/overview`;

  getPlaces(query: OverviewQuery<PlaceColumn>): Observable<OverviewPageDto<PlaceOverviewDto>> {
    return this.get('places', query);
  }

  getRecipes(query: OverviewQuery<RecipeColumn>): Observable<OverviewPageDto<RecipeOverviewDto>> {
    return this.get('recipes', query);
  }

  private get<T>(list: string, query: OverviewQuery<string>): Observable<OverviewPageDto<T>> {
    const { search, ...rest } = query;
    return this.httpClient.get<OverviewPageDto<T>>(`${this.url}/${list}`, {
      params: { ...rest, ...(search ? { search } : {}) },
    });
  }
}
