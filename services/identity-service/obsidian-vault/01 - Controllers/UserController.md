---
title: UserController
tags:
  - controller
  - user-management
  - rest-api
layer: presentation
implements: none
dependencies:
  - "[[UserService]]"
  - "[[GlobalExceptionHandler]]"
status: production-ready
---

# 👤 `UserController`

Manages user account lifecycle, queries, status updates, and role assignments.

- **Source File**: `com.ecommerce.platform.identity.controller.UserController`
- **Base Route**: `/api/v1/users`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## 📌 Endpoints

### 1. `POST /api/v1/users/create`
- **Security**: `@PreAuthorize("hasAuthority('USER_CREATE') or hasRole('PLATFORM_ADMIN')")`
- **Request Body**: `CreateUserRequest` (`username`, `email`, `password`, `emailVerified`)
- **Response**: `ApiResponse<UserResponse>`
- **Delegates To**: `[[UserService]].createUser(...)`

### 2. `POST /api/v1/users/search`
- **Security**: `@PreAuthorize("hasAuthority('USER_READ') or hasRole('PLATFORM_ADMIN')")`
- **Request Body**: `UserSearchRequest` (`page`, `size`, `searchText`, `statusCode`, `activeCode`)
- **Response**: `ApiResponse<PageDto<UserResponse>>`
- **Delegates To**: `[[UserService]].searchUsers(...)`

### 3. `POST /api/v1/users/detail`
- **Security**: `@PreAuthorize("hasAuthority('USER_READ') or hasRole('PLATFORM_ADMIN')")`
- **Request Body**: `UserDetailRequest` (`referenceId`, `username`, `email`)
- **Response**: `ApiResponse<UserResponse>`
- **Delegates To**: `[[UserService]].getUserDetail(...)`

### 4. `POST /api/v1/users/update-status`
- **Security**: `@PreAuthorize("hasAuthority('USER_UPDATE') or hasRole('PLATFORM_ADMIN')")`
- **Request Body**: `UpdateUserStatusRequest` (`referenceId`, `statusCode`, `activeCode`, `expectedVersion`)
- **Response**: `ApiResponse<UserResponse>`
- **Delegates To**: `[[UserService]].updateUserStatus(...)`
- **Notes**: Supports Optimistic Concurrency Control (OCC) via `expectedVersion`. Throws `OptimisticLockException` (HTTP 409) if version does not match.

### 5. `POST /api/v1/users/roles`
- **Security**: `@PreAuthorize("hasAuthority('ROLE_READ') or hasRole('PLATFORM_ADMIN')")`
- **Request Body**: `GetUserRolesRequest` (`userReferenceId`)
- **Response**: `ApiResponse<List<RoleResponse>>`
- **Delegates To**: `[[UserService]].getUserRoles(...)`

### 6. `POST /api/v1/users/assign-role`
- **Security**: `@PreAuthorize("hasAuthority('ROLE_ASSIGN') or hasRole('PLATFORM_ADMIN')")`
- **Request Body**: `AssignUserRoleRequest` (`userReferenceId`, `roleCode`)
- **Response**: `ApiResponse<Void>`
- **Delegates To**: `[[UserService]].assignRoleToUser(...)`

### 7. `POST /api/v1/users/revoke-role`
- **Security**: `@PreAuthorize("hasAuthority('ROLE_REVOKE') or hasRole('PLATFORM_ADMIN')")`
- **Request Body**: `RevokeUserRoleRequest` (`userReferenceId`, `roleCode`)
- **Response**: `ApiResponse<Void>`
- **Delegates To**: `[[UserService]].revokeRoleFromUser(...)`

---

## 🔗 Related Components
- Service: [[UserService]]
- Domain Model: [[IamUser]]
- Repositories: [[UserRepository]], [[RoleRepository]]
- Postman Collection: [[API Endpoints Directory]]
