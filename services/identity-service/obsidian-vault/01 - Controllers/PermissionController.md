---
title: PermissionController
tags:
  - controller
  - permission-management
  - security
layer: presentation
implements: none
dependencies:
  - "[[PermissionService]]"
status: production-ready
---

# 🔑 `PermissionController`

Manages fine-grained, granular authorization permissions defined by a resource and operation pair (`resource_code:operation_code`).

- **Source File**: `com.ecommerce.platform.identity.controller.PermissionController`
- **Base Route**: `/api/v1/permissions`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## 📌 Endpoints

### 1. `POST /api/v1/permissions/create`
- **Security**: `@PreAuthorize("hasRole('PLATFORM_ADMIN')")`
- **Request Body**: `CreatePermissionRequest` (`permissionCode`, `permissionName`, `resourceCode`, `operationCode`, `description`)
- **Response**: `ApiResponse<PermissionResponse>`
- **Delegates To**: `[[PermissionService]].createPermission(...)`

### 2. `POST /api/v1/permissions/search`
- **Security**: `@PreAuthorize("hasRole('PLATFORM_ADMIN') or hasAuthority('ROLE_READ')")`
- **Request Body**: `PermissionSearchRequest` (`page`, `size`, `searchText`, `statusCode`)
- **Response**: `ApiResponse<PageDto<PermissionResponse>>`
- **Delegates To**: `[[PermissionService]].searchPermissions(...)`

### 3. `POST /api/v1/permissions/detail`
- **Security**: `@PreAuthorize("hasRole('PLATFORM_ADMIN') or hasAuthority('ROLE_READ')")`
- **Request Body**: `PermissionDetailRequest` (`permissionCode`, `referenceId`)
- **Response**: `ApiResponse<PermissionResponse>`
- **Delegates To**: `[[PermissionService]].getPermissionDetail(...)`

---

## 🔗 Related Components
- Service: [[PermissionService]]
- Domain Model: [[IamPermission]]
- Repositories: [[PermissionRepository]], [[RoleRepository]]
- Postman Collection: [[API Endpoints Directory]]
