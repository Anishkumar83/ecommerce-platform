---
title: RefreshTokenRepository
tags:
  - repository
  - security
  - tokens
  - spring-jdbc
layer: persistence
implements: com.ecommerce.platform.identity.repository.RefreshTokenRepository
implementation: com.ecommerce.platform.identity.repository.RefreshTokenRepositoryImpl
dependencies:
  - "[[Data-Access Integration]]"
  - "[[IamRefreshToken]]"
table: identity.iam_refresh_token
status: production-ready
---

# 🗄️ `RefreshTokenRepository`

Spring JDBC repository managing hashed refresh token persistence, rotation linking, and batch revocations.

- **Interface**: `com.ecommerce.platform.identity.repository.RefreshTokenRepository`
- **Implementation**: `com.ecommerce.platform.identity.repository.RefreshTokenRepositoryImpl`

---

## 📌 Query Catalog

| Method | Target SQL Operation | Notes |
| :--- | :--- | :--- |
| `save(IamRefreshToken)` | `INSERT INTO identity.iam_refresh_token ...` | Uses `NULLIF(?, '')::inet` for PostgreSQL IP casting. |
| `findByTokenHash(String)` | `SELECT ... WHERE token_hash = ?` | Searches by SHA-256 hash. |
| `revokeToken(String, String)` | `UPDATE ... SET revoked = true, replaced_by_token_hash = ? WHERE token_hash = ?` | Marks old token revoked upon rotation. |
| `revokeAllUserTokens(Long)` | `UPDATE ... SET revoked = true WHERE user_id = ? AND revoked = false` | Mass revocation for breach defense. |

---

## 🔗 Related Components
- Model: [[IamRefreshToken]]
- Service: [[TokenService]], [[AuthenticationService]]
- Utilities: [[TokenHashUtil]]
