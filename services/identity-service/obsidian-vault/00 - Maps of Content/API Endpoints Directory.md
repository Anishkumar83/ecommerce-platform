---
title: Identity Service - API Endpoints Directory
tags:
  - moc
  - api
  - rest
layer: presentation
status: production-ready
---

# 📡 23 POST-Only REST Endpoints Directory

Every single endpoint in `identity-service` utilizes the **HTTP POST** method, enforcing clean request payload contracts, zero data leakage via URL query strings, and standardized `ApiResponse<T>` envelope responses.

---

## 1. Authentication & Tokens (`/api/v1/auth`)

Managed by: [[AuthController]] | Core Service: [[AuthenticationService]]

| Endpoint | Request Body | Response Payload | Description |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/auth/login` | `LoginRequest` | `LoginResponse` | Authenticates username/email & password. Returns JWT + refresh token. |
| `POST /api/v1/auth/refresh-token` | `RefreshTokenRequest` | `LoginResponse` | Validates refresh token, rotates token family, issues fresh JWT. |
| `POST /api/v1/auth/validate-token` | `ValidateTokenRequest` | `TokenValidationResponse` | Checks JWT signature, expiration, and extracts claims. |
| `POST /api/v1/auth/logout` | `LogoutRequest` | `Void` | Revokes single refresh token or invalidates all sessions. |
| `POST /api/v1/auth/forgot-password`| `ForgotPasswordRequest`| `Void` | Initiates 15-min password reset token and writes audit event. |
| `POST /api/v1/auth/reset-password` | `ResetPasswordRequest` | `Void` | Confirms password change using reset token and checks last 5 history. |

---

## 2. User Management (`/api/v1/users`)

Managed by: [[UserController]] | Core Service: [[UserService]]

| Endpoint | Request Body | Response Payload | Security Authority |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/users/create` | `CreateUserRequest` | `UserResponse` | `USER_CREATE` or `PLATFORM_ADMIN` |
| `POST /api/v1/users/search` | `UserSearchRequest` | `PageDto<UserResponse>` | `USER_READ` or `PLATFORM_ADMIN` |
| `POST /api/v1/users/detail` | `UserDetailRequest` | `UserResponse` | `USER_READ` or `PLATFORM_ADMIN` |
| `POST /api/v1/users/update-status` | `UpdateUserStatusRequest` | `UserResponse` | `USER_UPDATE` or `PLATFORM_ADMIN` |
| `POST /api/v1/users/roles` | `GetUserRolesRequest` | `List<RoleResponse>` | `ROLE_READ` or `PLATFORM_ADMIN` |
| `POST /api/v1/users/assign-role` | `AssignUserRoleRequest` | `Void` | `ROLE_ASSIGN` or `PLATFORM_ADMIN` |
| `POST /api/v1/users/revoke-role` | `RevokeUserRoleRequest` | `Void` | `ROLE_REVOKE` or `PLATFORM_ADMIN` |

---

## 3. Role Management (`/api/v1/roles`)

Managed by: [[RoleController]] | Core Service: [[RoleService]]

| Endpoint | Request Body | Response Payload | Security Authority |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/roles/create` | `CreateRoleRequest` | `RoleResponse` | `PLATFORM_ADMIN` |
| `POST /api/v1/roles/search` | `RoleSearchRequest` | `PageDto<RoleResponse>` | `PLATFORM_ADMIN` or `ROLE_READ` |
| `POST /api/v1/roles/detail` | `RoleDetailRequest` | `RoleResponse` | `PLATFORM_ADMIN` or `ROLE_READ` |
| `POST /api/v1/roles/assign-permission` | `AssignRolePermissionRequest` | `Void` | `PLATFORM_ADMIN` |
| `POST /api/v1/roles/revoke-permission` | `RevokeRolePermissionRequest` | `Void` | `PLATFORM_ADMIN` |

---

## 4. Permission Management (`/api/v1/permissions`)

Managed by: [[PermissionController]] | Core Service: [[PermissionService]]

| Endpoint | Request Body | Response Payload | Security Authority |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/permissions/create` | `CreatePermissionRequest` | `PermissionResponse` | `PLATFORM_ADMIN` |
| `POST /api/v1/permissions/search` | `PermissionSearchRequest` | `PageDto<PermissionResponse>` | `PLATFORM_ADMIN` or `ROLE_READ` |
| `POST /api/v1/permissions/detail` | `PermissionDetailRequest` | `PermissionResponse` | `PLATFORM_ADMIN` or `ROLE_READ` |

---

## 5. Session Management (`/api/v1/sessions`)

Managed by: [[SessionController]] | Core Service: [[SessionService]]

| Endpoint | Request Body | Response Payload | Security Authority |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/sessions/search` | `SessionSearchRequest` | `PageDto<SessionResponse>` | `PLATFORM_ADMIN` or Self-User |
| `POST /api/v1/sessions/revoke` | `RevokeSessionRequest` | `Void` | `PLATFORM_ADMIN` or Self-User |

---

## 📬 Standard Response Envelope

All endpoints return:
```json
{
  "executionId": "b18bcf5c-15a0-4567-8901-234567890abc",
  "correlationId": "8f2a969e-561b-4889-b7b5-2faefae0245a",
  "success": true,
  "code": "SUCCESS",
  "message": "Operation completed successfully",
  "data": { ... },
  "timestamp": "2026-09-26T17:00:00Z"
}
```
See [[ApiResponse Envelope]] for error response structures and code matrix.
