import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse, PageDto } from '../models/api-response.model';
import {
  SessionResponse,
  SessionSearchRequest,
  RevokeSessionRequest
} from '../models/identity.models';

@Injectable({
  providedIn: 'root'
})
export class SessionService {
  private readonly http = inject(HttpClient);

  searchSessions(request: Partial<SessionSearchRequest> = {}): Observable<ApiResponse<PageDto<SessionResponse>>> {
    const payload = {
      page: 0,
      size: 20,
      ...request
    };
    return this.http.post<ApiResponse<PageDto<SessionResponse>>>('/api/v1/sessions/search', payload);
  }

  revokeSession(request: RevokeSessionRequest): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>('/api/v1/sessions/revoke', request);
  }
}
