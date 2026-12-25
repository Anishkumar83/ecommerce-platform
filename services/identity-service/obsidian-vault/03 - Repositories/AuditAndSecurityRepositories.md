---
title: Audit and Security Repositories
tags:
  - repository
  - audit
  - security
  - spring-jdbc
layer: persistence
status: production-ready
---

# 🛡️ Audit & Security Repositories

Direct Spring JDBC repositories supporting authentication auditing, security event logging, password history constraints, and password reset tokens.

---

## 1. `LoginAttemptRepository`
- **Interface**: `com.ecommerce.platform.identity.repository.LoginAttemptRepository`
- **Target Table**: `identity.iam_login_attempt`
- **Purpose**: Immutable logging of every login attempt (successful or rejected).
- **Key Method**: `save(IamLoginAttempt)`
- **SQL Details**: Parameterized `INSERT` casting IP with `NULLIF(?, '')::inet`.

---

## 2. `AuthAuditRepository`
- **Interface**: `com.ecommerce.platform.identity.repository.AuthAuditRepository`
- **Target Table**: `identity.iam_auth_audit`
- **Purpose**: Forensic audit trail for critical authentication lifecycle events (`ACCOUNT_LOCKED`, `TOKEN_REUSE_DETECTED`, `CREATE_USER`, `PASSWORD_RESET_COMPLETED`).
- **Key Method**: `save(IamAuthAudit)`
- **SQL Details**: Stores `correlation_id` directly tying database audit rows to application server log entries!

---

## 3. `PasswordHistoryRepository`
- **Interface**: `com.ecommerce.platform.identity.repository.PasswordHistoryRepository`
- **Target Table**: `identity.iam_password_history`
- **Purpose**: Prevents reuse of recent passwords.
- **Key Method**: `findRecentByUserId(Long userId, int limit)`
- **SQL Details**: `SELECT ... WHERE user_id = ? ORDER BY created_at DESC LIMIT ?` (default limit: 5).

---

## 4. `PasswordResetRepository`
- **Interface**: `com.ecommerce.platform.identity.repository.PasswordResetRepository`
- **Target Table**: `identity.iam_password_reset`
- **Purpose**: Manages single-use 15-minute password reset tokens.
- **Key Methods**:
  - `save(IamPasswordReset)`
  - `findByTokenHash(String tokenHash)`
  - `markAsUsed(String tokenHash)`
  - `invalidateUserTokens(Long userId)`

---

## 🔗 Related Components
- Services: [[AuditService]], [[PasswordService]]
- Models: [[IamLoginAttempt]], [[IamAuthAudit]], [[IamPasswordHistory]], [[IamPasswordReset]]
