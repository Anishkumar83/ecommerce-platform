# Identity Service - Security & IAM Hardening Guide

## Overview

The `identity-service` enforces a zero-trust, defense-in-depth security model designed to protect platform users, platform administrators, and service credentials against automated attacks, token theft, credential stuffing, and unauthorized privilege escalation.

---

## 1. Security Architecture Summary

```
+───────────────────────────────────────────────────────────────────────────────+
|                         DEFENSE-IN-DEPTH SECURITY LAYERS                      |
+───────────────────────────────────────────────────────────────────────────────+
| 1. Transport Security       | HTTPS, TLS 1.3, POST-Only (No URL credentials)  |
| 2. Perimeter Tracing        | CorrelationIdFilter, ExecutionId, MDC tracking  |
| 3. Network & Port Security  | Internal VPC / Container network isolation      |
| 4. Ingress Protocol Gate    | HTTP 405 Method Not Allowed on non-POST methods |
| 5. Authentication Gate      | BCrypt (Cost 12), Account Lockout (5 attempts)  |
| 6. Authorization Gate       | Spring Method Security (@PreAuthorize RBAC/PBAC)|
| 7. Token Security           | HMAC-SHA256 JWT (15m), Refresh Token Rotation   |
| 8. Token Theft Mitigation   | Automated Token Reuse Detection & Revocation    |
| 9. Database Security        | Parameterized SQL, Schema Isolation (identity)  |
| 10. Audit & Forensics       | Immutable Login & Security Audit Trail          |
+───────────────────────────────────────────────────────────────────────────────+
```

---

## 2. Credential Security & Password Policy

### 2.1 BCrypt Hashing
Passwords are never stored in plain text or reversibly encrypted.
- Algorithm: **BCrypt** with logarithmic work factor **12** (`$2a$12$...`).
- Salt: Cryptographically random 128-bit salt generated per password by `BCryptPasswordEncoder`.

### 2.2 Password Complexity Policy
Enforced in [`PasswordServiceImpl`](file:///D:/ecommerce-platform/services/identity-service/src/main/java/com/ecommerce/platform/identity/service/PasswordServiceImpl.java):
- Minimum length: 8 characters
- Maximum length: 128 characters
- At least 1 uppercase letter (`[A-Z]`)
- At least 1 lowercase letter (`[a-z]`)
- At least 1 numeric digit (`[0-9]`)
- At least 1 special character (`[!@#$%^&*(),.?":{}|<>]`)

### 2.3 Password History Enforcement
- Prevents users from rotating between previously compromised passwords.
- On every password change or reset, the candidate password is checked against the user's last **5** recorded passwords in `identity.iam_password_history`.
- If matched, the request is rejected with `PASSWORD_POLICY_VIOLATION`.

---

## 3. Brute-Force & Credential Stuffing Defense

To mitigate dictionary attacks, distributed password spraying, and credential stuffing:

1. **Failure Counting**:
   - Each failed authentication increments `failed_login_count` on the `iam_user` record.
   - The failure event is logged to `identity.iam_login_attempt` with client IP and User-Agent.
2. **Account Lockout**:
   - When `failed_login_count >= 5`, the account is immediately locked for **15 minutes**:
     `locked_until = CURRENT_TIMESTAMP + INTERVAL '15 minutes'`
   - A critical security event `ACCOUNT_LOCKED` is persisted via `Propagation.REQUIRES_NEW`.
   - Subsequent authentication attempts return HTTP `423 Locked`.
3. **Success Reset**:
   - Upon successful password verification, `failed_login_count` is reset to `0`, `locked_until` is cleared, and `last_login_at` is updated.

---

## 4. Token Cryptography & Lifecycle

### 4.1 Stateless Access Token (JWT)
- **Algorithm**: `HS256` (HMAC with SHA-256) signed with a 256-bit+ secret.
- **Lifespan**: 15 minutes (900 seconds) to limit the window of exposure if a token is intercepted.
- **Claims Payload**:
  - `sub`: Username
  - `userReferenceId`: Public entity reference ID
  - `roles`: Assigned platform roles (e.g. `["PLATFORM_ADMIN"]`)
  - `permissions`: Assigned granular permissions (e.g. `["USER_READ", "USER_CREATE"]`)
  - `jti`: Unique token UUID
  - `iat`, `exp`: Issued and expiration timestamps

### 4.2 Refresh Token Rotation (RTR) & Reuse Attack Detection
- **Storage**: The database never stores raw refresh tokens. Only the **SHA-256 hash** is saved in `identity.iam_refresh_token`.
- **Rotation**: Every `/refresh-token` invocation invalidates the previous refresh token and issues a new one.
- **Replay/Theft Attack Mitigation**:
  - If a client attempts to refresh using a token that has **already been revoked**, this indicates a token theft or replay attack!
  - The service responds aggressively:
    1. Immediately revokes **ALL** active refresh tokens for that user.
    2. Revokes **ALL** active sessions in `identity.iam_user_session`.
    3. Logs a high-priority security alert `TOKEN_REUSE_DETECTED`.
    4. Throws `InvalidTokenException("Token reuse detected. All sessions terminated.")`.

---

## 5. Authorization Matrix (RBAC & PBAC)

Endpoints are protected by Spring Security method security:

| Endpoint Path | Required Authority | Description |
| :--- | :--- | :--- |
| `POST /api/v1/auth/login` | *Public* | Authenticates credentials. |
| `POST /api/v1/auth/register` | *Public* | Sends a six-digit code to the address. Answers the same if it already has an account. |
| `POST /api/v1/auth/register/confirm` | *Public* | Creates a `CUSTOMER` account with the right code and signs it in. |
| `POST /api/v1/auth/refresh-token` | *Public* | Refreshes access token. |
| `POST /api/v1/auth/forgot-password` | *Public* | Generates reset token. |
| `POST /api/v1/auth/reset-password` | *Public* | Updates password via reset token. |
| `POST /api/v1/auth/logout` | Authenticated | Revokes current or all tokens. |
| `POST /api/v1/users/create` | `USER_CREATE` or `PLATFORM_ADMIN` | Provisions a new user account. |
| `POST /api/v1/users/search` | `USER_READ` or `PLATFORM_ADMIN` | Searches user accounts. |
| `POST /api/v1/users/detail` | `USER_READ` or Self or `PLATFORM_ADMIN` | Reads user profile. |
| `POST /api/v1/users/update-status`| `USER_UPDATE` or `PLATFORM_ADMIN` | Modifies user status. |
| `POST /api/v1/users/assign-role` | `ROLE_ASSIGN` or `PLATFORM_ADMIN` | Assigns an IAM role to a user. |
| `POST /api/v1/users/revoke-role` | `ROLE_REVOKE` or `PLATFORM_ADMIN` | Removes an IAM role from a user. |
| `POST /api/v1/roles/**` | `PLATFORM_ADMIN` | Full role lifecycle management. |
| `POST /api/v1/permissions/**` | `PLATFORM_ADMIN` | Full permission lifecycle management. |
| `POST /api/v1/sessions/**` | Self or `PLATFORM_ADMIN` | Session inspection and remote revocation. |

## Attempt limits

`AttemptLimiter` counts in `iam_attempt`, so the limits hold across instances. Keys are hashed. Over the limit, the answer is 429 with the time to wait.

| What | Limit |
|---|---|
| Sign-up | 20 an hour per network address, 5 an hour per email |
| Codes and reset links entered | 40 in 15 minutes per network address; a sign-up code allows 5 tries and lasts 15 minutes |
| Sign-in | 100 in 5 minutes per network address; an account locks for 15 minutes after 5 wrong passwords |
| Forgotten password | 20 an hour per network address, 3 an hour per account |

The network address is the one that connects. `X-Forwarded-For` only counts when it comes from an address in `TRUSTED_PROXIES`; set that when a proxy is in front, or everybody shares one limit.

A failed sign-in throws, and still has to be counted. `login` and `refreshToken` therefore use `noRollbackFor`; without it the count is rolled back and no account ever locks.
