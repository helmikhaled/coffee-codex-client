import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ReportDecision, ReportDto, ReportedItemDto } from '../../contracts/reports.dto';

@Injectable({ providedIn: 'root' })
export class ReportsApiService {
  private readonly httpClient = inject(HttpClient);
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/+$/, '');

  send(report: ReportDto): Observable<void> {
    return this.httpClient.post<void>(`${this.baseUrl}/me/reports`, report);
  }

  getOpen(): Observable<ReportedItemDto[]> {
    return this.httpClient.get<ReportedItemDto[]>(`${this.baseUrl}/mod/reports`);
  }

  decide(item: ReportedItemDto, decision: ReportDecision, reason: string | null): Observable<void> {
    return this.httpClient.post<void>(
      `${this.baseUrl}/mod/reports/${item.target}/${item.targetId}`,
      { decision, reason },
    );
  }
}
