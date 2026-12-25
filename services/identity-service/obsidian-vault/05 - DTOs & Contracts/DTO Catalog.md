---
title: DTO Catalog
tags:
  - dto
  - api-contracts
layer: presentation
status: production-ready
---

# 📋 DTO Catalog

All 23 request and response Data Transfer Objects (DTOs) organized by feature area.

---

## 1. Authentication DTOs (`com.ecommerce.platform.identity.dto.request` / `dto.response`)

| DTO Name | Type | Key Fields | Used By |
| :--- | :--- | :--- | :--- |
| `LoginRequest` | Request | `username`, `password`, `deviceId` | `POST /api/v1/auth/login` |
| `RefreshTokenRequest` | Request | `refreshToken`, `deviceId` | `POST /api/v1/auth/refresh-token` |
| `ValidateTokenRequest` | Request | `token` | `POST /api/v1/auth/validate-token` |
| `LogoutRequest` | Request | `refreshToken`, `allSessions` | `POST /api/v1/auth/logout` |
| `ForgotPasswordRequest`| Request | `usernameOrEmail` | `POST /api/v1/auth/forgot-password` |
| `ResetPasswordRequest` | Request | `resetToken`, `newPassword` | `POST /api/v1/auth/reset-password` |
| `LoginResponse` | Response | `accessToken`, `refreshToken`, `tokenType`, `expiresIn`, `user` | [[AuthController]] |
| `TokenValidationResponse` | Response | `valid`, `username`, `userReferenceId`, `roles`, `permissions`, `expiresAt` | [[AuthController]] |

---

## 2. User DTOs

| DTO Name | Type | Key Fields | Used By |
| :--- | :--- | :--- | :--- |
| `CreateUserRequest` | Request | `username`, `email`, `password`, `emailVerified` | `POST /api/v1/users/create` |
| `UserSearchRequest` | Request | `page`, `size`, `searchText`, `statusCode`, `activeCode` | `POST /api/v1/users/search` |
| `UserDetailRequest` | Request | `referenceId`, `username`, `email` | `POST /api/v1/users/detail` |
| `UpdateUserStatusRequest`| Request| `referenceId`, `statusCode`, `activeCode`, `expectedVersion` | `POST /api/v1/users/update-status` |
| `GetUserRolesRequest` | Request | `userReferenceId` | `POST /api/v1/users/roles` |
| `AssignUserRoleRequest` | Request | `userReferenceId`, `roleCode` | `POST /api/v1/users/assign-role` |
| `RevokeUserRoleRequest` | Request | `userReferenceId`, `roleCode` | `POST /api/v1/users/revoke-role` |
| `UserResponse` | Response | `referenceId`, `username`, `email`, `statusCode`, `roles`, `createdAt` | [[UserController]] |

---

## 3. Role & Permission DTOs

| DTO Name | Type | Key Fields | Used By |
| :--- | :--- | :--- | :--- |
| `CreateRoleRequest` | Request | `roleCode`, `roleName`, `description` | `POST /api/v1/roles/create` |
| `RoleSearchRequest` | Request | `page`, `size`, `searchText`, `statusCode` | `POST /api/v1/roles/search` |
| `RoleDetailRequest` | Request | `roleCode`, `referenceId` | `POST /api/v1/roles/detail` |
| `AssignRolePermissionRequest` | Request | `roleCode`, `permissionCode` | `POST /api/v1/roles/assign-permission` |
| `RevokeRolePermissionRequest` | Request | `roleCode`, `permissionCode` | `POST /api/v1/roles/revoke-permission` |
| `CreatePermissionRequest` | Request | `permissionCode`, `permissionName`, `resourceCode`, `operationCode` | `POST /api/v1/permissions/create` |
| `PermissionSearchRequest` | Request | `page`, `size`, `searchText`, `statusCode` | `POST /api/v1/permissions/search` |
| `PermissionDetailRequest` | Request | `permissionCode`, `referenceId` | `POST /api/v1/permissions/detail` |
| `RoleResponse` | Response | `referenceId`, `roleCode`, `roleName`, `permissions`, `createdAt` | [[RoleController]] |
| `PermissionResponse` | Response | `referenceId`, `permissionCode`, `resourceCode`, `operationCode` | [[PermissionController]] |

---

## 4. Session DTOs

| DTO Name | Type | Key Fields | Used By |
| :--- | :--- | :--- | :--- |
| `SessionSearchRequest` | Request | `userReferenceId`, `page`, `size`, `statusCode` | `POST /api/v1/sessions/search` |
| `RevokeSessionRequest` | Request | `sessionReferenceId`, `userReferenceId` | `POST /api/v1/sessions/revoke` |
| `SessionResponse` | Response | `sessionReferenceId`, `userReferenceId`, `ipAddress`, `userAgent`, `expiresAt`, `active` | [[SessionController]] |
| `PageDto<T>` | Response | `items`, `page`, `size`, `totalElements`, `totalPages`, `hasPrevious`, `hasNext` | Paginated Endpoints |
