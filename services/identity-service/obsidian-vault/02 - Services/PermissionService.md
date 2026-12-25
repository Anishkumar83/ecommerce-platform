---
title: PermissionService
tags:
  - service
  - permission-management
  - security
layer: business-logic
implements: com.ecommerce.platform.identity.service.PermissionService
implementation: com.ecommerce.platform.identity.service.PermissionServiceImpl
dependencies:
  - "[[PermissionRepository]]"
  - "[[AuditService]]"
  - "[[ReferenceIdGenerator]]"
status: production-ready
---

# 🔑 `PermissionService`

Administers fine-grained system permissions defined by resource and action (`USER:READ`, `ROLE:ASSIGN`, `CATALOG:PUBLISH`).

- **Interface**: `com.ecommerce.platform.identity.service.PermissionService`
- **Implementation**: `com.ecommerce.platform.identity.service.PermissionServiceImpl`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## ⚙️ Core Operations

1. **`createPermission`**: Creates a permission record enforcing unique constraint on `permission_code`.
2. **`searchPermissions`**: Paginated query filtering by status and search keywords.
3. **`getPermissionDetail`**: Queries details by code or reference ID.
4. **`getPermissionsForRole`**: Resolves permissions mapped to a role.
5. **`getPermissionsForUser`**: Flattens and resolves all permissions granted to a user across all assigned roles.

---

## 🔗 Related Components
- Controller: [[PermissionController]]
- Domain Model: [[IamPermission]]
- Repositories: [[PermissionRepository]]
