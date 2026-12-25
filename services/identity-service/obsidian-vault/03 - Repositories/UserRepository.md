---
title: UserRepository
tags:
  - repository
  - persistence
  - spring-jdbc
layer: persistence
implements: com.ecommerce.platform.identity.repository.UserRepository
implementation: com.ecommerce.platform.identity.repository.UserRepositoryImpl
dependencies:
  - "[[Data-Access Integration]]"
  - "[[IamUser]]"
table: identity.iam_user
status: production-ready
---

# 🗄️ `UserRepository`

Direct Spring JDBC repository for `identity.iam_user` entity persistence.

- **Interface**: `com.ecommerce.platform.identity.repository.UserRepository`
- **Implementation**: `com.ecommerce.platform.identity.repository.UserRepositoryImpl`
- **Target Table**: `identity.iam_user`

---

## 📌 Query Catalog

| Method | Target SQL Operation | Notes |
| :--- | :--- | :--- |
| `save(IamUser)` | `INSERT INTO identity.iam_user ...` | Uses `KeyHolder` to retrieve generated `BIGSERIAL` id. |
| `update(IamUser)` | `UPDATE identity.iam_user ... WHERE id = ? AND version_nbr = ?` | Enforces optimistic lock; increments `version_nbr`. |
| `findById(Long)` | `SELECT ... WHERE id = ?` | Maps row to `IamUser`. |
| `findByReferenceId(String)` | `SELECT ... WHERE reference_id = ?` | Standard external lookup. |
| `findByUsernameOrEmail(String)`| `SELECT ... WHERE LOWER(username) = ? OR LOWER(email) = ?` | Case-insensitive lookup for login. |
| `existsByUsername(String)` | `SELECT COUNT(1) ... WHERE LOWER(username) = ?` | Uniqueness validation. |
| `existsByEmail(String)` | `SELECT COUNT(1) ... WHERE LOWER(email) = ?` | Uniqueness validation. |
| `incrementFailedLogin(Long, Instant)` | `UPDATE ... SET failed_login_count = failed_login_count + 1, locked_until = ?` | Atomic failure increment. |
| `updateLastLogin(Long, Instant)` | `UPDATE ... SET last_login_at = ?, failed_login_count = 0, locked_until = NULL` | Resets lockout counter. |
| `findAll(PageRequest, ...)` | Dynamic SQL with `LIMIT ? OFFSET ?` | Uses `common:data-access` pagination. |

---

## 🔗 Related Components
- Model: [[IamUser]]
- Service: [[UserService]], [[AuthenticationService]]
- Flyway: [[Flyway Migrations Overview]] (`V2__create_iam_user_and_role_tables.sql`)
