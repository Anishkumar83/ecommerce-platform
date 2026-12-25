---
title: Security Architecture Map
tags:
  - security
  - cryptography
  - jwt
  - rbac
layer: security
status: production-ready
---

# 🛡️ Security Architecture & Defense-in-Depth

The `identity-service` employs multi-layered defense to protect credentials, sessions, and system boundaries.

```mermaid
graph TD
    Client["Client / Postman / Gateway"] -->|HTTP Request| Corr["[[CorrelationIdFilter]] (MDC & Tracing)"]
    Corr -->|Next Filter| SecFilter["[[JwtAuthenticationFilter]] (Extracts Bearer Token)"]
    SecFilter -->|Validates Token| Provider["[[JwtTokenProvider]] (HMAC-SHA256, Claims)"]
    Provider -->|Creates Principal| Context["SecurityContextHolder (UserPrincipal)"]
    Context -->|Method Security| Controller["REST Controllers (@PreAuthorize)"]
    Controller -->|Delegates| Service["Domain Services"]
    Service -->|Password Verify| BCrypt["BCryptPasswordEncoder (Cost Factor 12)"]
    Service -->|Token Storage| SHA256["[[TokenHashUtil]] (SHA-256)"]
    Service -->|Audit Events| Audit["[[AuditService]] (auth_audit, login_attempt)"]
```

---

## 🔒 Security Tenets

### 1. Password Storage: BCrypt (Cost Factor 12)
- Passwords are never stored in reversible format.
- Uses `BCryptPasswordEncoder(12)`. Each hash has a unique salt, making rainbow-table attacks useless.
- Matches against the last 5 historical hashes via [[PasswordHistoryRepository]] on change.

### 2. JWT Access Tokens
- **Algorithm**: HMAC-SHA256 (`Keys.hmacShaKeyFor`).
- **Validity**: 15 minutes (900 seconds).
- **Claims Carried**:
  - `sub`: username
  - `userReferenceId`: Public non-sequential reference ID (`USR...`)
  - `roles`: `List<String>` of role codes (prefixed with `ROLE_`)
  - `permissions`: `List<String>` of functional permission codes

### 3. Refresh Token Family Rotation (RTR)
- Refresh tokens are long-lived (7 days) but strictly single-use.
- Persisted exclusively as SHA-256 hashes.
- Detecting reuse of an already rotated token immediately triggers revocation of **all** refresh tokens and sessions for that user.

### 4. Brute-Force Lockout
- After 5 consecutive failed sign-in attempts within an active window, the account is locked for 15 minutes (`locked_until = NOW() + 900s`).
- Emits security audit record `ACCOUNT_LOCKED`.

---

## 🔗 Related Components
- [[JwtTokenProvider]]
- [[JwtAuthenticationFilter]]
- [[SecurityConfig]]
- [[CorrelationIdFilter]]
- [[TokenHashUtil]]
- [[ReferenceIdGenerator]]
