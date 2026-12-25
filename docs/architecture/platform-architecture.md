# Platform Architecture

This is the root, cross-service architecture document. Per-service detail already exists at [`party-service-architecture.md`](party-service-architecture.md), [`workflow-service-architecture.md`](workflow-service-architecture.md), and inside `services/identity-service/docs/architecture.md` (identity-service's architecture doc lives in-module, not at root — see `GAPS_AND_IMPROVEMENTS.md` for why that asymmetry is worth fixing). This document ties the three services, the shared library, and the frontend together and states what's true platform-wide. Rationale for the big decisions referenced below lives in [`docs/adr/README.md`](../adr/README.md).

## 1. System Overview

```mermaid
flowchart TD
    subgraph Client["Angular 21 SPA (port 4200)"]
        UI_IAM["Identity Admin UI\n/users /roles /permissions /sessions /audit-logs"]
        UI_PTY["Party Admin UI\n/parties/*"]
        UI_WF["Workflow Admin UI\n/workflow/*"]
        UI_STUB["Product / Order / Payment / Campaign / Reporting UI\n(scaffold only, no live wiring)"]
    end

    subgraph Proxy["Vite dev proxy (frontend/proxy.conf.json) — no gateway in prod"]
        P1["/api/v1/party/** -> 8082"]
        P2["/api/v1/workflow/** -> 8083"]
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

    subgraph Shared["shared/common/data-access (Maven dependency, not a running service)"]
        DA["JdbcQueryExecutor / JdbcUpdateExecutor / PaginationExecutor\nRetryExecutor / FilterEngine (unused) / CacheCoordinator (unused)"]
    end

    UI_IAM --> P3 --> Identity
    UI_PTY --> P1 --> Party
    UI_WF --> P2 --> Workflow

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

**No API gateway, message broker, or distributed cache exists in this system.** Browser → service calls go through a dev-only Vite proxy; service → service calls are plain `RestTemplate`/`HttpClient` HTTP with no auth header. Treat this as the current, not aspirational, state — see ADR-0004/ADR-0005 and `GAPS_AND_IMPROVEMENTS.md`.

## 2. Service Directory

| Service | Port | Schema | Purpose | Depends on |
|---|---|---|---|---|
| identity-service | 8081 | `identity` | AuthN/AuthZ, users, roles, permissions, sessions, audit | `data-access` only |
| party-service | 8082 | `party_mgmt` | Real-world participants, business roles, relationships, addresses, contacts | `data-access`; HTTP → identity-service |
| workflow-service | 8083 | `workflow` | Generic state-machine/process engine | `data-access`; HTTP → party-service, identity-service (registry only covers these two) |
| shared/common/data-access | n/a | n/a | JDBC execution library (no entities, no DataSource ownership) | none — pure library |
| frontend | 4200 | n/a | Angular 21 SPA | all three services via dev proxy |

## 3. Cross-Cutting Architecture (true of all three backend services)

- **Persistence**: no JPA/Hibernate anywhere (ADR-0002). Plain POJO domain objects, hand-written SQL, `BIGSERIAL` surrogate PKs + `reference_id` business keys, `version BIGINT` optimistic locking on every mutable table.
- **API style**: 100% POST, uniform `ApiResponse<T>`/`PageDto<T>` envelopes (ADR-0003).
- **Error handling**: one `@RestControllerAdvice` per service mapping a small domain-exception hierarchy to specific HTTP codes; generic DB/unexpected errors sanitized to a non-leaky 500.
- **Observability**: SLF4J + MDC correlation/execution IDs via a per-service `CorrelationIdFilter`; Spring Actuator `health`/`metrics`/`prometheus`.
- **Migrations**: Flyway, one schema per service, `baseline-on-migrate: true`. See [`docs/database/schema-overview.md`](../database/schema-overview.md) for the consolidated table structure and documented cross-service drift.
- **Dependency injection is inconsistent across services, not a convention** — identity-service and party-service wire most beans via `src/main/resources/context.xml` (XML, setter injection); workflow-service, despite its own docs claiming the same, actually uses plain Spring annotation scanning with no `context.xml` at all. Don't assume one service's wiring style when editing another.

## 4. Security Model (as built, not as documented)

| Layer | What exists | What's missing |
|---|---|---|
| User authentication | HS256 JWT (15 min access / 7 day rotating refresh), BCrypt(12), brute-force lockout, reuse-detected refresh revocation — all in identity-service | MFA, SSO/OIDC are explicitly deferred (see identity-service `docs/extension-points.md`) |
| Authorization | Spring Method Security (`@PreAuthorize`) in identity-service only | party-service and workflow-service have **zero** authN/authZ of their own |
| Service-to-service | None | No shared secret, mTLS, or JWT validation between services — anything that can reach 8082/8083 directly has unrestricted access |
| Transport | Plain HTTP in dev config | No TLS configuration anywhere in this repo |
| Secrets | Hardcoded dev DB credentials (`postgres`/`Anish`) in every service's `application.yml`; identity-service's JWT secret duplicated in both `application.yml` and `context.xml` | No externalized secrets management (Vault, env-var injection verified to actually work) |
| SSRF hardening | workflow-service's `RestTaskExecutor` rejects arbitrary external URLs and requires an allow-listed service code (`WorkflowValidator.ALLOWED_SERVICES`) | The allow-list (9 services) is ahead of the configured registry (2 services) — see ADR-0006 |

## 5. Data Flow Example — Party Onboarding (intended vs. actual today)

**Intended** (per `docs/architecture/party-service-architecture.md` §5 and workflow-service's `PARTNER_ONBOARDING` seed definition): a Party is created in `DRAFT`; a workflow instance drives it through `BASIC_DETAILS → BUSINESS_DETAILS → VALIDATE_PARTNER (system task calling PARTNER_SERVICE) → BANK_DETAILS → COMPLIANCE_REVIEW → END_SUCCESS`, updating `party.status_code`/`kyc_status` as it progresses.

**Actual today**: the workflow definition exists and is seeded (`V9__seed_partner_onboarding_definition.sql`), but `PARTNER_SERVICE` has no configured base URL in workflow-service's `application.yml` — any instance reaching `VALIDATE_PARTNER` fails at HTTP dispatch (falls back to `localhost:8080`, which nothing listens on). Additionally, no code in either service writes the workflow's outcome back into `party_mgmt.party.status_code`/`kyc_status` — the two services' state models are not wired together yet, despite both documenting the same six-state lifecycle independently. Closing this loop (configuring the service registry + writing the callback) is the single most impactful functional gap; see `GAPS_AND_IMPROVEMENTS.md` §Functional Gaps.

## 6. Frontend Architecture

Angular 21, standalone components, signals, functional HTTP interceptors (JWT attach + mutex-protected 401-refresh), lazy-loaded feature routes. Design system is hand-rolled SCSS (no Tailwind) shared across all feature areas. `features/identity` (users/roles/permissions/sessions/audit/settings), `features/parties`, and `features/workflow` are real, working, API-wired modules. `features/products|orders|payments|campaigns|reporting` are scaffolds (~550 lines each, mostly `ng generate` boilerplate) with no confirmed backend wiring — do not assume they work when planning dependent features.

## 7. Where to Look Next

- Full requirements: [`docs/requirements.md`](../requirements.md)
- Consolidated table structure + documented drift: [`docs/database/schema-overview.md`](../database/schema-overview.md)
- Gaps and prioritized improvements: [`docs/GAPS_AND_IMPROVEMENTS.md`](../GAPS_AND_IMPROVEMENTS.md)
- Decision rationale: [`docs/adr/README.md`](../adr/README.md)
- Agent/contributor orientation: [`AGENTS.md`](../../AGENTS.md)
