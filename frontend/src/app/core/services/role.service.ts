import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse, PageDto } from '../models/api-response.model';
import {
  RoleResponse,
  RoleSearchRequest,
  RoleDetailRequest,
  CreateRoleRequest,
  AssignRolePermissionRequest,
  RevokeRolePermissionRequest
} from '../models/identity.models';

@Injectable({
  providedIn: 'root'
})
export class RoleService {
  private readonly http = inject(HttpClient);

  searchRoles(request: Partial<RoleSearchRequest> = {}): Observable<ApiResponse<PageDto<RoleResponse>>> {
    const payload = {
      page: 0,
      size: 20,
      ...request
    };
    return this.http.post<ApiResponse<PageDto<RoleResponse>>>('/api/v1/roles/search', payload);
  }

  getRoleDetail(request: RoleDetailRequest): Observable<ApiResponse<RoleResponse>> {
    return this.http.post<ApiResponse<RoleResponse>>('/api/v1/roles/detail', request);
  }

  createRole(request: CreateRoleRequest): Observable<ApiResponse<RoleResponse>> {
    return this.http.post<ApiResponse<RoleResponse>>('/api/v1/roles/create', request);
  }

  assignPermission(request: AssignRolePermissionRequest): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>('/api/v1/roles/assign-permission', request);
  }

  revokePermission(request: RevokeRolePermissionRequest): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>('/api/v1/roles/revoke-permission', request);
  }
}
