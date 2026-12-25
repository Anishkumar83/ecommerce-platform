---
title: PasswordService
tags:
  - service
  - password
  - security
  - cryptography
layer: business-logic
implements: com.ecommerce.platform.identity.service.PasswordService
implementation: com.ecommerce.platform.identity.service.PasswordServiceImpl
dependencies:
  - "[[UserRepository]]"
  - "[[PasswordHistoryRepository]]"
  - "[[PasswordResetRepository]]"
  - "[[AuditService]]"
  - "[[TokenHashUtil]]"
  - "[[ReferenceIdGenerator]]"
status: production-ready
---

# 🔑 `PasswordService`

Enforces password security policies, BCrypt hashing, historical reuse prevention, and one-time reset tokens.

- **Interface**: `com.ecommerce.platform.identity.service.PasswordService`
- **Implementation**: `com.ecommerce.platform.identity.service.PasswordServiceImpl`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## ⚙️ Security Policies

### 1. Password Complexity Rules
- Minimum length: 8 characters
- Maximum length: 128 characters
- At least 1 uppercase letter (`[A-Z]`)
- At least 1 lowercase letter (`[a-z]`)
- At least 1 digit (`[0-9]`)
- At least 1 special character (`[!@#$%^&*(),.?":{}|<>]`)

### 2. Password History Constraint
- Before setting a new password, the system checks the last **5 historical passwords** for that user.
- If the new password matches any stored BCrypt hash in `identity.iam_password_history`, rejection is immediate (`PasswordPolicyException`, HTTP 400).

### 3. Password Reset Workflow
- Generates a 64-character cryptographically secure token.
- Hashes token using SHA-256 via [[TokenHashUtil]].
- Persists hash in `identity.iam_password_reset` with `expires_at = NOW() + 15 minutes`.
- Prior unconsumed reset tokens for the user are invalidated automatically.
- Upon reset confirmation, marks `used = true`, updates password, and records new hash in history.

---

## 🔗 Related Components
- Services: [[AuthenticationService]], [[UserService]]
- Repositories: [[PasswordHistoryRepository]], [[PasswordResetRepository]], [[UserRepository]]
