---
title: IamRole and IamPermission
tags:
  - domain
  - rbac
  - security
layer: domain
status: production-ready
---

# 🛡️ Domain Models: Roles & Permissions

Domain representations for RBAC authorization components.

---

## 1. `IamRole`
- **Class**: `com.ecommerce.platform.identity.domain.IamRole`
- **Table**: `identity.iam_role`
- **Fields**:
  - `id`: `Long` (internal DB primary key)
  - `referenceId`: `String` (`ROLE[yyyyMMddHHmmss][8-HEX]`)
  - `code`: `String` (unique role code, e.g. `PLATFORM_ADMIN`, `SUPPORT`)
  - `name`: `String` (human-readable title)
  - `description`: `String`
  - `activeCode`: `String` (`'Y'` / `'N'` or `'ACTV'` / `'INAC'`)
  - `version`: `Long` (`version_nbr` for OCC)
  - `createdAt`, `updatedAt`: `Instant`

---

## 2. `IamPermission`
- **Class**: `com.ecommerce.platform.identity.domain.IamPermission`
- **Table**: `identity.iam_permission`
- **Fields**:
  - `id`: `Long`
  - `referenceId`: `String` (`PERM[yyyyMMddHHmmss][8-HEX]`)
  - `code`: `String` (e.g. `USER_CREATE`, `USER_READ`, `ROLE_ASSIGN`)
  - `name`: `String`
  - `resource`: `String` (target aggregate, e.g. `USER`, `ROLE`, `ORDER`)
  - `action`: `String` (target operation, e.g. `CREATE`, `READ`, `UPDATE`)
  - `activeCode`: `String`
  - `version`: `Long`
  - `createdAt`, `updatedAt`: `Instant`

---

## 🔗 Related Components
- Repositories: [[RoleRepository]], [[PermissionRepository]]
- Services: [[RoleService]], [[PermissionService]]
- Controllers: [[RoleController]], [[PermissionController]]
