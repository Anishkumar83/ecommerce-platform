---
title: RoleRepository
tags:
  - repository
  - rbac
  - spring-jdbc
layer: persistence
implements: com.ecommerce.platform.identity.repository.RoleRepository
implementation: com.ecommerce.platform.identity.repository.RoleRepositoryImpl
dependencies:
  - "[[Data-Access Integration]]"
  - "[[IamRole]]"
table: identity.iam_role, identity.iam_user_role
status: production-ready
---

# 🗄️ `RoleRepository`

Spring JDBC repository managing `identity.iam_role` and `identity.iam_user_role` mapping.

- **Interface**: `com.ecommerce.platform.identity.repository.RoleRepository`
- **Implementation**: `com.ecommerce.platform.identity.repository.RoleRepositoryImpl`

---

## 📌 Query Catalog

| Method | Target SQL Operation |
| :--- | :--- |
| `save(IamRole)` | `INSERT INTO identity.iam_role ...` |
| `findByCode(String)` | `SELECT ... WHERE UPPER(role_code) = ?` |
| `findByReferenceId(String)` | `SELECT ... WHERE reference_id = ?` |
| `findRolesByUserId(Long)` | `SELECT r.* FROM identity.iam_role r JOIN identity.iam_user_role ur ON r.id = ur.role_id WHERE ur.user_id = ?` |
| `assignRoleToUser(Long, Long, String)`| `INSERT INTO identity.iam_user_role (user_id, role_id, assigned_by) VALUES (?, ?, ?)` |
| `revokeRoleFromUser(Long, Long)` | `DELETE FROM identity.iam_user_role WHERE user_id = ? AND role_id = ?` |

---

## 🔗 Related Components
- Model: [[IamRole]]
- Services: [[RoleService]], [[UserService]]
