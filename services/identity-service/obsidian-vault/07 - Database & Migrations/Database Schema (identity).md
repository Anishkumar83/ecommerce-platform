---
title: Database Schema (identity)
tags:
  - database
  - postgresql
  - schema
layer: persistence
status: production-ready
---

# 🗄️ PostgreSQL Database Schema: `identity`

Database: `ecommerce` | Schema: `identity` | Port: `5432`

---

## 📊 Relational Entity-Relationship Diagram

```mermaid
erDiagram
    iam_user ||--o{ iam_user_role : "has"
    iam_role ||--o{ iam_user_role : "assigned_to"
    iam_role ||--o{ iam_role_permission : "contains"
    iam_permission ||--o{ iam_role_permission : "granted_to"
    iam_user ||--o{ iam_refresh_token : "owns"
    iam_user ||--o{ iam_user_session : "initiates"
    iam_user ||--o{ iam_password_history : "records"
    iam_user ||--o{ iam_password_reset : "requests"
    iam_user ||--o{ iam_auth_audit : "audited_by"

    iam_user {
        bigserial id PK
        varchar reference_id UK
        varchar username UK
        varchar email UK
        varchar password_hash
        varchar status_code
        varchar active_code
        boolean email_verified
        int failed_login_count
        timestamptz locked_until
        timestamptz last_login_at
        bigint version_nbr
        timestamptz created_at
        timestamptz updated_at
    }

    iam_role {
        bigserial id PK
        varchar reference_id UK
        varchar role_code UK
        varchar role_name
        text description
        varchar status_code
        varchar active_code
        bigint version_nbr
    }

    iam_permission {
        bigserial id PK
        varchar reference_id UK
        varchar permission_code UK
        varchar permission_name
        varchar resource_code
        varchar operation_code
    }

    iam_refresh_token {
        bigserial id PK
        varchar reference_id UK
        bigint user_id FK
        varchar token_hash UK
        varchar device_info
        inet ip_address
        timestamptz expires_at
        boolean is_revoked
        varchar replaced_by_token_hash
    }

    iam_user_session {
        bigserial id PK
        varchar reference_id UK
        bigint user_id FK
        varchar session_token_hash UK
        inet ip_address
        varchar user_agent
        boolean is_active
        timestamptz last_accessed_at
        timestamptz expires_at
    }

    iam_password_history {
        bigserial id PK
        bigint user_id FK
        varchar password_hash
        timestamptz created_at
    }

    iam_password_reset {
        bigserial id PK
        varchar reference_id UK
        bigint user_id FK
        varchar token_hash UK
        timestamptz expires_at
        boolean is_used
    }

    iam_login_attempt {
        bigserial id PK
        varchar reference_id UK
        varchar username
        varchar attempt_type
        varchar result_code
        varchar failure_reason_code
        inet ip_address
        varchar user_agent
        timestamptz attempted_at
    }

    iam_auth_audit {
        bigserial id PK
        varchar reference_id UK
        bigint user_id
        varchar user_reference_id
        varchar event_type
        varchar event_status
        inet ip_address
        varchar correlation_id
        timestamptz created_at
    }
```

---

## ⚡ Performance Indexes (`V7__create_identity_indexes.sql`)

- `idx_iam_user_ref_id` ON `iam_user(reference_id)`
- `idx_iam_user_username_lower` ON `iam_user(LOWER(username))`
- `idx_iam_user_email_lower` ON `iam_user(LOWER(email))`
- `idx_iam_refresh_token_hash` ON `iam_refresh_token(token_hash)`
- `idx_iam_refresh_token_user_id` ON `iam_refresh_token(user_id)`
- `idx_iam_user_session_token` ON `iam_user_session(session_token_hash)`
- `idx_iam_user_session_user_id` ON `iam_user_session(user_id)`
- `idx_iam_pwd_history_user_created` ON `iam_password_history(user_id, created_at DESC)`
- `idx_iam_auth_audit_corr_id` ON `iam_auth_audit(correlation_id)`
- `idx_iam_login_attempt_user_at` ON `iam_login_attempt(username, attempted_at DESC)`
