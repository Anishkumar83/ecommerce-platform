---
title: PermissionRepository
tags:
  - repository
  - permission
  - spring-jdbc
layer: persistence
implements: com.ecommerce.platform.identity.repository.PermissionRepository
implementation: com.ecommerce.platform.identity.repository.PermissionRepositoryImpl
dependencies:
  - "[[Data-Access Integration]]"
  - "[[IamPermission]]"
table: identity.iam_permission, identity.iam_role_permission
status: production-ready
---

# 🗄️ `PermissionRepository`

Spring JDBC repository managing `identity.iam_permission` and `identity.iam_role_permission`.

- **Interface**: `com.ecommerce.platform.identity.repository.PermissionRepository`
- **Implementation**: `com.ecommerce.platform.identity.repository.PermissionRepositoryImpl`

---

## 📌 Query Catalog

| Method | Target SQL Operation |
| :--- | :--- |
| `save(IamPermission)` | `INSERT INTO identity.iam_permission ...` |
| `findByCode(String)` | `SELECT ... WHERE UPPER(permission_code) = ?` |
| `findPermissionsByRoleId(Long)` | `SELECT p.* FROM identity.iam_permission p JOIN identity.iam_role_permission rp ON p.id = rp.permission_id WHERE rp.role_id = ?` |
| `findPermissionsByUserId(Long)` | `SELECT DISTINCT p.* FROM identity.iam_permission p JOIN identity.iam_role_permission rp ON p.id = rp.permission_id JOIN identity.iam_user_role ur ON rp.role_id = ur.role_id WHERE ur.user_id = ?` |
| `assignPermissionToRole(Long, Long)` | `INSERT INTO identity.iam_role_permission (role_id, permission_id) VALUES (?, ?)` |
| `revokePermissionFromRole(Long, Long)` | `DELETE FROM identity.iam_role_permission WHERE role_id = ? AND permission_id = ?` |

---

## 🔗 Related Components
- Model: [[IamPermission]]
- Services: [[PermissionService]], [[RoleService]], [[AuthenticationService]]
