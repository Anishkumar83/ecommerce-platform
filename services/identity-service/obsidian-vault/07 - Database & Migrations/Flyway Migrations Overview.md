---
title: Flyway Migrations Overview
tags:
  - database
  - flyway
  - migrations
layer: persistence
status: production-ready
---

# 🚀 Flyway Migrations Catalog (V1 to V11)

All DDL and baseline seeds are versioned under `src/main/resources/db/migration`:

| Version | Migration Script | Description |
| :--- | :--- | :--- |
| **V1** | `V1__create_identity_schema.sql` | Creates dedicated `identity` PostgreSQL schema. |
| **V2** | `V2__create_iam_user_and_role_tables.sql` | Creates `iam_user`, `iam_role`, and junction `iam_user_role`. |
| **V3** | `V3__create_iam_permission_tables.sql` | Creates `iam_permission` and junction `iam_role_permission`. |
| **V4** | `V4__create_iam_authentication_security_tables.sql` | Creates `iam_refresh_token`, `iam_login_attempt`, and `iam_auth_audit`. |
| **V5** | `V5__create_iam_password_tables.sql` | Creates `iam_password_history` and `iam_password_reset`. |
| **V6** | `V6__create_iam_session_table.sql` | Creates `iam_user_session` active session tracking table. |
| **V7** | `V7__create_identity_indexes.sql` | Creates 14 high-cardinality performance indexes for FKs, hashes, and lowercased handles. |
| **V8** | `V8__add_identity_comments.sql` | Adds comprehensive database comments on all tables and columns. |
| **V9** | `V9__seed_identity_roles.sql` | Seeds initial roles: `PLATFORM_ADMIN`, `PLATFORM_OPERATOR`, `SUPPORT`. |
| **V10**| `V10__seed_identity_permissions.sql`| Seeds core permissions: `USER_READ`, `USER_CREATE`, `USER_UPDATE`, `ROLE_READ`, `ROLE_ASSIGN`, `ROLE_REVOKE`. |
| **V11**| `V11__seed_role_permissions.sql` | Maps all baseline permissions to `PLATFORM_ADMIN`. |
