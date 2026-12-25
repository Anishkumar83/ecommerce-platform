---
title: IamUser
tags:
  - domain
  - user
  - entity
layer: domain
table: identity.iam_user
status: production-ready
---

# 👤 Domain Model: `IamUser`

Core user identity representation. Typed POJO without JPA annotations.

- **Class**: `com.ecommerce.platform.identity.domain.IamUser`
- **Table**: `identity.iam_user`

---

## 📋 Field Definitions

| Field Name | Type | DB Column | Constraints & Purpose |
| :--- | :--- | :--- | :--- |
| `id` | `Long` | `id` | `BIGSERIAL` primary key. Internal only; NEVER exposed in APIs. |
| `referenceId` | `String` | `reference_id` | Public reference ID `USR[yyyyMMddHHmmss][8-HEX]`. Unique. |
| `username` | `String` | `username` | Unique, case-insensitive sign-in handle. |
| `email` | `String` | `email` | Unique, case-insensitive verified contact address. |
| `passwordHash` | `String` | `password_hash` | BCrypt hash with cost factor 12. |
| `statusCode` | `String` | `status_code` | e.g. `ACTIVE`, `SUSPENDED`, `LOCKED`. |
| `activeCode` | `String` | `active_code` | `'Y'` / `'N'` or `'ACTV'` / `'INAC'`. |
| `emailVerified`| `boolean`| `email_verified` | Verification status flag. |
| `failedLoginCount`| `int` | `failed_login_count`| Consecutive failed login tracker (resets on success). |
| `lockedUntil` | `Instant` | `locked_until` | Lockout expiration timestamp (set after 5 failed logins). |
| `lastLoginAt` | `Instant` | `last_login_at` | Timestamp of most recent successful login. |
| `version` | `Long` | `version_nbr` | Optimistic concurrency control version number. |
| `createdAt` | `Instant` | `created_at` | Record creation timestamp. |
| `updatedAt` | `Instant` | `updated_at` | Record last modification timestamp. |

---

## 🔗 Related Components
- Repository: [[UserRepository]]
- Services: [[UserService]], [[AuthenticationService]]
- Flyway Migration: [[Flyway Migrations Overview]] (`V2__create_iam_user_and_role_tables.sql`)
