---
title: Identity Service - Master Map of Content (MOC)
tags:
  - moc
  - architecture
  - root
layer: system-overview
status: production-ready
updated: 2026-09-26
---

# 🌐 Identity Service — Master Knowledge Base

Welcome to the **Obsidian Knowledge Graph** for the `identity-service` microservice. This vault is interconnected so you can explore the architecture, navigate relationships between components, and trace request lifecycles without manually searching class-by-class.

> [!TIP]
> Press **Ctrl + G** (or **Cmd + G**) in Obsidian at any time to open the **Graph View** and visualize how controllers, services, repositories, and domain models connect together!

---

## 🧭 Architectural Maps of Content (MOCs)

- 🗺️ **[[Architecture Map]]**: Layered hex architecture, data flow, transactions, and core invariants.
- 📡 **[[API Endpoints Directory]]**: Full interactive directory of all 23 POST-only REST endpoints.
- 🗄️ **[[Database Schema (identity)]]**: PostgreSQL tables, indexes, constraints, and audit structures.
- 🔐 **[[Security Architecture Map]]**: BCrypt, JWT lifecycle, token rotation, and lockout mechanisms.
- 🔌 **[[Data-Access Integration]]**: Architectural coupling and delegation to `common:data-access`.

---

## 🏛️ System Layers & Components

### 1. Presentation Layer (`controllers`)
REST Controllers exposing 100% POST endpoints wrapped in standardized [[ApiResponse Envelope]].
- [[AuthController]] — Login, token refresh, logout, token validation, forgot/reset password.
- [[UserController]] — User onboarding, query/filter, status updates, role assignment/revocation.
- [[RoleController]] — Role creation, searching, permission mapping and revocation.
- [[PermissionController]] — Permission registry and querying.
- [[SessionController]] — Active session discovery and targeted session revocation.

### 2. Domain & Application Services (`service`)
Business rules, authentication workflows, security validation, and transaction demarcations.
- [[AuthenticationService]] — Login verification, lockout check, token generation, password resets.
- [[UserService]] — User lifecycle, unique checks, optimistic locking updates.
- [[RoleService]] — RBAC role definitions and permission mapping.
- [[PermissionService]] — Fine-grained resource/action permission management.
- [[PasswordService]] — BCrypt hashing, policy validation, password history (last 5 checks).
- [[TokenService]] — Refresh token rotation, hashing, revocation, and reuse attack defense.
- [[SessionService]] — Active device session creation, heartbeat touch, revocation.
- [[AuditService]] — Security audit logging (`auth_audit_event`, `login_attempt`).

### 3. Persistence Layer (`repository`)
Zero-JPA Spring JDBC data access using parameterized SQL queries and batch execution strategies.
- [[UserRepository]] & `UserRepositoryImpl` — User queries, status update, optimistic locking.
- [[RoleRepository]] & `RoleRepositoryImpl` — Role queries and user-role junction mapping.
- [[PermissionRepository]] & `PermissionRepositoryImpl` — Permission queries and role-permission junction.
- [[RefreshTokenRepository]] & `RefreshTokenRepositoryImpl` — Hashed token storage and rotation tracking.
- [[LoginAttemptRepository]] & `LoginAttemptRepositoryImpl` — IP and failure audit logs.
- [[AuthAuditRepository]] & `AuthAuditRepositoryImpl` — Security lifecycle event logging.
- [[PasswordHistoryRepository]] & `PasswordHistoryRepositoryImpl` — Historical password hash tracking.
- [[PasswordResetRepository]] & `PasswordResetRepositoryImpl` — One-time password reset token store.
- [[UserSessionRepository]] & `UserSessionRepositoryImpl` — Heartbeat and session tracking.

### 4. Domain Models (`domain`)
Immutable, typed POJOs mirroring the PostgreSQL `identity.*` relational schema.
- [[IamUser]] — User identity account and credential state.
- [[IamRole]] — Functional authorization role.
- [[IamPermission]] — Fine-grained permission (`resource:action`).
- [[IamRefreshToken]] — Opaque token reference and SHA-256 hash.
- [[IamLoginAttempt]] — Raw authentication attempt audit entry.
- [[IamAuthAudit]] — High-level authorization lifecycle audit record.
- [[IamPasswordHistory]] — Historical BCrypt password hash.
- [[IamPasswordReset]] — Password reset token record.
- [[IamUserSession]] — Device session metadata and heartbeat state.

### 5. Security & Cross-Cutting
- [[SecurityConfig]] — Stateless Spring Security filter chain configuration.
- [[JwtTokenProvider]] — HMAC-SHA256 signing, claims extraction, expiration validation.
- [[JwtAuthenticationFilter]] — Bearer token extraction and SecurityContext population.
- [[CorrelationIdFilter]] — Inbound MDC tracing, `executionId` generation, and duration timing.
- [[GlobalExceptionHandler]] — Centralized HTTP response translation and DB leak prevention.
- [[ReferenceIdGenerator]] — Public reference ID formatting (`PREFIX + yyyyMMddHHmmss + 8HEX`).
- [[TokenHashUtil]] — SHA-256 token hashing for database storage.

### 6. Infrastructure & Deployment
- [[Spring XML Wiring (context.xml)]] — Declarative setter-based bean wiring.
- [[Application Profiles & Properties]] — Configuration for `dev`, `test`, `prod`.
- [[Logging & Logback Configuration]] — Structured console pattern with MDC tracing.
- [[Flyway Migrations Overview]] — Baseline schema migrations V1 through V11.
- [[Test Suite Catalog]] — 59 automated unit and slice tests catalog.
