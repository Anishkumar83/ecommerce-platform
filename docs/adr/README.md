# Architecture Decision Records — Platform Level

These ADRs cover decisions that span the whole platform (service boundaries, API style, persistence, auth, versioning). They are inferred from the as-built system by cross-referencing each service's source code, migrations, and existing docs — no prior ADR log existed at this scope.

For decisions internal to the shared JDBC library, see the separate series at [`shared/common/data-access/docs/adr/`](../../shared/common/data-access/docs/adr/) (ADR-001 "data access boundary" through ADR-010 "no domain repositories"). Those are not repeated here except by reference.

---

## ADR-0001 — Decompose by bounded context: Identity, Party, Workflow

**Status**: Accepted (implemented)

**Context**: The platform needs to support multiple actor types (customers, sellers, partners, creators, influencers) with authentication, business-role management, and multi-step onboarding processes, without those concerns bleeding into each other.

**Decision**: Split into three independently-deployable Spring Boot services, each owning one schema:
- **identity-service** (port 8081, schema `identity`) — "who is logging in": credentials, JWT, RBAC, sessions.
- **party-service** (port 8082, schema `party_mgmt`) — "what real-world entity they are": Person/Entity records, business roles, relationships, addresses, contacts.
- **workflow-service** (port 8083, schema `workflow`) — "how a multi-step process executes": a generic, reusable state-machine engine, not specific to any one domain.

**Consequences**: Clean separation of concerns and independent scaling/deployment. Cost: every cross-service read requires an HTTP round-trip (no joins across schemas), and — as built today — those calls are unauthenticated (see ADR-0004 and the gap doc). The boundary is occasionally violated in practice: identity-service's demo seeder (`IdentityDemoSeeder`) seeds business-role permission codes (`PARTY_*`, `PRODUCT_*`, `ORDER_*`, `CAMPAIGN_*`) that conceptually belong to other services' domains — worth revisiting if a fourth service (e.g. a product/catalog service) is added.

## ADR-0002 — No ORM; hand-written SQL over a shared JDBC execution library

**Status**: Accepted (implemented), **adoption incomplete**

**Context**: Spring Data JPA/Hibernate is the default choice for Spring services, but implicit lazy loading, N+1 queries, and opaque generated SQL were judged unacceptable for a system whose cross-cutting concerns (audit diffing, optimistic locking, pagination, retry) need precise control over every statement.

**Decision**: No `spring-boot-starter-data-jpa` in any service. Domain objects are plain Lombok POJOs. All persistence goes through hand-written SQL in `*RepositoryImpl` classes, executed via the shared `com.ecommerce.platform:data-access` library's `JdbcQueryExecutor`/`JdbcUpdateExecutor`/`PaginationExecutor`, which also provides retry policy, dialect-aware pagination, and exception classification. See `shared/common/data-access/docs/adr/ADR-002-jdbctemplate.md` and `ADR-010-no-domain-repositories.md` for the library-level rationale.

**Consequences**: Full control over SQL and a consistent cross-cutting execution layer. **However**, the library also ships a generic `CrudExecutor`/`TableMetadata` (single-table CRUD with built-in optimistic locking), a `FilterEngine` (SQL-injection-safe dynamic search), and a `CacheCoordinator` — none of which any of the three services actually use. Every service hand-duplicates the same `UPDATE ... SET version = version + 1 WHERE id = ? AND version = ?` optimistic-lock logic and ad-hoc dynamic-WHERE-clause building that the library was built to centralize. This is the single biggest "built but not reaping the benefit" gap in the codebase — see `GAPS_AND_IMPROVEMENTS.md` §Architectural Gaps.

## ADR-0003 — 100% POST-only REST APIs

**Status**: Accepted (implemented consistently)

**Context**: The team wanted a uniform idempotency/audit/correlation story across all endpoints and to avoid HTTP-verb semantics (GET caching, PUT/PATCH partial-update ambiguity) complicating a system where every mutation needs an audit trail and an optimistic-lock version check.

**Decision**: Every endpoint in identity-service, party-service, and workflow-service is `@PostMapping`, including lookups (`/detail`, `/search`, `/get`) and actions (`/status`, `/execute-action`). Non-POST verbs return HTTP 405. All responses share one `ApiResponse<T>` envelope (`code`, `data`, `executionId`, `correlationId`); paginated responses additionally use `PageDto<T>`/`PageResponse<T>`.

**Consequences**: Consistency across 50+ endpoints, easy to test ("every endpoint is a POST"), no HTTP-cache surprises. Cost: the API doesn't look RESTful to tooling that assumes verb semantics (e.g. standard OpenAPI tooling, browser caching, some API gateways) — anyone integrating needs to read this ADR, not assume REST conventions. One inconsistency found: identity-service's CORS configuration (`SecurityConfig.corsConfigurationSource()`) allows `GET, PUT, DELETE, PATCH, OPTIONS` in addition to `POST` — a preflight-only misconfiguration, not an actual route exposure, but it should be tightened to match the POST-only invariant.

## ADR-0004 — JWT-based stateless authentication, owned exclusively by identity-service

**Status**: Accepted (implemented), **scope gap**

**Context**: Need stateless, horizontally-scalable authentication without server-side session storage for every request.

**Decision**: identity-service issues HS256 JWTs (15-min access / 7-day rotating refresh) carrying `sub`, `userReferenceId`, `roles`, `permissions`. `JwtAuthenticationFilter` derives the full `Authentication` from token claims alone — no DB round-trip per request. party-service and workflow-service have **no authentication of their own** by design; they're meant to sit behind a trust boundary (gateway/proxy) that identity-service's tokens have already cleared.

**Consequences**: Fast, stateless, horizontally scalable. **Unaddressed consequence**: no such gateway/trust-boundary exists yet in this repo. Anything that can reach port 8082 or 8083 directly has full, unauthenticated access to party and workflow data — there is no service-to-service auth (not even a shared API key) between these services and identity-service's issued tokens aren't validated by them at all. This is flagged as the top architectural risk in `GAPS_AND_IMPROVEMENTS.md`. A secondary consequence: revoking a session only blocks token *refresh* — an already-issued 15-minute access token for a just-locked/suspended user remains valid until natural expiry, which is an accepted tradeoff given the short window but should be stated explicitly rather than left implicit.

## ADR-0005 — Schema-per-service, zero cross-schema foreign keys

**Status**: Accepted (implemented)

**Context**: Each service must be independently deployable and its schema independently migratable; a cross-schema FK would couple migration ordering and deployment sequencing across services.

**Decision**: Each service owns one PostgreSQL schema (`identity`, `party_mgmt`, `workflow`) in the same `ecommerce` database. Cross-service references are stored as plain value columns (e.g. `party_mgmt.party_user.user_id`/`user_reference_id` referencing an identity-service user) with **no FK constraint**, and resolved at runtime via direct HTTP calls (e.g. `IdentityClientImpl` in party-service calling identity-service's `/api/v1/users/detail`).

**Consequences**: True deployment independence; a service can be migrated or taken down without blocking another's schema changes. Cost: referential integrity across services is application-enforced only, and as built today, failure is handled by a resilience shortcut rather than a hard failure — `IdentityClientImpl.getUserByReferenceId` synthesizes a fake `IdentityUserSummary` if identity-service is unreachable and the reference ID looks plausible (`starts with "USR"`), rather than failing the request. This is a deliberate availability-over-consistency tradeoff that should be revisited if party-service data is ever used for anything compliance-sensitive while identity-service is degraded.

## ADR-0006 — Generic, configuration-driven Workflow Service decoupled from domain services

**Status**: Accepted (implemented)

**Context**: Multiple domains need multi-step, stateful processes with human review, retries, and branching (party onboarding, KYC, partner verification, product approval, payment disbursement) — building a bespoke state machine per domain would duplicate the same retry/audit/branching logic repeatedly.

**Decision**: Build one generic, hand-rolled workflow engine (no Flowable/Camunda) in workflow-service. Definitions are versioned JSONB configuration; instances bind to any `(business_type, business_reference_id)` pair. party-service's own `status_code`/`kyc_status`/`workflow_step` fields are therefore just *state*, not an FSM implementation — the actual transition logic and enforcement lives in workflow-service, not in party-service.

**Consequences**: One engine serves every domain; new workflows are configuration, not code. Cost, as built today: the generic engine's service allow-list (`WorkflowValidator.ALLOWED_SERVICES`, 9 entries) is far ahead of its actually-configured service registry (`application.yml`, 2 entries: `PARTY_SERVICE`, `IDENTITY_SERVICE`) — a workflow definition can pass design-time validation while being guaranteed to fail at runtime (the seeded `PARTNER_ONBOARDING` definition is a live example, since it targets the unconfigured `PARTNER_SERVICE`). party-service's own architecture doc also still describes `/api/v1/party/workflow/action` and `/status` endpoints as if they live in party-service — they don't; this ADR exists partly to correct that documentation drift going forward.

## ADR-0008 — Service-to-service JWT authentication

**Status**: Accepted (implemented)

**Context**: Per ADR-0004, party-service and workflow-service had no authentication of their own — anything that could reach port 8082/8083 directly had full access, and there was no way for one service to authenticate an outbound call to another.

**Decision**: Reuse identity-service's existing HS256 JWT infrastructure platform-wide instead of introducing a separate mechanism (mTLS, API gateway, OAuth2 client-credentials). Each service gained a `JwtValidator` (validates signature + expiry) gating every inbound request except `/actuator/**`, and a `ServiceTokenIssuer` (mints a 60-second token with `svc=true`, `roles=[PLATFORM_ADMIN]`) for its own outbound calls. Frontend requests pass through unchanged, since the Angular `authInterceptor` already attaches a user JWT to every call regardless of target service. The signing key is one logical value (`jwt.secret`, overridable via the `JWT_SECRET` env var) resolved consistently in every service rather than duplicated as independent literals.

**Consequences**: Closes the unauthenticated-access gap with no new infrastructure and no change to the frontend. Residual gap: there is no mTLS/network-level isolation between services. **Update**: the other gap named here originally, that any validly-signed token passed, is closed. Every endpoint now declares its permission with `@RequiresPermission`, and callers who are not staff reach only their own parties and products.

## ADR-0009 — Workflow engine design modeled on Amazon States Language (ASL)

**Status**: Accepted (implemented)

**Context**: workflow-service's JSON workflow-definition schema needed a well-understood, proven shape for declarative state machines — states, transitions, retries, failure routing, parallel branches — rather than inventing semantics from scratch.

**Decision**: The schema is deliberately modeled on AWS Step Functions' Amazon States Language. The mapping:

| ASL concept | workflow-service equivalent |
|---|---|
| `States` map, each with a `Type` | `states[]`, each with `stateType` (`INPUT`, `SYSTEM_TASK`≈Task, `DECISION`≈Choice, `FORK`/`JOIN`≈Parallel, `WAIT`≈Wait, `TERMINAL_SUCCESS`/`TERMINAL_REJECT`≈Succeed/Fail) |
| `Resource` (Lambda ARN / service integration) | `execution.serviceCode` + `operationCode` + `endpoint` — a registered internal service + REST endpoint instead of an ARN (workflow-service calls real services over HTTP, not Lambda) |
| `Next` / `Choices` | `transitions[]` with `toState` + `actionCode`/`condition` |
| `Retry` (`IntervalSeconds`, `MaxAttempts`, `BackoffRate`) | `retryPolicy` (`initialIntervalMs`, `maxAttempts`, `multiplier`, `maxIntervalMs`, `strategy`) |
| `Catch` (error → fallback state) | `failurePolicy` (`businessFailure`/`technicalFailure`/`retryExhausted` → destination state) |
| `Parallel` branches | `FORK`/`JOIN` with `joinStrategy` (`ALL`/`ANY`/`N_OF_M`) |

The engine itself (`WorkflowEngineImpl`, `WorkflowValidator`) knows nothing about any specific business domain — it only interprets states, transitions, retries, and failure routing, exactly as Step Functions knows nothing about what a given Lambda does. This is the same rationale AWS uses for running Step Functions as a service separate from the compute it orchestrates (see ADR-0001's note on service decomposition).

**Consequences**: New workflow capabilities should be designed by asking "what's the ASL equivalent" first (e.g. a future `MAP` state for iterating over a collection would mirror ASL's `Map` state) rather than inventing new ad hoc JSON shapes — keeps the schema coherent and lets anyone already familiar with Step Functions ramp up on this engine quickly. Deliberate divergences from literal ASL (REST `Resource` instead of ARNs, `HUMAN_REVIEW` as a first-class state type ASL has no equivalent for) should stay documented, not silently drift. `services/workflow-service/docs/VALID_DOCUMENTS.md` (the engine's own "definitive specification") does not yet mention this lineage or mapping — see `docs/GAPS_AND_IMPROVEMENTS.md` D9.

## ADR-0007 — Monorepo, single Maven reactor, lockstep SNAPSHOT versioning

**Status**: Accepted (implemented)

**Context**: Three services plus one shared library need to build and version together during active development, without the overhead of publishing/consuming the shared library from an artifact repository.

**Decision**: One root `pom.xml` (packaging `pom`) declares all four Java modules (`shared/common/data-access`, `services/identity-service`, `services/party-service`, `services/workflow-service`) at a single version (`1.0.0-SNAPSHOT`). The shared library is built as part of the same reactor and consumed via `${project.version}` — it has never been independently released.

**Consequences**: Simple local dev loop (`./mvnw install` builds everything in the right order), no artifact-repository dependency. Cost: there is no way to run two services against different versions of the shared library, and no CI/release pipeline for the library alone exists — if/when the services need independently-versioned deploys, this decision will need revisiting (e.g. splitting the shared library into its own repo/artifact, or adopting a BOM + semantic-versioned releases).

## ADR-0010 — Product pictures are read with GET

**Status**: Accepted (implemented)

**Context**: Every endpoint is `POST` (ADR-0003). Browsers load `<img>` with `GET` and cache nothing that comes from `POST`, so a shop page would download each picture again on every visit.

**Decision**: `GET /api/v1/shop/images/{reference}` in product-service is the only exception. It needs no sign-in, returns the bytes instead of the `ApiResponse` envelope, and may be cached for a year, because a picture never changes under the same reference. Pictures are stored in PostgreSQL, so there is no extra system to run or back up.

**Consequences**: A picture can be opened by anybody who has its address, also while the product is a draft. The reference carries 128 random bits, so it cannot be guessed. A removed picture can stay in browser caches. When pictures outgrow the database, only `ProductImageRepositoryImpl` has to change.
