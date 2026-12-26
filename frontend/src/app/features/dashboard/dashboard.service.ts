import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiResponse, PageDto } from '../../core/models/api-response.model';

export interface DailyActivity {
  /** yyyy-MM-dd */
  day: string;
  signIns: number;
  failedSignIns: number;
  changes: number;
}

export interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalRoles: number;
  totalPermissions: number;
  activeSessions: number;
  /** The last 30 days, oldest first. */
  dailyActivity: DailyActivity[];
}

export interface AuditEvent {
  referenceId: string;
  userReferenceId: string | null;
  eventCode: string;
  resultCode: string;
  ipAddress: string | null;
  userAgent: string | null;
  metadataJson: string | null;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly http = inject(HttpClient);

  stats(): Observable<DashboardStats> {
    return this.http.post<ApiResponse<DashboardStats>>('/api/v1/dashboard/stats', {}).pipe(map((res) => res.data));
  }

  recentEvents(size: number): Observable<AuditEvent[]> {
    return this.http
      .post<ApiResponse<PageDto<AuditEvent>>>('/api/v1/audit/search', { page: 0, size })
      .pipe(map((res) => res.data?.items ?? []));
  }
}
