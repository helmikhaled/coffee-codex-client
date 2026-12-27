import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MenuDto, SaveMenuDto } from '../../contracts/menus.dto';

@Injectable({ providedIn: 'root' })
export class MenusApiService {
  private readonly httpClient = inject(HttpClient);
  private readonly menusUrl = `${environment.apiBaseUrl.replace(/\/+$/, '')}/mod/menus`;

  getAll(): Observable<MenuDto[]> {
    return this.httpClient.get<MenuDto[]>(this.menusUrl);
  }

  save(id: string, menu: SaveMenuDto): Observable<void> {
    return this.httpClient.put<void>(`${this.menusUrl}/${encodeURIComponent(id)}`, menu);
  }
}
