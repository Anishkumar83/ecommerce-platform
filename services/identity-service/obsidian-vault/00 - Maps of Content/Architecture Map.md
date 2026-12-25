---
title: Identity Service - Architecture Map
tags:
  - moc
  - architecture
  - design-patterns
layer: cross-cutting
status: production-ready
---

# 🗺️ Architecture Map & Invariants

The `identity-service` is engineered as a high-security, high-throughput IAM (Identity & Access Management) microservice for the e-commerce platform.

---

## 💎 Core Architectural Invariants

| Principle | Rule Enforced | Rationale |
| :--- | :--- | :--- |
| **Strictly NO JPA / Hibernate** | Use Spring JDBC via `common:data-access` | Eliminates N+1 queries, unmanaged dirty checking, reflection overhead, and unpredictable caching layers. |
| **Strictly NO Constructor Injection** | All beans declare parameterless constructors and setter methods | Ensures total decoupling, declarative assembly via [[Spring XML Wiring (context.xml)]], and consistent dependency wiring. |
| **Strictly 100% POST-Only REST** | All 23 business endpoints use `@PostMapping` | Consistent JSON request payload structures, prevent caching of sensitive state, and block query string leakage in access logs. |
| **Uniform Envelope** | Every endpoint returns `ApiResponse<T>` | Guarantees downstream consumers have predictable contracts for status, correlation, and error handling. |
| **No Database ID Exposure** | Public interactions use [[ReferenceIdGenerator]] (`USR...`, `ROL...`) | Prevents enumeration attacks and decouples public reference contracts from internal DB autoincrement `BIGSERIAL` sequence keys. |
| **Zero Raw Token Persistence** | Refresh and reset tokens stored exclusively as SHA-256 hashes via [[TokenHashUtil]] | Protects user sessions and accounts in the event of an unauthenticated database dump or backup leakage. |

---

## 🔄 End-to-End Request Pipeline

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant CorrFilter as [[CorrelationIdFilter]]
    participant SecFilter as [[JwtAuthenticationFilter]]
    participant Ctrl as [[AuthController]] / Controllers
    participant Svc as [[AuthenticationService]] / Services
    participant Repo as [[UserRepository]] / Repositories
    participant DA as common:data-access
    participant DB as PostgreSQL (identity schema)

    Client->>CorrFilter: HTTP POST /api/v1/auth/login
    Note over CorrFilter: Extract / create correlationId<br/>Bind to MDC & DataAccessExecutionContext
    CorrFilter->>SecFilter: Forward request
    Note over SecFilter: Check Authorization: Bearer<br/>Validate claims via [[JwtTokenProvider]]
    SecFilter->>Ctrl: Forward to Controller
    Ctrl->>Svc: Invoke business service
    Note over Svc: Verify credentials, password policy,<br/>lockout status, token generation
    Svc->>Repo: Execute SQL query
    Repo->>DA: QueryExecutor / ExecuteStrategy
    DA->>DB: Parameterized SQL
    DB-->>DA: ResultSet
    DA-->>Repo: Map to Domain Model ([[IamUser]])
    Repo-->>Svc: Domain Model
    Svc-->>Ctrl: DTO ([[LoginResponse]])
    Ctrl-->>Client: Uniform [[ApiResponse Envelope]] (HTTP 200)
    Note over CorrFilter: Log execution duration<br/>Clear MDC and ThreadLocal
```

---

## 📦 Component Interconnection Graph

```mermaid
graph TD
    subgraph Presentation ["Presentation Layer"]
        AC["[[AuthController]]"]
        UC["[[UserController]]"]
        RC["[[RoleController]]"]
        PC["[[PermissionController]]"]
        SC["[[SessionController]]"]
    end

    subgraph ServiceLayer ["Service Layer (Business Logic)"]
        AS["[[AuthenticationService]]"]
        US["[[UserService]]"]
        RS["[[RoleService]]"]
        PS["[[PasswordService]]"]
        TS["[[TokenService]]"]
        SS["[[SessionService]]"]
        AudS["[[AuditService]]"]
        PMS["[[PermissionService]]"]
    end

    subgraph Security ["Security & Cryptography"]
        JWT["[[JwtTokenProvider]]"]
        BCrypt["BCrypt (Cost 12)"]
        Hash["[[TokenHashUtil]] (SHA-256)"]
        RefId["[[ReferenceIdGenerator]]"]
    end

    subgraph Repositories ["Persistence Layer (Spring JDBC)"]
        UR["[[UserRepository]]"]
        RR["[[RoleRepository]]"]
        PR["[[PermissionRepository]]"]
        RTR["[[RefreshTokenRepository]]"]
        LAR["[[LoginAttemptRepository]]"]
        AAR["[[AuthAuditRepository]]"]
        PHR["[[PasswordHistoryRepository]]"]
        PWR["[[PasswordResetRepository]]"]
        USR["[[UserSessionRepository]]"]
    end

    subgraph Common ["Library: common:data-access"]
        QE["QueryExecutor"]
        ES["ExecutionStrategy"]
        Dialect["PostgreSqlDialect"]
        Context["DataAccessExecutionContext"]
    end

    AC --> AS
    UC --> US
    RC --> RS
    PC --> PMS
    SC --> SS

    AS --> US
    AS --> PS
    AS --> TS
    AS --> SS
    AS --> AudS
    AS --> JWT

    US --> UR
    US --> RR
    US --> PS
    US --> AudS

    RS --> RR
    RS --> PR

    PS --> PHR
    PS --> PWR
    PS --> BCrypt
    PS --> Hash

    TS --> RTR
    TS --> Hash
    TS --> RefId

    SS --> USR
    AudS --> LAR
    AudS --> AAR

    Repositories --> QE
    QE --> ES
    ES --> Dialect
```
