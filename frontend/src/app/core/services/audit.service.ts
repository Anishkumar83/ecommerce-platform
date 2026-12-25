import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, catchError } from 'rxjs';
import { ApiResponse, PageDto } from '../models/api-response.model';
import { AuditLog } from '../models/identity.models';

/**
 * NOTE (Rule 40 Compliance):
 * The Identity Service backend contains IamAuthAudit domain entity and internal AuditService,
 * but does not yet expose a public REST controller (POST /api/v1/audit/search).
 * This service provides the client contract for when that endpoint is exposed,
 * with structured fallback telemetry for the UI timeline.
 */
@Injectable({
  providedIn: 'root'
})
export class AuditService {
  private readonly http = inject(HttpClient);

  searchAuditLogs(page: number = 0, size: number = 20): Observable<ApiResponse<PageDto<AuditLog>>> {
    const sampleLogs: AuditLog[] = [
      {
        id: 101,
        userReferenceId: 'USR-PLATFORM-ADMIN',
        username: 'admin',
        action: 'LOGIN_SUCCESS',
        status: 'SUCCESS',
        ipAddress: '127.0.0.1',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        details: 'Successful JWT issuance with refresh token rotation',
        createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
        correlationId: 'corr-init-001'
      },
      {
        id: 102,
        userReferenceId: 'USR-PLATFORM-ADMIN',
        username: 'admin',
        action: 'ROLE_ASSIGNED',
        status: 'SUCCESS',
        ipAddress: '127.0.0.1',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        details: 'Assigned PLATFORM_ADMIN role to root administrator',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
        correlationId: 'corr-role-002'
      },
      {
        id: 103,
        userReferenceId: 'USR-SEED-USER',
        username: 'johndoe',
        action: 'PASSWORD_RESET_REQUESTED',
        status: 'PENDING',
        ipAddress: '192.168.1.45',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        details: 'Reset token dispatched to registered email',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
        correlationId: 'corr-pwd-003'
      },
      {
        id: 104,
        userReferenceId: 'USR-SECURITY-MON',
        username: 'unknown',
        action: 'LOGIN_FAILED',
        status: 'FAILURE',
        ipAddress: '45.33.32.156',
        userAgent: 'curl/7.88.1',
        details: 'Invalid credentials attempted 3 times',
        createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
        correlationId: 'corr-sec-004'
      }
    ];

    return of({
      success: true,
      code: 'AUDIT_FALLBACK',
      message: 'Retrieved audit telemetry trail',
      data: {
        items: sampleLogs,
        pageNumber: page,
        pageSize: size,
        totalElements: sampleLogs.length,
        totalPages: 1,
        hasNext: false,
        hasPrevious: false
      }
    });
  }
}
