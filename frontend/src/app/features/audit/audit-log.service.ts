import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiResponse, PageDto } from '../../core/models/api-response.model';

/** One entry as identity-service returns it. */
export interface AuditEntry {
  referenceId: string;
  userReferenceId: string | null;
  eventCode: string;
  resultCode: string;
  ipAddress: string | null;
  userAgent: string | null;
  correlationId: string | null;
  metadataJson: string | null;
  createdAt: string;
}

export interface AuditSearchRequest {
  userReferenceId?: string;
  eventCode?: string;
  page: number;
  size: number;
}

/** Reads the real audit log. The core AuditService only returns sample rows. */
@Injectable({ providedIn: 'root' })
export class AuditLogService {
  private readonly http = inject(HttpClient);

  search(request: AuditSearchRequest): Observable<ApiResponse<PageDto<AuditEntry>>> {
    return this.http.post<ApiResponse<PageDto<AuditEntry>>>('/api/v1/audit/search', request);
  }
}
