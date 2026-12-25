---
title: UserService
tags:
  - service
  - user-management
layer: business-logic
implements: com.ecommerce.platform.identity.service.UserService
implementation: com.ecommerce.platform.identity.service.UserServiceImpl
dependencies:
  - "[[UserRepository]]"
  - "[[RoleRepository]]"
  - "[[RoleService]]"
  - "[[PasswordService]]"
  - "[[AuditService]]"
  - "[[ReferenceIdGenerator]]"
status: production-ready
---

# 👤 `UserService`

Handles core user account CRUD, uniqueness constraints, optimistic locking, and role assignments.

- **Interface**: `com.ecommerce.platform.identity.service.UserService`
- **Implementation**: `com.ecommerce.platform.identity.service.UserServiceImpl`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## ⚙️ Core Operations

### 1. Account Creation (`createUser`)
- Checks case-insensitive uniqueness on `username` and `email`.
- Validates password against [[PasswordService]] policy.
- Hashes password using BCrypt (cost factor 12).
- Generates public identifier via `ReferenceIdGenerator.generate(ReferenceIdPrefix.USER)`.
- Persists initial password into [[PasswordHistoryRepository]].
- Records audit event `CREATE_USER` via [[AuditService]].

### 2. Optimistic Concurrency Control (`updateUserStatus`)
- Enforces version check:
  ```java
  if (request.getExpectedVersion() != null && !request.getExpectedVersion().equals(user.getVersion())) {
      throw new OptimisticLockException("Concurrent modification detected...");
  }
  ```
- Executes parameterized `UPDATE ... WHERE id = ? AND version_nbr = ?`.
- Throws `OptimisticLockException` (translated to HTTP 409 Conflict) upon concurrent conflicts.

### 3. Role Binding (`assignRoleToUser` / `revokeRoleFromUser`)
- Inserts or removes rows in PostgreSQL `identity.iam_user_role`.
- Records audit action `ASSIGN_USER_ROLE` or `REVOKE_USER_ROLE`.

---

## 🔗 Related Components
- Controller: [[UserController]]
- Domain Model: [[IamUser]]
- Repositories: [[UserRepository]], [[RoleRepository]]
