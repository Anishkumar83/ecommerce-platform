---
title: TokenService
tags:
  - service
  - tokens
  - jwt
  - security
layer: business-logic
implements: com.ecommerce.platform.identity.service.TokenService
implementation: com.ecommerce.platform.identity.service.TokenServiceImpl
dependencies:
  - "[[RefreshTokenRepository]]"
  - "[[AuditService]]"
  - "[[TokenHashUtil]]"
  - "[[ReferenceIdGenerator]]"
status: production-ready
---

# 🎟️ `TokenService`

Manages long-lived opaque refresh tokens, automatic rotation, and cryptographic breach detection.

- **Interface**: `com.ecommerce.platform.identity.service.TokenService`
- **Implementation**: `com.ecommerce.platform.identity.service.TokenServiceImpl`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## ⚙️ Token Lifecycle & Invariants

| Attribute | Value |
| :--- | :--- |
| **Refresh Token Format** | 64-character hex random string |
| **Storage Form** | SHA-256 hash (raw tokens never saved to DB) |
| **Validity Duration** | 7 Days (604,800 seconds) |
| **Rotation Policy** | Single-use per token (automatic rotation on every use) |

### Refresh Token Reuse Defense:
If an incoming token hash is located in the database but already marked `revoked = true`:
1. The service detects a replay / token theft attack.
2. Immediately triggers `revokeAllUserTokens(userId)`.
3. Emits `TOKEN_REUSE_DETECTED` security audit log.
4. Throws `InvalidTokenException` (translated to HTTP 401).

---

## 🔗 Related Components
- Service: [[AuthenticationService]]
- Repository: [[RefreshTokenRepository]]
- Utilities: [[TokenHashUtil]], [[ReferenceIdGenerator]]
