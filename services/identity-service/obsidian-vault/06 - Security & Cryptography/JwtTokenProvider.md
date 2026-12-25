---
title: JwtTokenProvider and Filters
tags:
  - security
  - jwt
  - filter
layer: security
status: production-ready
---

# 🔐 Security Infrastructure Components

---

## 1. `JwtTokenProvider`
- **Class**: `com.ecommerce.platform.identity.security.JwtTokenProvider`
- **Features**:
  - Initializes signing secret key from configuration (default 64-byte HMAC secret).
  - `generateAccessToken(username, userReferenceId, roles, permissions)`: Builds signed compact JWT with 15m validity.
  - `validateToken(token)`: Validates signature and checks for expiration or malformed tokens.
  - Claims extraction: `getUsernameFromToken`, `getUserReferenceIdFromToken`, `getRolesFromToken`, `getPermissionsFromToken`.

---

## 2. `JwtAuthenticationFilter`
- **Class**: `com.ecommerce.platform.identity.security.JwtAuthenticationFilter`
- **Extends**: `OncePerRequestFilter`
- **Behavior**:
  - Extracts `Authorization: Bearer <token>` from HTTP request header.
  - Validates token via `[[JwtTokenProvider]]`.
  - Builds `UserPrincipal` (implementing `UserDetails`) with granted authorities:
    - Roles formatted with prefix `ROLE_<CODE>`
    - Permissions formatted directly as `<PERMISSION_CODE>`
  - Sets authenticated `UsernamePasswordAuthenticationToken` in `SecurityContextHolder`.

---

## 3. `CorrelationIdFilter`
- **Class**: `com.ecommerce.platform.identity.filter.CorrelationIdFilter`
- **Order**: `Ordered.HIGHEST_PRECEDENCE`
- **Behavior**:
  - Extracts `X-Correlation-Id` or generates a fresh `UUID`.
  - Generates a unique `X-Execution-Id`.
  - Puts both IDs into SLF4J MDC (`correlationId`, `executionId`).
  - Sets `DataAccessExecutionContext.setCorrelationId(correlationId)` for common:data-access SQL tracking.
  - Logs inbound request and execution duration in `finally` block:
    ```
    HTTP POST /api/v1/auth/login completed with status 200 in 34 ms
    ```
  - Cleans up MDC and ThreadLocal preventing memory leaks on thread reuse.

---

## 4. `ReferenceIdGenerator`
- **Class**: `com.ecommerce.platform.identity.util.ReferenceIdGenerator`
- **Format**: `[PREFIX][yyyyMMddHHmmss][8-HEX-RANDOM]`
- **Examples**:
  - User: `USR20260926173000A1B2C3D4`
  - Role: `ROLE20260926173000E5F6A7B8`
  - Permission: `PERM20260926173000C9D0E1F2`
  - Session: `SES2026092617300012345678`
  - Refresh Token: `RTK202609261730009ABCDEF0`
- **Guarantees**: Zero database ID exposure, chronological sortability, 100% collision-free in concurrent environments.
