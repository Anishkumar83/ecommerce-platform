# Identity Service - Architecture Guide

## Overview

The `identity-service` is the foundational Identity & Access Management (IAM) microservice of the e-commerce platform. It provides enterprise-grade user authentication, credential security, role-based and permission-based authorization (RBAC/PBAC), multi-device refresh token rotation, active session management, and distributed audit logging.

Built on **Java 25**, **Spring Boot 4.1.1 BOM**, and **PostgreSQL 17**, the service is engineered with strict adherence to architectural separation of concerns, complete decoupling from JPA/Hibernate, strict dependency injection constraints (XML setter injection only), and an exclusively **POST-only** API protocol.

---

## 1. Architectural Boundary Contract

```
+-------------------------------------------------------------------------------+
|                       CLIENTS & API GATEWAY / REVERSE PROXY                   |
|                                                                               |
|  - Ingress: HTTPS POST-Only with JSON payloads                                |
|  - Headers: Authorization (Bearer <JWT>), X-Correlation-Id                    |
+-------------------------------------------------------------------------------+
                                      |
                                      v HTTP POST
+-------------------------------------------------------------------------------+
|                          IDENTITY SERVICE BOUNDARY                            |
|                                                                               |
|  +--------------------+  +--------------------+  +-------------------------+  |
|  | Correlation Filter |  | Security Filter    |  | Global Exception        |  |
|  | (MDC & Tracing)    |  | (Stateless JWT)    |  | Handler (@ControllerAdv)|  |
|  +--------------------+  +--------------------+  +-------------------------+  |
|                                      |                                        |
|  +-------------------------------------------------------------------------+  |
|  |                    REST Controllers (POST-Only APIs)                    |  |
|  |  (AuthController, UserController, RoleController, PermissionController)|  |
|  +-------------------------------------------------------------------------+  |
|                                      |                                        |
|  +-------------------------------------------------------------------------+  |
|  |                   Domain Services (@Transactional)                      |  |
|  |  (AuthService, UserService, RoleService, PasswordService, TokenService) |  |
|  +-------------------------------------------------------------------------+  |
|                                      |                                        |
|  +-------------------------------------------------------------------------+  |
|  |             Repositories (No JPA - Parameterized SQL)                  |  |
|  |  (UserRepository, RoleRepository, RefreshTokenRepository, etc.)        |  |
|  +-------------------------------------------------------------------------+  |
+-------------------------------------------------------------------------------+
                                      |
                                      v calls SPI
+-------------------------------------------------------------------------------+
|                         DATA ACCESS LIBRARY BOUNDARY                          |
|                                                                               |
|  - common:data-access (JdbcQueryExecutor, JdbcUpdateExecutor, Pagination)     |
|  - Write-Safe Retry Engine, Dialect Translators, Exception Classifier         |
+-------------------------------------------------------------------------------+
                                      |
                                      v SQL
+-------------------------------------------------------------------------------+
|                      POSTGRESQL 17 (Schema: identity.*)                       |
+-------------------------------------------------------------------------------+
```

---

## 2. Core Architecture Diagrams (Mermaid)

### Diagram 1: Layered Component Interaction

```mermaid
flowchart TD
    Client["Client / API Gateway"] -->|"POST /api/v1/auth/login"| CF["CorrelationIdFilter"]
    CF -->|"Populate MDC & Context"| JF["JwtAuthenticationFilter"]
    JF -->|"Authenticate Principal"| Ctrl["REST Controllers (POST-only)"]
    Ctrl -->|"Execute Command / Query"| Svc["Domain Services"]
    Svc -->|"Transactional Boundaries"| Repo["Spring JDBC Repositories"]
    Repo -->|"Query/Update Requests"| DA["common:data-access Executors"]
    DA -->|"HikariCP Pool"| DB[("PostgreSQL 17\nSchema: identity")]

    subgraph DependencyInjection["Inversion of Control (context.xml)"]
        IoC["XML Setter / Property Injection\n(Strictly NO Constructor Injection)"] -.->|Wires| Svc
        IoC -.->|Wires| Repo
        IoC -.->|Wires| Ctrl
    end
```

### Diagram 2: Authentication & Token Lifecycle Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User as Client
    participant Auth as AuthController
    participant Svc as AuthenticationService
    participant Pw as PasswordService
    participant Tok as TokenService
    participant Repo as UserRepository
    participant DB as PostgreSQL (identity.*)

    User->>Auth: POST /api/v1/auth/login {username, password}
    Auth->>Svc: login(request, ip, userAgent)
    Svc->>Repo: findByUsernameOrEmail(username)
    Repo->>DB: SELECT * FROM identity.iam_user WHERE username = ?
    DB-->>Repo: IamUser record
    Repo-->>Svc: Optional<IamUser>

    alt User locked or inactive
        Svc-->>Auth: Throw AccountLockedException / AuthenticationFailedException
        Auth-->>User: 423 LOCKED or 401 UNAUTHORIZED
    else Valid Credentials
        Svc->>Pw: matches(rawPassword, passwordHash)
        alt Password Mismatch
            Svc->>Repo: incrementFailedLogin(userId, lockedUntil)
            Svc-->>Auth: Throw AuthenticationFailedException (or AccountLockedException if >= 5 attempts)
            Auth-->>User: 401 UNAUTHORIZED (or 423 LOCKED)
        else Password Correct
            Svc->>Repo: updateLastLogin(userId, now)
            Svc->>Tok: createRefreshToken(userId, deviceId, ip)
            Tok->>DB: INSERT INTO identity.iam_refresh_token (SHA-256 hash)
            Svc->>Tok: generateAccessToken(user, roles, permissions)
            Svc-->>Auth: LoginResponse {accessToken, refreshToken, user}
            Auth-->>User: 200 OK (ApiResponse Envelope)
        end
    end
```

---

## 3. Strict Architectural Tenets

### 3.1 Strictly NO JPA / Hibernate
- **Zero ORM Magic**: The service deliberately does not include `spring-boot-starter-data-jpa`, Hibernate, or JPA annotations (`@Entity`, `@Table`, `@Column`, `@Id`).
- **Deterministic SQL**: All SQL statements are explicit, parameterized, and executed through `common:data-access` (`JdbcQueryExecutor`, `JdbcUpdateExecutor`, `PaginationExecutor`).
- **No N+1 Queries or Lazy Loading Bugs**: All queries explicitly fetch exactly the columns and joins required.

### 3.2 Strictly NO Constructor Injection
- Spring components must never define `@Autowired` constructors or constructors taking dependencies.
- Every repository, service, and controller defines a default parameterless constructor and explicit JavaBean setter methods.
- Bean definitions and dependency wirings are managed declaratively in [`src/main/resources/context.xml`](file:///D:/ecommerce-platform/services/identity-service/src/main/resources/context.xml) and loaded via `@ImportResource("classpath:context.xml")`.

### 3.3 100% POST-Only REST APIs
- All 23 endpoints use HTTP `POST`.
- Eliminates sensitive query parameters in URLs (browser histories, reverse proxy access logs, CDN logs).
- GET, PUT, PATCH, and DELETE requests are rejected at the protocol layer with `405 Method Not Allowed`.

### 3.4 Public Reference IDs vs Sequential Database Keys
- Sequential surrogate keys (`BIGSERIAL`) are strictly internal to the PostgreSQL database.
- External systems, JWT tokens, and client requests exclusively use collision-resistant, deterministic reference IDs generated by [`ReferenceIdGenerator`](file:///D:/ecommerce-platform/services/identity-service/src/main/java/com/ecommerce/platform/identity/util/ReferenceIdGenerator.java):
  - Users: `USR[yyyyMMddHHmmss][8-HEX]`
  - Roles: `ROLE[yyyyMMddHHmmss][8-HEX]`
  - Permissions: `PERM[yyyyMMddHHmmss][8-HEX]`
  - Sessions: `SES[yyyyMMddHHmmss][8-HEX]`
  - Tokens: `RT[yyyyMMddHHmmss][8-HEX]`

---

## 4. Module & Layer Breakdown

| Layer | Package | Responsibilities |
| :--- | :--- | :--- |
| **Controllers** | `com.ecommerce.platform.identity.controller` | Exposes 23 POST-only REST endpoints, validates incoming JSON payloads via `@Valid`, delegates to service layer, wraps responses in `ApiResponse<T>`. |
| **Services** | `com.ecommerce.platform.identity.service` | Encapsulates IAM business logic, transaction orchestration (`@Transactional`), security policy validation, brute-force tracking, token rotation, and audit emission. |
| **Repositories** | `com.ecommerce.platform.identity.repository` | Directly interfaces with `common:data-access` executors, implements RowMappers, coordinates optimistic locking via version incrementing. |
| **Security** | `com.ecommerce.platform.identity.security` | JWT token creation/validation (`JwtTokenProvider`), stateless request filtering (`JwtAuthenticationFilter`), Spring Security chain configuration. |
| **Filters & Exception Handling** | `com.ecommerce.platform.identity.filter`, `...exception` | Distributed correlation ID generation and MDC propagation (`CorrelationIdFilter`), unified error responses with zero credential leakage (`GlobalExceptionHandler`). |
| **DTOs & Envelope** | `com.ecommerce.platform.identity.dto` | Request bodies, response data contracts, and standardized API envelopes (`ApiResponse<T>`, `PageDto<T>`). |
