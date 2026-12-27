export interface UserResponse {
  referenceId: string;
  username: string;
  email: string;
  statusCode: string;
  activeCode: string;
  emailVerified: boolean;
  lastLoginAt?: string;
  failedLoginCount: number;
  lockedUntil?: string;
  version: number;
  createdAt: string;
  updatedAt?: string;
  roles?: string[];
  partyReferenceId?: string;
}

export interface RoleResponse {
  referenceId: string;
  roleCode: string;
  roleName: string;
  description?: string;
  statusCode: string;
  activeCode: string;
  version: number;
  createdAt: string;
  permissions?: string[];
}

export interface PermissionResponse {
  referenceId: string;
  permissionCode: string;
  permissionName: string;
  resourceCode: string;
  operationCode: string;
  description?: string;
  statusCode: string;
  activeCode: string;
  version: number;
  createdAt: string;
}

export interface SessionResponse {
  sessionReferenceId: string;
  userReferenceId: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  lastAccessedAt: string;
  expiresAt: string;
  active: boolean;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserResponse;
}

export interface TokenValidationResponse {
  valid: boolean;
  username: string;
  userReferenceId: string;
  roles: string[];
  permissions: string[];
}

/* Authentication Requests */
export interface LoginRequest {
  username: string;
  password: string;
  deviceId?: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
  deviceId?: string;
}

export interface LogoutRequest {
  refreshToken: string;
  allSessions?: boolean;
}

export interface ValidateTokenRequest {
  token: string;
}

export interface ForgotPasswordRequest {
  usernameOrEmail: string;
}

export interface ResetPasswordRequest {
  resetToken: string;
  newPassword: string;
}

/* User Requests */
export interface UserSearchRequest {
  searchText?: string;
  statusCode?: string;
  activeCode?: string;
  roleCode?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: string;
}

export interface UserDetailRequest {
  referenceId?: string;
  username?: string;
  email?: string;
}

export interface CreateUserRequest {
  username: string;
  email: string;
  password: string;
  emailVerified?: boolean;
  idempotencyKey?: string;
}

export interface UpdateUserStatusRequest {
  referenceId: string;
  statusCode: string;
  activeCode?: string;
  expectedVersion?: number;
}

export interface GetUserRolesRequest {
  userReferenceId: string;
}

export interface AssignUserRoleRequest {
  userReferenceId: string;
  roleCode: string;
  idempotencyKey?: string;
}

export interface RevokeUserRoleRequest {
  userReferenceId: string;
  roleCode: string;
}

/* Role Requests */
export interface RoleSearchRequest {
  searchText?: string;
  statusCode?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: string;
}

export interface RoleDetailRequest {
  roleCode?: string;
  referenceId?: string;
}

export interface CreateRoleRequest {
  roleCode: string;
  roleName: string;
  description?: string;
  idempotencyKey?: string;
}

export interface AssignRolePermissionRequest {
  roleCode: string;
  permissionCode: string;
  idempotencyKey?: string;
}

export interface RevokeRolePermissionRequest {
  roleCode: string;
  permissionCode: string;
}

/* Permission Requests */
export interface PermissionSearchRequest {
  resourceCode?: string;
  searchText?: string;
  statusCode?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: string;
}

export interface PermissionDetailRequest {
  permissionCode?: string;
  referenceId?: string;
}

export interface CreatePermissionRequest {
  permissionCode: string;
  permissionName: string;
  resourceCode: string;
  operationCode: string;
  description?: string;
}

/* Session Requests */
export interface SessionSearchRequest {
  userReferenceId?: string;
  statusCode?: string;
  page?: number;
  size?: number;
}

export interface RevokeSessionRequest {
  sessionReferenceId: string;
  userReferenceId?: string;
}

/* Audit Model */
export interface AuditLog {
  id?: number;
  userReferenceId?: string;
  username?: string;
  action: string;
  status: string;
  ipAddress?: string;
  userAgent?: string;
  details?: string;
  createdAt: string;
  correlationId?: string;
}

/* User Preferences */
export interface UserPreferences {
  navigationMode: 'SIDEBAR' | 'TOP_NAV';
  sidebarCollapsed: boolean;
  theme: 'LIGHT' | 'DARK' | 'SYSTEM';
}
