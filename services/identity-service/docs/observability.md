# Identity Service - Observability & Audit Guide

## Overview

The `identity-service` incorporates end-to-end distributed tracing, contextual structured logging, and immutable security audit logging to ensure full transparency, operational health monitoring, and forensic auditability.

---

## 1. Distributed Tracing & Correlation Pipeline

```
Incoming Request
  Header: X-Correlation-Id (or generate new UUID)
       |
       v
+-------------------------------------------------------------------------------+
| CorrelationIdFilter (Order: HIGHEST_PRECEDENCE)                               |
|                                                                               |
|  1. Extract / Generate: String correlationId = UUID.randomUUID().toString()   |
|  2. Generate: String executionId = UUID.randomUUID().toString()               |
|  3. Bind to SLF4J MDC:                                                        |
|     MDC.put("correlationId", correlationId);                                  |
|     MDC.put("executionId", executionId);                                      |
|  4. Propagate to common:data-access ThreadLocal:                              |
|     DataAccessExecutionContext.setCorrelationId(correlationId);               |
|  5. Add to Response Headers:                                                  |
|     response.setHeader("X-Correlation-Id", correlationId);                    |
|     response.setHeader("X-Execution-Id", executionId);                        |
+-------------------------------------------------------------------------------+
       |
       | executes request chain (Controllers -> Services -> DB)
       |
       v
+-------------------------------------------------------------------------------+
| Finally Block Cleanup:                                                        |
|  MDC.remove("correlationId");                                                 |
|  MDC.remove("executionId");                                                   |
|  DataAccessExecutionContext.clear(); // Prevents memory leaks on thread reuse |
+-------------------------------------------------------------------------------+
```

---

## 2. Structured Logging (`logback-spring.xml`)

Logs are formatted with microsecond timestamps, thread identifiers, and prominent tracing tags:

```
2026-09-26 16:30:15.123  INFO [nio-8081-exec-1] [corr=8f2a969e-561b, exec=b18bcf5c-15a0] c.e.p.i.service.AuthenticationServiceImpl : User logged in successfully: referenceId=USR20260926101500AB12CD34
```

### Log Configuration Highlights:
- **`com.ecommerce.platform`**: Set to `DEBUG` in dev, `INFO` in prod.
- **SQL & Parameter Sanitization**: SQL parameters and sensitive fields (passwords, tokens) are never printed in plain text.

---

## 3. Dedicated Security Audit Trail

The service records all security-sensitive actions in two dedicated PostgreSQL audit tables:

### 3.1 `identity.iam_login_attempt`
Every authentication attempt (successful or failed) is recorded:
- `reference_id`: `LOGIN[yyyyMMddHHmmss][8-HEX]`
- `username`: Requested login identifier
- `attempt_type`: e.g. `PASSWORD`
- `result_code`: `SUCCESS` or `FAILURE`
- `failure_reason_code`: Reason (e.g. `Invalid password`, `User not found`, `Account locked`)
- `ip_address`: Client IP (extracted with `X-Forwarded-For` proxy support)
- `user_agent`: Client browser / device string
- `attempted_at`: Microsecond timestamp

### 3.2 `identity.iam_auth_audit`
Critical authorization and account lifecycle events:
- `reference_id`: `AUTH[yyyyMMddHHmmss][8-HEX]`
- `event_code`:
  - `LOGIN_SUCCESS`: Successful authentication
  - `CREATE_USER`: New account created
  - `ACCOUNT_LOCKED`: Brute-force threshold reached (5 failures)
  - `TOKEN_REUSE_DETECTED`: Stolen/revoked refresh token used
  - `PASSWORD_RESET_REQUESTED`: Password reset token issued
  - `PASSWORD_RESET_COMPLETED`: Password updated via reset token
  - `SESSION_REVOKED`: Single or all sessions revoked
- `correlation_id`: Directly correlates the audit row with application server logs!

---

## 4. Production Metrics & Health Endpoints

Spring Boot Actuator endpoints exposed:
- `GET /actuator/health`: Deep health check (DataSource connectivity, Flyway status, disk space).
- `GET /actuator/metrics`: JVM memory, garbage collection, HTTP request rate, error counts.
- `GET /actuator/prometheus`: Prometheus scrape format for Grafana dashboards.
