---
title: RoleController
tags:
  - controller
  - role-management
  - rbac
layer: presentation
implements: none
dependencies:
  - "[[RoleService]]"
status: production-ready
---

# 🛡️ `RoleController`

Exposes RBAC (Role-Based Access Control) endpoints for creating authorization roles, searching roles, and binding permissions to roles.

- **Source File**: `com.ecommerce.platform.identity.controller.RoleController`
- **Base Route**: `/api/v1/roles`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## 📌 Endpoints

### 1. `POST /api/v1/roles/create`
- **Security**: `@PreAuthorize("hasRole('PLATFORM_ADMIN')")`
- **Request Body**: `CreateRoleRequest` (`roleCode`, `roleName`, `description`)
- **Response**: `ApiResponse<RoleResponse>`
- **Delegates To**: `[[RoleService]].createRole(...)`

### 2. `POST /api/v1/roles/search`
- **Security**: `@PreAuthorize("hasRole('PLATFORM_ADMIN') or hasAuthority('ROLE_READ')")`
- **Request Body**: `RoleSearchRequest` (`page`, `size`, `searchText`, `statusCode`)
- **Response**: `ApiResponse<PageDto<RoleResponse>>`
- **Delegates To**: `[[RoleService]].searchRoles(...)`

### 3. `POST /api/v1/roles/detail`
- **Security**: `@PreAuthorize("hasRole('PLATFORM_ADMIN') or hasAuthority('ROLE_READ')")`
- **Request Body**: `RoleDetailRequest` (`roleCode`, `referenceId`)
- **Response**: `ApiResponse<RoleResponse>`
- **Delegates To**: `[[RoleService]].getRoleDetail(...)`
- **Notes**: Includes all currently mapped permissions.

### 4. `POST /api/v1/roles/assign-permission`
- **Security**: `@PreAuthorize("hasRole('PLATFORM_ADMIN')")`
- **Request Body**: `AssignRolePermissionRequest` (`roleCode`, `permissionCode`)
- **Response**: `ApiResponse<Void>`
- **Delegates To**: `[[RoleService]].assignPermissionToRole(...)`

### 5. `POST /api/v1/roles/revoke-permission`
- **Security**: `@PreAuthorize("hasRole('PLATFORM_ADMIN')")`
- **Request Body**: `RevokeRolePermissionRequest` (`roleCode`, `permissionCode`)
- **Response**: `ApiResponse<Void>`
- **Delegates To**: `[[RoleService]].revokePermissionFromRole(...)`

---

## 🔗 Related Components
- Service: [[RoleService]]
- Domain Models: [[IamRole]], [[IamPermission]]
- Repositories: [[RoleRepository]], [[PermissionRepository]]
- Postman Collection: [[API Endpoints Directory]]
