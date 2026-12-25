---
title: SessionService
tags:
  - service
  - sessions
  - security
layer: business-logic
implements: com.ecommerce.platform.identity.service.SessionService
implementation: com.ecommerce.platform.identity.service.SessionServiceImpl
dependencies:
  - "[[UserSessionRepository]]"
  - "[[UserRepository]]"
  - "[[AuditService]]"
  - "[[ReferenceIdGenerator]]"
  - "[[TokenHashUtil]]"
status: production-ready
---

# 📱 `SessionService`

Tracks active user device sessions, last activity timestamps, and explicit session termination.

- **Interface**: `com.ecommerce.platform.identity.service.SessionService`
- **Implementation**: `com.ecommerce.platform.identity.service.SessionServiceImpl`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## ⚙️ Core Operations

1. **`createSession`**: Records a session on successful authentication with IP, truncated User-Agent, and 24-hour expiration (`expires_at = NOW() + 86400s`).
2. **`touchSession`**: Updates `last_accessed_at` timestamp on active API calls.
3. **`searchSessions`**: Returns paginated sessions for a user.
4. **`revokeSession`**: Invalidates a specific session by its `referenceId`.
5. **`revokeAllUserSessions`**: Invalidates all active sessions for a user (triggered on user password change, account lockout, or logout-all).

---

## 🔗 Related Components
- Controller: [[SessionController]]
- Repository: [[UserSessionRepository]]
- Domain Model: [[IamUserSession]]
