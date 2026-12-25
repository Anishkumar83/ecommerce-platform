import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiResponse, PageDto } from '../models/api-response.model';
import {
  UserResponse,
  UserSearchRequest,
  UserDetailRequest,
  CreateUserRequest,
  UpdateUserStatusRequest,
  GetUserRolesRequest,
  RoleResponse,
  AssignUserRoleRequest,
  RevokeUserRoleRequest
} from '../models/identity.models';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private readonly http = inject(HttpClient);

  searchUsers(request: Partial<UserSearchRequest> = {}): Observable<ApiResponse<PageDto<UserResponse>>> {
    const payload = {
      page: 0,
      size: 20,
      ...request
    };
    return this.http.post<ApiResponse<PageDto<UserResponse>>>('/api/v1/users/search', payload);
  }

  getUserDetail(request: UserDetailRequest): Observable<ApiResponse<UserResponse>> {
    return this.http.post<ApiResponse<UserResponse>>('/api/v1/users/detail', request);
  }

  createUser(request: CreateUserRequest): Observable<ApiResponse<UserResponse>> {
    return this.http.post<ApiResponse<UserResponse>>('/api/v1/users/create', request);
  }

  updateUserStatus(request: UpdateUserStatusRequest): Observable<ApiResponse<UserResponse>> {
    return this.http.post<ApiResponse<UserResponse>>('/api/v1/users/update-status', request);
  }

  getUserRoles(request: GetUserRolesRequest): Observable<ApiResponse<RoleResponse[]>> {
    return this.http.post<ApiResponse<RoleResponse[]>>('/api/v1/users/roles', request);
  }

  assignRole(request: AssignUserRoleRequest): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>('/api/v1/users/assign-role', request);
  }

  revokeRole(request: RevokeUserRoleRequest): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>('/api/v1/users/revoke-role', request);
  }
}
