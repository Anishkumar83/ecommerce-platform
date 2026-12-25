---
title: Tokens, Sessions, and Security Audit Domain Models
tags:
  - domain
  - tokens
  - sessions
  - audit
layer: domain
status: production-ready
---

# 🎟️ Token, Session & Audit Domain Models

---

## 1. `IamRefreshToken`
- **Class**: `com.ecommerce.platform.identity.domain.IamRefreshToken`
- **Table**: `identity.iam_refresh_token`
- **Fields**:
  - `id`: `Long` (internal PK)
  - `referenceId`: `String` (`RTK[yyyyMMddHHmmss][8-HEX]`)
  - `userId`: `Long` (FK to `iam_user`)
  - `tokenHash`: `String` (SHA-256 hash of the issued token)
  - `deviceInfo`: `String`
  - `ipAddress`: `String` (stored as PostgreSQL `INET`)
  - `expiresAt`: `Instant` (7 days)
  - `revoked`: `boolean`
  - `replacedByTokenHash`: `String` (audit pointer to newly rotated token)
  - `createdAt`: `Instant`

---

## 2. `IamUserSession`
- **Class**: `com.ecommerce.platform.identity.domain.IamUserSession`
- **Table**: `identity.iam_user_session`
- **Fields**:
  - `id`: `Long`
  - `referenceId`: `String` (`SES[yyyyMMddHHmmss][8-HEX]`)
  - `userId`: `Long`
  - `sessionTokenHash`: `String`
  - `ipAddress`: `String`
  - `userAgent`: `String`
  - `active`: `boolean`
  - `lastAccessedAt`: `Instant`
  - `expiresAt`: `Instant`
  - `createdAt`: `Instant`

---

## 3. `IamLoginAttempt` & `IamAuthAudit`
- **`IamLoginAttempt`**: Captures `username`, `attempt_type`, `result_code` (`SUCCESS`/`FAILURE`), `failure_reason_code`, `ip_address`, `user_agent`, `attempted_at`.
- **`IamAuthAudit`**: Forensic security log tracking `user_id`, `user_reference_id`, `event_type` (`LOGIN_SUCCESS`, `CREATE_USER`, `ACCOUNT_LOCKED`, `TOKEN_REUSE_DETECTED`), `event_status`, and `correlation_id`.

---

## 4. `IamPasswordHistory` & `IamPasswordReset`
- **`IamPasswordHistory`**: Stores historical BCrypt hashes per `user_id` to enforce the 5-password history policy.
- **`IamPasswordReset`**: Stores 15-minute reset token SHA-256 hashes, `used` flag, and expiry timestamp.
