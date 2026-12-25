---
title: RoleService
tags:
  - service
  - role-management
  - rbac
layer: business-logic
implements: com.ecommerce.platform.identity.service.RoleService
implementation: com.ecommerce.platform.identity.service.RoleServiceImpl
dependencies:
  - "[[RoleRepository]]"
  - "[[PermissionRepository]]"
  - "[[AuditService]]"
  - "[[ReferenceIdGenerator]]"
status: production-ready
---

# 🛡️ `RoleService`

Manages role definitions and role-to-permission mappings.

- **Interface**: `com.ecommerce.platform.identity.service.RoleService`
- **Implementation**: `com.ecommerce.platform.identity.service.RoleServiceImpl`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## ⚙️ Core Operations

1. **`createRole`**: Registers a unique role code (e.g. `PLATFORM_ADMIN`, `SUPPORT`, `STORE_MANAGER`).
2. **`searchRoles`**: Paginated role query with optional text matching and active filtering.
3. **`getRoleDetail`**: Fetches a role and includes its associated permission codes.
4. **`assignPermissionToRole`**: Maps a fine-grained permission to a role in `identity.iam_role_permission`.
5. **`revokePermissionFromRole`**: Removes a permission mapping from a role.
6. **`getRolesForUser`**: Queries roles directly linked to a user.

---

## 🔗 Related Components
- Controller: [[RoleController]]
- Domain Model: [[IamRole]]
- Repositories: [[RoleRepository]], [[PermissionRepository]]
