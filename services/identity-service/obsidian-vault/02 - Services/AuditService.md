---
title: AuditService
tags:
  - service
  - audit
  - observability
  - security
layer: business-logic
implements: com.ecommerce.platform.identity.service.AuditService
implementation: com.ecommerce.platform.identity.service.AuditServiceImpl
dependencies:
  - "[[LoginAttemptRepository]]"
  - "[[AuthAuditRepository]]"
  - "[[ReferenceIdGenerator]]"
status: production-ready
---

# 📜 `AuditService`

Provides forensic security auditing and compliance logging into dedicated PostgreSQL tables.

- **Interface**: `com.ecommerce.platform.identity.service.AuditService`
- **Implementation**: `com.ecommerce.platform.identity.service.AuditServiceImpl`
- **Wired in Spring XML**: [[Spring XML Wiring (context.xml)]]

---

## ⚙️ Core Operations

### 1. `logLoginAttempt`
- Inserts record into PostgreSQL `identity.iam_login_attempt`.
- Tracks: `username`, `ip_address`, `user_agent`, `success` (`true`/`false`), and `failure_reason`.
- Executed inside a new transaction (`Propagation.REQUIRES_NEW`) to ensure audit rows persist even if the main transaction rolls back on authentication failure!

### 2. `logAuthEvent`
- Inserts record into PostgreSQL `identity.iam_auth_audit`.
- Tracks: `user_id`, `user_reference_id`, `event_type` (`LOGIN_SUCCESS`, `CREATE_USER`, `ACCOUNT_LOCKED`, `TOKEN_REUSE_DETECTED`, `PASSWORD_RESET_COMPLETED`), `event_status`, IP, user agent, details, and the active `correlation_id` from MDC.

---

## 🔗 Related Components
- Repositories: [[LoginAttemptRepository]], [[AuthAuditRepository]]
- Observability: [[Observability & Audit Guide]]
