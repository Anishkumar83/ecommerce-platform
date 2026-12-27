# Platform Architecture

This is the root, cross-service architecture document. Per-service detail already exists at [`party-service-architecture.md`](party-service-architecture.md), [`workflow-service-architecture.md`](workflow-service-architecture.md), and inside `services/identity-service/docs/architecture.md` (identity-service's architecture doc lives in-module, not at root — see `GAPS_AND_IMPROVEMENTS.md` for why that asymmetry is worth fixing). This document ties the three services, the shared library, and the frontend together and states what's true platform-wide. Rationale for the big decisions referenced below lives in [`docs/adr/README.md`](../adr/README.md).

## 1. System Overview

```mermaid
flowchart TD
    subgraph Client["Angular 21 SPA (port 4200)"]
        UI_IAM["Identity Admin UI\n/users /roles /permissions /sessions /audit-logs"]
        UI_PTY["Party Admin UI\n/parties/*"]
        UI_WF["Workflow Admin UI\n/workflow/*"]
        UI_PRD["Products UI\n/product/*"]
        UI_ORD["Orders UI\n/order/*"]
        UI_STUB["Payment / Campaign / Reporting UI\n(scaffold only, no live wiring)"]
    end

    subgraph Shop["Customer shop, Angular 21 (port 4300)"]
        SH["Browse / cart / checkout / own orders"]
    end

    subgraph Proxy["Vite dev proxy (frontend/proxy.conf.json) — no gateway in prod"]
        P1["/api/v1/party/** -> 8082"]
        P2["/api/v1/workflow/** -> 8083"]
        P4["/api/v1/product/** -> 8084"]
        P5["/api/v1/shop/** -> 8084"]
        P6["/api/v1/order/** -> 8085"]
        P3["/api/** (catch-all) -> 8081"]
    end

    subgraph Identity["identity-service :8081 (schema identity)"]
        ID_AUTH["Auth / JWT / Sessions"]
        ID_RBAC["Users / Roles / Permissions"]
    end

    subgraph Party["party-service :8082 (schema party_mgmt)"]
        PTY_CORE["Party / Roles / Relations"]
        PTY_CONTACT["Addresses / Contacts"]
        PTY_AUDIT["Audit"]
    end

    subgraph Workflow["workflow-service :8083 (schema workflow)"]
        WF_DEF["Workflow Definitions"]
        WF_ENGINE["Engine: states, retries, SpEL branching"]
        WF_INST["Instances / Audit"]
    end

    subgraph Product["product-service :8084 (schema product)"]
        PRD_CORE["Products / Pictures / Stock / Public shop"]
    end

    subgraph Order["order-service :8085 (schema orders)"]
        ORD_CORE["Checkout / Orders"]
    end

    subgraph Shared["shared/common/data-access (Maven dependency, not a running service)"]
        DA["JdbcQueryExecutor / JdbcUpdateExecutor / PaginationExecutor\nRetryExecutor / FilterEngine (unused) / CacheCoordinator (unused)"]
    end

    UI_IAM --> P3 --> Identity
    UI_PTY --> P1 --> Party
    UI_WF --> P2 --> Workflow
    UI_PRD --> P4 --> Product
    UI_ORD --> P6 --> Order
    SH --> P5 --> Product
    SH --> P6
    SH --> P3
    Order -.->|"service JWT: reserve / release stock"| Product
    Order -.->|"caller's JWT: own sellers"| Party
    Product -.->|"active sellers"| Party

    Party -.->|"unauthenticated HTTP\n/api/v1/users/detail"| Identity
    Workflow -.->|"unauthenticated HTTP\nSYSTEM_TASK dispatch\n(only PARTY_SERVICE, IDENTITY_SERVICE configured)"| Party
    Workflow -.-> Identity

    Identity --> DA
    Party --> DA
    Workflow --> DA

    Identity -.->|"Postgres: schema identity"| DB[(PostgreSQL\nDB: ecommerce)]
    Party -.->|"Postgres: schema party_mgmt"| DB
    Workflow -.->|"Postgres: schema workflow"| DB
```

**No API gateway, message broker, or distributed cache exists in this system.** Browser → service calls go through a dev-only Vite proxy; service → service calls are plain `RestTemplate`/`HttpClient` HTTP carrying a short-lived service JWT. Treat this as the current, not aspirational, state — see ADR-0004/ADR-0005 and `GAPS_AND_IMPROVEMENTS.md`.

## 2. Service Directory

| Service | Port | Schema | Purpose | Depends on |
|---|---|---|---|---|
| identity-service | 8081 | `identity` | AuthN/AuthZ, users, roles, permissions, sessions, audit | `data-access` only |
| party-service | 8082 | `party_mgmt` | Real-world participants, business roles, relationships, addresses, contacts | `data-access`; HTTP → identity-service |
| workflow-service | 8083 | `workflow` | Generic state-machine/process engine | `data-access`; HTTP → party-service, identity-service (registry only covers these two) |
| product-service | 8084 | `product` | Products, categories, pictures, stock, and the public shop catalogue | `data-access`; HTTP → party-service |
| order-service | 8085 | `orders` | Checkout and orders | `data-access`; HTTP → product-service, party-service |
| shared/common/data-access | n/a | n/a | JDBC execution library (no entities, no DataSource ownership) | none — pure library |
| shared/common/web | n/a | n/a | Response envelopes, correlation filter, base exception handler, Jackson setup | `data-access` |
| frontend | 4200 | n/a | Back office | all services via dev proxy |
| frontend/projects/shop | 4300 | n/a | Customer shop | identity-, product- and order-service via dev proxy |

## 3. Cross-Cutting Architecture (true of all backend services)

- **Persistence**: no JPA/Hibernate anywhere (ADR-0002). Plain POJO domain objects, hand-written SQL, `BIGSERIAL` surrogate PKs + `reference_id` business keys, `version BIGINT` optimistic locking on every mutable table.
- **API style**: 100% POST, uniform `ApiResponse<T>`/`PageDto<T>` envelopes (ADR-0003).
- **Error handling**: one `@RestControllerAdvice` per service mapping a small domain-exception hierarchy to specific HTTP codes; generic DB/unexpected errors sanitized to a non-leaky 500.
- **Observability**: SLF4J + MDC correlation/execution IDs via the shared `CorrelationIdFilter`; Spring Actuator `health`/`metrics`/`prometheus`.
- **Migrations**: Flyway, one schema per service, `baseline-on-migrate: true`. See [`docs/database/schema-overview.md`](../database/schema-overview.md) for the consolidated table structure and documented cross-service drift.
- **Dependency injection**: all services wire business beans in `src/main/resources/context.xml` (setter injection); component scanning is used for filters and a few infrastructure beans.

## 4. Security Model (as built, not as documented)

| Layer | What exists | What's missing |
|---|---|---|
| User authentication | HS256 JWT (15 min access / 7 day rotating refresh), BCrypt(12), brute-force lockout, reuse-detected refresh revocation — all in identity-service | MFA, SSO/OIDC are explicitly deferred (see identity-service `docs/extension-points.md`) |
| Authorization | `@PreAuthorize` in identity-service. In the other services `@RequiresPermission` on every endpoint, and people who are not staff reach only their own parties and products | Permissions are read from the token, so a change takes effect at the next sign-in or refresh (15 minutes at most) |
| Service-to-service | 60-second service JWT minted by each service's `ServiceTokenIssuer` | mTLS; per-service secrets (all share one HS256 secret) |
| Transport | Plain HTTP in dev config | No TLS configuration anywhere in this repo |
| Secrets | `DB_URL`, `DB_USER`, `DB_PASSWORD` and `JWT_SECRET` environment variables, with development defaults committed in `application.yml` | A secrets manager, and removal of the committed defaults |
| SSRF hardening | workflow-service's `RestTaskExecutor` rejects arbitrary external URLs and requires an allow-listed service code (`WorkflowValidator.ALLOWED_SERVICES`) | The allow-list (9 services) is ahead of the configured registry (2 services) — see ADR-0006 |

## 5. Data Flow Example — Party Onboarding

A party is created in `DRAFT`. A `PARTNER_ONBOARDING` (v2) instance drives `BASIC_DETAILS → BUSINESS_DETAILS → VALIDATE_PARTNER → BANK_DETAILS → COMPLIANCE_REVIEW → REFRESH_PARTY → ACTIVATE_PARTY → END_SUCCESS`. `VALIDATE_PARTNER` and `REFRESH_PARTY` read the party from party-service; `ACTIVATE_PARTY` sets its `status_code` to `ACTIVE` using the freshly read version. A reviewer can send the instance to `CORRECTION_REQUIRED` instead of approving.

## 6. Frontend Architecture

Angular 21, standalone components, signals, functional HTTP interceptors (JWT attach + mutex-protected 401-refresh), lazy-loaded feature routes. Design system is hand-rolled SCSS (no Tailwind) shared across all feature areas. `features/identity` (users/roles/permissions/sessions/audit/settings), `features/parties`, and `features/workflow` are real, working, API-wired modules. `features/products|orders|payments|campaigns|reporting` are scaffolds (~550 lines each, mostly `ng generate` boilerplate) with no confirmed backend wiring — do not assume they work when planning dependent features.

## 7. Where to Look Next

- Full requirements: [`docs/requirements.md`](../requirements.md)
- Consolidated table structure + documented drift: [`docs/database/schema-overview.md`](../database/schema-overview.md)
- Gaps and prioritized improvements: [`docs/GAPS_AND_IMPROVEMENTS.md`](../GAPS_AND_IMPROVEMENTS.md)
- Decision rationale: [`docs/adr/README.md`](../adr/README.md)
- Agent/contributor orientation: [`AGENTS.md`](../../AGENTS.md)

### Service-Specific Documentation

- **identity-service** keeps its documentation in the module, [`services/identity-service/docs/`](../../services/identity-service/docs/README.md): [architecture](../../services/identity-service/docs/architecture.md), [security](../../services/identity-service/docs/security.md), [configuration](../../services/identity-service/docs/configuration.md), [testing](../../services/identity-service/docs/testing.md).
- **party-service**: [architecture](party-service-architecture.md), [schema](../database/party-schema.md).
- **workflow-service**: [OpenAPI spec](../../services/workflow-service/docs/workflow-service-openapi.yaml), [definition format](../../services/workflow-service/docs/VALID_DOCUMENTS.md).

## Activity across services

Every service answers `POST /api/v1/<service>/activity/search` (identity-service: `/api/v1/activity/search`) with the same shape, `Activity` in `shared/common/web`. A service only writes the query that selects its activities (`ActivityQueries`); `ActivityReader` filters and pages it. All need `ACTIVITY_READ`, which only `PLATFORM_ADMIN` has.

There is no central log. The back office asks all services and merges the answers by time, so a service that is down leaves a gap that the page names. Paging uses the time and key of the last entry, not page numbers, because new entries keep arriving.

Who did something always comes from the verified token (`Caller`), never from the request. workflow-service ignores the `actor` field of its requests for that reason.
