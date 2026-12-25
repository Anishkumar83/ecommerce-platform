---
title: UserSessionRepository
tags:
  - repository
  - sessions
  - spring-jdbc
layer: persistence
implements: com.ecommerce.platform.identity.repository.UserSessionRepository
implementation: com.ecommerce.platform.identity.repository.UserSessionRepositoryImpl
dependencies:
  - "[[Data-Access Integration]]"
  - "[[IamUserSession]]"
table: identity.iam_user_session
status: production-ready
---

# 🗄️ `UserSessionRepository`

Spring JDBC repository managing active client sessions, heartbeat access updates, and session revocations.

- **Interface**: `com.ecommerce.platform.identity.repository.UserSessionRepository`
- **Implementation**: `com.ecommerce.platform.identity.repository.UserSessionRepositoryImpl`

---

## 📌 Query Catalog

| Method | Target SQL Operation | Notes |
| :--- | :--- | :--- |
| `save(IamUserSession)` | `INSERT INTO identity.iam_user_session ...` | Uses `NULLIF(?, '')::inet` for PostgreSQL IP casting. |
| `touchSession(String, Instant)` | `UPDATE ... SET last_accessed_at = ? WHERE session_token_hash = ?` | Session activity heartbeat. |
| `revokeSession(String)` | `UPDATE ... SET is_active = false WHERE reference_id = ?` | Targeted session termination. |
| `revokeAllUserSessions(Long)` | `UPDATE ... SET is_active = false WHERE user_id = ? AND is_active = true` | Mass user session termination. |
| `findByUserReferenceId(...)` | `SELECT s.* FROM identity.iam_user_session s JOIN identity.iam_user u ON s.user_id = u.id ...` | Session search with pagination. |

---

## 🔗 Related Components
- Model: [[IamUserSession]]
- Service: [[SessionService]]
