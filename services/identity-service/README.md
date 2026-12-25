# Identity Service (`identity-service`)

Production-grade Identity & Access Management (IAM) microservice for the high-scale e-commerce platform.

---

## 📚 Complete Documentation Guides (`/docs`)

Comprehensive architecture, design decisions, configurations, and operations manuals matching the platform documentation standards:

- 🏛️ **[Architecture Guide](docs/architecture.md)** — Architectural boundaries, component & sequence diagrams, strictly NO JPA / NO Constructor Injection / 100% POST-only tenets.
- ⚙️ **[Configuration Guide](docs/configuration.md)** — Complete property reference, profiles (`dev`, `prod`, `test`), environment variables, and Spring XML `context.xml` wiring.
- 🚨 **[Error Handling Guide](docs/error-handling.md)** — Uniform `ApiResponse<T>` envelope, exception mapping matrix (400, 401, 404, 405, 409, 423, 500), and information leakage prevention.
- 🔄 **[Retry & Resilience Guide](docs/retry.md)** — Write-safe database retry engine, transient vs non-transient SQLState classifications, exponential backoff.
- 💾 **[Transaction Management Guide](docs/transactions.md)** — Service transaction boundaries, `REQUIRED` vs `REQUIRES_NEW` for audit logs, optimistic concurrency control (`version`).
- 🌊 **[Connection Pooling Guide](docs/connection-pooling.md)** — HikariCP sizing, PostgreSQL schema isolation (`currentSchema=identity`), connection leak detection, Actuator metrics.
- 🔍 **[Observability & Audit Guide](docs/observability.md)** — `CorrelationIdFilter`, SLF4J MDC, `DataAccessExecutionContext` propagation, structured logging, and immutable audit trails.
- 🔌 **[Extension Points Guide](docs/extension-points.md)** — Identity vs Party service boundary, JWT claims enrichment, OAuth2/OIDC, MFA, and event streaming.
- 🧪 **[Testing & QA Guide](docs/testing.md)** — Testing pyramid, 59-test automated catalog, MockMvc standalone slice tests, concurrency testing, and reporting.
- 🛡️ **[Security & IAM Hardening Guide](docs/security.md)** — Defense-in-depth model, BCrypt (cost 12), brute-force account lockout (5 attempts), refresh token rotation, and reuse attack mitigation.
- 📋 **[Implementation Status Report](docs/implementation-status.md)** — 100% completion verification, 23 POST-only API checklist, and Flyway migration inventory.

---

## 1. Architectural Highlights & Strict Constraints

| Architectural Decision | Implementation | Rationale |
| :--- | :--- | :--- |
| **Runtime & Language** | **Java 25**, **Spring Boot 4.1.1 BOM**, **Apache Maven 3.9.9 (`mvnw`)** | Modern language primitives, virtual-thread readiness, and unified multi-module Maven BOM. |
| **Data Access Layer** | **Spring JDBC** via `common:data-access` | **Strictly NO JPA / Hibernate**. Direct, performant, predictable SQL queries with parameterized statements and connection pool optimization. |
| **Dependency Injection** | **XML Setter Injection** (`context.xml`) | **Strictly NO Constructor Injection**. All beans implement parameterless default constructors with explicit property/setter injection loaded via `@ImportResource("classpath:context.xml")`. |
| **API Protocol Design** | **100% POST-Only REST APIs** | All 23 API endpoints use `@PostMapping` with request bodies. Non-POST requests are explicitly rejected with `405 Method Not Allowed`. |
| **Response Standardization** | `ApiResponse<T>` envelope | Uniform response structure providing `success`, `code`, `message`, `data`, `executionId`, `correlationId`, and `timestamp`. |
| **Public Reference IDs** | `ReferenceIdGenerator` | Internal sequential database IDs (`BIGSERIAL`) are never exposed externally. Public reference IDs follow format `[PREFIX][YYYYMMddHHmmss][8-HEX-RANDOM]`. |
| **Token Cryptography** | **BCrypt** + **SHA-256** | Passwords hashed using BCrypt (cost factor 12). Refresh and reset tokens are hashed with SHA-256 in the database; raw tokens never stored. |
| **Security Controls** | **Spring Security 6.x** + **JJWT 0.12.6** | Stateless JWT authentication, role/permission authorization, brute-force lockout (5 attempts -> 15 min lock), and token reuse attack detection. |
| **Observability** | `CorrelationIdFilter` + MDC | Distributed request tracing through `X-Correlation-Id`, unique `executionId`, and bidirectional propagation to `DataAccessExecutionContext`. |

---

## 2. Database Architecture & Migrations

Database: **PostgreSQL 17**, Port `5432`, Database `ecommerce`, Schema `identity`.

Migrations located in `src/main/resources/db/migration`:
- **`V1__create_identity_schema.sql`**: Isolated `identity` schema creation.
- **`V2__create_iam_user_and_role_tables.sql`**: `iam_user`, `iam_role`, and `iam_user_role` mapping tables.
- **`V3__create_iam_permission_tables.sql`**: `iam_permission` and `iam_role_permission` tables.
- **`V4__create_iam_authentication_security_tables.sql`**: `iam_refresh_token`, `iam_login_attempt`, `iam_auth_audit` tables.
- **`V5__create_iam_password_tables.sql`**: `iam_password_history`, `iam_password_reset` tables.
- **`V6__create_iam_session_table.sql`**: `iam_user_session` active session tracking table.
- **`V7__create_identity_indexes.sql`**: Performance indexes across foreign keys, usernames, emails, tokens, and timestamps.
- **`V8__add_identity_comments.sql`**: Comprehensive PostgreSQL column and table documentation.
- **`V9__seed_identity_roles.sql`**: Seeds default platform roles (`PLATFORM_ADMIN`, `PLATFORM_OPERATOR`, `SUPPORT`).
- **`V10__seed_identity_permissions.sql`**: Seeds core permissions (`USER_READ`, `USER_CREATE`, `USER_UPDATE`, `ROLE_READ`, `ROLE_ASSIGN`, `ROLE_REVOKE`).
- **`V11__seed_role_permissions.sql`**: Maps default permissions to platform roles.

---

## 3. Complete Catalog of 23 POST-Only REST APIs

All requests must use HTTP `POST` and supply `Content-Type: application/json`.

### 3.1 Authentication Endpoints (`/api/v1/auth`)

| Endpoint | Request Body | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/auth/login` | `LoginRequest` | Authenticates username/password, locks on 5 failures, issues JWT + refresh token. | Public |
| `POST /api/v1/auth/refresh-token` | `RefreshTokenRequest` | Rotates refresh token, detects reuse attacks, issues new JWT. | Public |
| `POST /api/v1/auth/logout` | `LogoutRequest` | Revokes single token or all active sessions for the user. | Authenticated |
| `POST /api/v1/auth/validate-token` | `ValidateTokenRequest` | Validates JWT authenticity, expiry, and returns embedded claims. | Public |
| `POST /api/v1/auth/forgot-password` | `ForgotPasswordRequest` | Initiates password reset flow, generating 15-minute reset token. | Public |
| `POST /api/v1/auth/reset-password` | `ResetPasswordRequest` | Verifies reset token, validates password policy & history, updates password. | Public |

### 3.2 User Management Endpoints (`/api/v1/users`)

| Endpoint | Request Body | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/users/create` | `CreateUserRequest` | Creates a new user, hashes password, saves initial password history. | `USER_CREATE` / `PLATFORM_ADMIN` |
| `POST /api/v1/users/search` | `UserSearchRequest` | Paginated search filtering by text, status, and active flags. | `USER_READ` / `PLATFORM_ADMIN` |
| `POST /api/v1/users/detail` | `UserDetailRequest` | Retrieves user details by referenceId, username, or email. | `USER_READ` / Self / `PLATFORM_ADMIN` |
| `POST /api/v1/users/update-status` | `UpdateUserStatusRequest` | Updates user status with optimistic locking version verification. | `USER_UPDATE` / `PLATFORM_ADMIN` |
| `POST /api/v1/users/roles` | `GetUserRolesRequest` | Retrieves all roles assigned to the user. | `ROLE_READ` / Self / `PLATFORM_ADMIN` |
| `POST /api/v1/users/assign-role` | `AssignUserRoleRequest` | Assigns an IAM role to the specified user. | `ROLE_ASSIGN` / `PLATFORM_ADMIN` |
| `POST /api/v1/users/revoke-role` | `RevokeUserRoleRequest` | Revokes an IAM role from the specified user. | `ROLE_REVOKE` / `PLATFORM_ADMIN` |

### 3.3 Role Management Endpoints (`/api/v1/roles`)

| Endpoint | Request Body | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/roles/create` | `CreateRoleRequest` | Creates a new IAM role. | `PLATFORM_ADMIN` |
| `POST /api/v1/roles/search` | `RoleSearchRequest` | Paginated search of IAM roles with their associated permissions. | `ROLE_READ` / `PLATFORM_ADMIN` |
| `POST /api/v1/roles/detail` | `RoleDetailRequest` | Retrieves role details and assigned permissions. | `ROLE_READ` / `PLATFORM_ADMIN` |
| `POST /api/v1/roles/assign-permission`| `AssignRolePermissionRequest` | Maps an existing permission to the role. | `PLATFORM_ADMIN` |
| `POST /api/v1/roles/revoke-permission`| `RevokeRolePermissionRequest` | Unmaps a permission from the role. | `PLATFORM_ADMIN` |

### 3.4 Permission Management Endpoints (`/api/v1/permissions`)

| Endpoint | Request Body | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/permissions/create` | `CreatePermissionRequest` | Defines a new permission with resource and action. | `PLATFORM_ADMIN` |
| `POST /api/v1/permissions/search` | `PermissionSearchRequest` | Paginated search of defined permissions. | `ROLE_READ` / `PLATFORM_ADMIN` |
| `POST /api/v1/permissions/detail` | `PermissionDetailRequest` | Retrieves specific permission details by code or referenceId. | `ROLE_READ` / `PLATFORM_ADMIN` |

### 3.5 Session Management Endpoints (`/api/v1/sessions`)

| Endpoint | Request Body | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/sessions/search` | `SessionSearchRequest` | Lists active and historical user sessions. | Self / `PLATFORM_ADMIN` |
| `POST /api/v1/sessions/revoke` | `RevokeSessionRequest` | Revokes an active session immediately. | Self / `PLATFORM_ADMIN` |

---

## 4. Standard Response Envelope

All API responses follow the uniform envelope:

```json
{
  "success": true,
  "code": "SUCCESS",
  "message": "Operation completed successfully",
  "data": { ... },
  "executionId": "b47c01b2-c0e8-4660-84c2-25d2bce374c4",
  "correlationId": "8f2a969e-561b-4171-8bc9-937d3839218d",
  "timestamp": "2026-09-26T10:45:00.000Z"
}
```

In the event of an error:
```json
{
  "success": false,
  "code": "RESOURCE_NOT_FOUND",
  "message": "User not found with referenceId: 'USR20260926101500AB12CD34'",
  "data": null,
  "executionId": "b47c01b2-c0e8-4660-84c2-25d2bce374c4",
  "correlationId": "8f2a969e-561b-4171-8bc9-937d3839218d",
  "timestamp": "2026-09-26T10:45:00.000Z"
}
```

---

## 5. Security & Token Lifecycle

1. **Authentication:**
   - Password checked against BCrypt hash (cost 12).
   - On 5 consecutive failed attempts, `locked_until` is set to `CURRENT_TIMESTAMP + 15 minutes`.
   - Access token issued (validity 15 minutes) with user reference ID, roles, and permissions in JWT claims.
2. **Refresh Token Rotation & Breach Detection:**
   - Raw refresh token is issued to client; SHA-256 hash stored in `identity.iam_refresh_token`.
   - Each refresh operation rotates the token and marks the previous token as revoked.
   - If a revoked token is presented, the service detects a token replay/theft attempt, immediately revokes all active tokens for that user, logs a high-severity security event, and throws `INVALID_TOKEN`.
3. **Password Policy & History:**
   - Minimum 8 chars, maximum 128 chars.
   - Requires uppercase, lowercase, digit, and special character.
   - Rejects passwords matching any of the user's last 5 passwords from `identity.iam_password_history`.

---

## 6. Build and Verification Instructions

### 6.1 Compile
```powershell
.\mvnw.cmd -pl services/identity-service -am compile
```

### 6.2 Run Automated Tests
```powershell
.\mvnw.cmd -pl services/identity-service -am test
```
All automated tests in `identity-service` and `data-access` execute cleanly.

### 6.3 Run the Application
```powershell
.\mvnw.cmd -pl services/identity-service spring-boot:run
```
The application will connect to PostgreSQL on `localhost:5432` (`ecommerce` database), apply Flyway migrations `V1` to `V11`, wire beans via `context.xml`, and start the HTTP server on port `8081`.

---

## 7. Postman Collection & API Testing

A complete Postman workspace is pre-configured in the [`postman/`](./postman) directory:

- **Collection:** [`postman/Identity-Service.postman_collection.json`](./postman/Identity-Service.postman_collection.json) — Contains all **23 POST-only REST endpoints** grouped into 5 folders with automated token and reference ID chaining.
- **Environment:** [`postman/Identity-Service-Local.postman_environment.json`](./postman/Identity-Service-Local.postman_environment.json) — Environment variables pre-configured for local development on port `8081`.
- **Usage Guide:** Refer to [`postman/README.md`](./postman/README.md) for step-by-step import and variable chaining documentation.

---

## 8. Obsidian Knowledge Vault

A fully cross-linked **Obsidian Knowledge Vault** is included in [`obsidian-vault/`](./obsidian-vault) to navigate and visualize the codebase architecture without searching class by class:

- **Entry Dashboard:** [`obsidian-vault/00 - Maps of Content/Home.md`](./obsidian-vault/00%20-%20Maps%20of%20Content/Home.md)
- **Pre-Configured Graph View:** Pre-styled color groups for Controllers, Services, Repositories, Domain Models, and Security.
- **Interconnected Wiki Links:** Bidirectional `[[Note Links]]` connecting endpoints, business services, SQL repositories, and PostgreSQL tables.
- **Usage Guide:** Refer to [`obsidian-vault/README.md`](./obsidian-vault/README.md) for instructions on opening the vault in Obsidian.

---

## 9. Interactive Visual Graph Explorer (`graphify.html`)

For immediate visual exploration without requiring Obsidian or any external software:

- **Launch:** Double-click or open [`graphify.html`](./graphify.html) in any web browser.
- **Features:**
  - Real-time 60 FPS physics force graph with pan, zoom, and node dragging.
  - Interactive Inspector Drawer showing inbound callers, outbound dependencies, and REST endpoint routes.
  - Real-time search filter and layer toggle pills (Controllers, Services, Repositories, Domain, Security, Database).



