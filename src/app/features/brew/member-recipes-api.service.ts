import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { OwnRecipeDto, RecipeDraftDto, RecipeForReviewDto, ReviewRecipeDto } from '../../contracts/member-recipes.dto';

/** Recipes that members write, and their review by moderators. */
@Injectable({ providedIn: 'root' })
export class MemberRecipesApiService {
  private readonly httpClient = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  getOwn(): Observable<OwnRecipeDto[]> {
    return this.httpClient.get<OwnRecipeDto[]>(`${this.baseUrl}/me/recipes`);
  }

  getForEdit(id: string): Observable<RecipeForReviewDto> {
    return this.httpClient.get<RecipeForReviewDto>(this.ownUrl(id));
  }

  create(draft: RecipeDraftDto): Observable<{ id: string }> {
    return this.httpClient.post<{ id: string }>(`${this.baseUrl}/me/recipes`, draft);
  }

  edit(id: string, draft: RecipeDraftDto): Observable<void> {
    return this.httpClient.put<void>(this.ownUrl(id), draft);
  }

  getQueue(): Observable<RecipeForReviewDto[]> {
    return this.httpClient.get<RecipeForReviewDto[]>(`${this.baseUrl}/mod/recipes`);
  }

  review(id: string, decision: ReviewRecipeDto): Observable<void> {
    return this.httpClient.post<void>(`${this.baseUrl}/mod/recipes/${encodeURIComponent(id)}/review`, decision);
  }

  private ownUrl(id: string): string {
    return `${this.baseUrl}/me/recipes/${encodeURIComponent(id)}`;
  }
}
