import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PagedResponseDto } from '../../contracts/paged-response.dto';
import { UpdateProfileDto, UserProfileDto, UserRole } from '../../contracts/user-profile.dto';

@Injectable({ providedIn: 'root' })
export class UserApiService {
  private readonly httpClient = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  getMyProfile(): Observable<UserProfileDto> {
    return this.httpClient.get<UserProfileDto>(`${this.baseUrl}/me`);
  }

  updateMyProfile(profile: UpdateProfileDto): Observable<UserProfileDto> {
    return this.httpClient.put<UserProfileDto>(`${this.baseUrl}/me`, profile);
  }

  deleteMyAccount(keepRecipes: boolean): Observable<void> {
    return this.httpClient.delete<void>(`${this.baseUrl}/me`, { params: { keepRecipes } });
  }

  searchUsers(
    search: string,
    page: number,
    pageSize: number,
  ): Observable<PagedResponseDto<UserProfileDto>> {
    return this.httpClient.get<PagedResponseDto<UserProfileDto>>(`${this.baseUrl}/admin/users`, {
      params: { page, pageSize, ...(search ? { search } : {}) },
    });
  }

  changeRole(id: string, role: UserRole): Observable<void> {
    return this.httpClient.put<void>(`${this.baseUrl}/admin/users/${id}/role`, { role });
  }
}
