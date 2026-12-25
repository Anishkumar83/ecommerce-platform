import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse, PageDto } from '../models/api-response.model';
import {
  PermissionResponse,
  PermissionSearchRequest,
  PermissionDetailRequest,
  CreatePermissionRequest
} from '../models/identity.models';

@Injectable({
  providedIn: 'root'
})
export class PermissionService {
  private readonly http = inject(HttpClient);

  searchPermissions(request: Partial<PermissionSearchRequest> = {}): Observable<ApiResponse<PageDto<PermissionResponse>>> {
    const payload = {
      page: 0,
      size: 20,
      ...request
    };
    return this.http.post<ApiResponse<PageDto<PermissionResponse>>>('/api/v1/permissions/search', payload);
  }

  getPermissionDetail(request: PermissionDetailRequest): Observable<ApiResponse<PermissionResponse>> {
    return this.http.post<ApiResponse<PermissionResponse>>('/api/v1/permissions/detail', request);
  }

  createPermission(request: CreatePermissionRequest): Observable<ApiResponse<PermissionResponse>> {
    return this.http.post<ApiResponse<PermissionResponse>>('/api/v1/permissions/create', request);
  }
}
