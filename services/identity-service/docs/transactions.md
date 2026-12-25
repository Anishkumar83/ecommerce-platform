# Identity Service - Transaction Management & Concurrency Guide

## Overview

Transaction ownership is a core architectural boundary: **the service owns the transaction boundary, while `common:data-access` participates as an execution engine**.

The `identity-service` utilizes Spring's declarative transaction management (`@Transactional`) backed by `DataSourceTransactionManager`, guaranteeing ACID semantics across multi-table operations.

---

## 1. Transaction Boundaries & Propagation Architecture

```
Client POST Request
       |
       v
REST Controller (No Transaction)
       |
       v
+-------------------------------------------------------------------------------+
| Domain Service Layer: Transaction Boundary @Transactional(rollbackFor = Ex)   |
|                                                                               |
|  Step 1: Save User Invariant           --> INSERT into identity.iam_user      |
|  Step 2: Record Password History       --> INSERT into iam_password_history   |
|  Step 3: Call AuditService.logAuthEvent()                                     |
|              |                                                                |
|              +--> [PROPAGATION: REQUIRES_NEW]                                 |
|                   Independent Transaction commits security audit log even if  |
|                   the outer transaction later aborts!                         |
+-------------------------------------------------------------------------------+
       |
       v COMMIT or ROLLBACK
PostgreSQL 17 Database
```

---

## 2. Propagation Strategies

### 2.1 `Propagation.REQUIRED` (Default)
Used for all core business methods in `UserService`, `RoleService`, `PermissionService`, `AuthenticationService`:
```java
@Transactional(rollbackFor = Exception.class)
public UserResponse createUser(CreateUserRequest request) { ... }
```
- Joins an existing transaction if present, or starts a new one.
- Any unchecked exception (`RuntimeException`) or checked exception triggers an automatic full rollback of all participating database statements.

### 2.2 `Propagation.REQUIRES_NEW` (Audit & Failure Resilience)
Used in `AuditServiceImpl` for recording login attempts and critical audit trails:
```java
@Override
@Transactional(propagation = Propagation.REQUIRES_NEW)
public void logLoginAttempt(String username, String ipAddress, String userAgent,
                            boolean success, String failureReason) { ... }
```
- Suspends any outer transaction and opens a dedicated, isolated database transaction.
- **Why this is critical for IAM security**: When a user attempts to log in with an invalid password, the business operation throws `AuthenticationFailedException`, causing the outer operation to fail. By running in `REQUIRES_NEW`, the failed attempt counter and audit log are guaranteed to be committed to PostgreSQL, preventing attackers from evading brute-force detection through rollback!

---

## 3. Optimistic Concurrency Control (OCC)

To prevent lost updates under high concurrency without using pessimistic database locks (`SELECT FOR UPDATE`), the service implements optimistic concurrency control via a `version` column.

### OCC Protocol:
1. `iam_user`, `iam_role`, and `iam_permission` define `version BIGINT NOT NULL DEFAULT 0`.
2. When performing an update, the SQL query explicitly verifies the expected version:
   ```sql
   UPDATE identity.iam_user
   SET username = ?, email = ?, status_code = ?, active_code = ?,
       email_verified = ?, version = version + 1, updated_at = ?
   WHERE id = ? AND version = ?
   ```
3. If another concurrent request modified the row first, the version has already changed, and PostgreSQL updates `0` rows.
4. The repository detects `affectedRows == 0` and immediately throws `OptimisticLockException`:
   ```java
   if (updated == 0) {
       throw new OptimisticLockException("Concurrent modification detected for user ID: " + user.getId());
   }
   ```
5. `GlobalExceptionHandler` intercepts this and translates it to HTTP `409 Conflict` with code `CONCURRENT_MODIFICATION`.
