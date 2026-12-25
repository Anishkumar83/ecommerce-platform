---
title: AuthenticationService
tags:
  - service
  - authentication
  - security
layer: business-logic
implements: com.ecommerce.platform.identity.service.AuthenticationService
implementation: com.ecommerce.platform.identity.service.AuthenticationServiceImpl
dependencies:
  - "[[UserRepository]]"
  - "[[RoleRepository]]"
  - "[[PermissionRepository]]"
  - "[[RefreshTokenRepository]]"
  - "[[TokenService]]"
  - "[[PasswordService]]"
  - "[[SessionService]]"
  - "[[AuditService]]"
  - "[[JwtTokenProvider]]"
status: production-ready
---

# 🔐 `AuthenticationService`

Orchestrates all user sign-in verification, account lockout policies, refresh token rotation, session recording, and password resets.

- **Interface**: `com.ecommerce.platform.identity.service.AuthenticationService`
- **Implementation**: `com.ecommerce.platform.identity.service.AuthenticationServiceImpl`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## ⚙️ Business Rules & Algorithms

### 1. Brute-Force Lockout Defense
- Consecutive failed login attempts are tracked per user account.
- **Threshold**: 5 consecutive failures (`MAX_FAILED_ATTEMPTS = 5`).
- **Penalty**: `locked_until` set to `CURRENT_TIMESTAMP + 15 minutes` (900 seconds).
- While locked, all login requests are immediately rejected with `AccountLockedException` (HTTP 423 Locked).
- Upon successful login, `failed_login_count` resets to `0` and `last_login_at` is updated.

```mermaid
flowchart TD
    Start["User Login Request"] --> FindUser{"User Found in DB?"}
    FindUser -- No --> AuditFail["Log Audit: User Not Found"] --> Throw401["Throw AuthenticationFailedException (401)"]
    FindUser -- Yes --> CheckLock{"Account Locked Until > NOW()?"}
    CheckLock -- Yes --> Throw423["Throw AccountLockedException (423)"]
    CheckLock -- No --> CheckActive{"Status == ACTIVE & Active == Y?"}
    CheckActive -- No --> ThrowInactive["Throw AuthenticationFailedException (401)"]
    CheckActive -- Yes --> VerifyPwd{"BCrypt Password Matches?"}
    VerifyPwd -- No --> IncFail["failedLoginCount++"]
    IncFail --> CheckMax{"failedLoginCount >= 5?"}
    CheckMax -- Yes --> LockAccount["lockedUntil = NOW() + 15min<br/>Emit ACCOUNT_LOCKED audit event"] --> Throw423
    CheckMax -- No --> UpdateFail["Increment DB failure count"] --> Throw401
    VerifyPwd -- Yes --> Success["Reset failedLoginCount = 0<br/>Issue JWT & Refresh Token<br/>Create Session<br/>Emit LOGIN_SUCCESS audit event"]
```

### 2. Refresh Token Rotation (RTR) & Breach Defense
- Refresh tokens are single-use.
- When `POST /api/v1/auth/refresh-token` is received:
  1. Hash incoming token via [[TokenHashUtil]].
  2. If token is marked `revoked = true`:
     - **BREACH DETECTED**: A stolen refresh token has been replayed!
     - Immediately invoke `[[TokenService]].revokeAllUserTokens(userId)`.
     - Log high-priority security alert.
     - Reject with `InvalidTokenException` (HTTP 401).
  3. If token is valid and unrevoked:
     - Mark current token as `revoked = true`.
     - Insert newly rotated token.
     - Issue fresh JWT access token.

---

## 🔗 Related Components
- Controller: [[AuthController]]
- Supporting Services: [[PasswordService]], [[TokenService]], [[SessionService]], [[AuditService]]
- Repositories: [[UserRepository]], [[RefreshTokenRepository]], [[RoleRepository]], [[PermissionRepository]]
