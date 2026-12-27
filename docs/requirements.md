# Platform Requirements

This document captures the requirements the platform actually implements today (reverse-derived from code + existing service docs, cross-checked by direct source inspection), plus the non-functional requirements implied by its architecture. It is the baseline for planning new work — anything not listed here, or explicitly called out as a gap in [`GAPS_AND_IMPROVEMENTS.md`](GAPS_AND_IMPROVEMENTS.md), should be treated as *not yet built*, not as an oversight in this document.

## 1. Scope & Context

The platform is an enterprise e-commerce backend decomposed by bounded context: **Identity** (who is logging in), **Party** (what real-world entity they are and what roles they hold), and **Workflow** (how multi-step business processes like onboarding execute). A single Angular SPA consumes all three.

## 2. Actors

| Actor | Description |
|---|---|
| Platform Admin / Operator / Support | Internal staff roles seeded in identity-service (`PLATFORM_ADMIN`, `PLATFORM_OPERATOR`, `SUPPORT`) |
| Customer | End-consumer buying goods/services (a `party_role.role_code = CUSTOMER`) |
| Seller | Merchant offering products (`SELLER`) |
| Partner | Channel/business partner, logistics, white-label operator (`PARTNER`, plus `PLATFORM` role added in V13 for ecosystem onboarding) |
| Creator | Digital media/content creator (`CREATOR`) |
| Influencer | Affiliate/social marketing participant (`INFLUENCER`) |
| System/Service principal | Automated actors (seeders, workflow engine, background jobs) recorded as `SYSTEM` in audit columns |

A Party may hold several of these roles concurrently; an identity-service `iam_user` may be associated with a Party via `party_user` (`OWNER`/`ADMIN`/`MEMBER`/`CONTACT`), but the identity/party link is by reference only (no DB FK).

## 3. Functional Requirements — Identity Service

| ID | Requirement | Status |
|---|---|---|
| FR-ID-01 | Users authenticate with username/password; successful login issues a short-lived JWT access token (15 min) and a rotating refresh token (7 days) | Implemented |
| FR-ID-02 | Refresh tokens are single-use; reuse of an already-rotated/revoked token revokes all of that user's tokens and is logged as `TOKEN_REUSE_DETECTED` | Implemented |
| FR-ID-03 | Accounts lock for 15 minutes after 5 consecutive failed login attempts | Implemented |
| FR-ID-04 | Passwords: 8–128 chars, must include upper/lower/digit/special char, cannot repeat any of the last 5 password hashes used by that account | Implemented |
| FR-ID-05 | Forgot-password flow issues a 15-minute single-use reset token; reset enforces the same password policy and history check | Implemented |
| FR-ID-06 | Users can be created, searched, and have their status transitioned (optimistic-locked) by an authorized operator | Implemented |
| FR-ID-07 | Roles and permissions are managed independently and assigned to users (RBAC); permissions are `resource_code` + `operation_code` pairs grouped under roles | Implemented |
| FR-ID-08 | Active sessions are tracked per device and can be searched/revoked by an admin or by the session owner | Implemented |
| FR-ID-09 | All authentication/authorization events are written to an immutable audit log (`iam_auth_audit`, `iam_login_attempt`) | Implemented (storage only — no REST API to query it; see gap doc §Audit API) |
| FR-ID-10 | All endpoints are POST-only and require no verb other than POST; non-POST verbs return 405 | Implemented |

## 4. Functional Requirements — Party Service

| ID | Requirement | Status |
|---|---|---|
| FR-PTY-01 | A Party is created as either `PERSON` or `ENTITY` with a display name and optional legal name | Implemented |
| FR-PTY-02 | A Party's lifecycle moves through `DRAFT → KYC_PENDING → VERIFIED → ACTIVE → SUSPENDED/TERMINATED`, tracked via `status_code`, `kyc_status`, `workflow_step` | Implemented as data fields; **the FSM enforcement itself lives in workflow-service, not here** — see ADR-0006 |
| FR-PTY-03 | A Party can hold one or more of `CUSTOMER`, `SELLER`, `PARTNER`, `CREATOR`, `INFLUENCER` roles concurrently, assigned/revoked independently | Implemented |
| FR-PTY-04 | A Party can be associated with an ecosystem via a `PLATFORM` role for hierarchical/partner onboarding (`parentPartnerReferenceId`) | Implemented (V13, `PartyNetworkController`) — **undocumented in architecture/schema docs prior to this update** |
| FR-PTY-05 | A Party can hold multiple addresses (`RESIDENTIAL`/`BUSINESS`/`BILLING`/`SHIPPING`/`REGISTERED`) and contacts (`EMAIL`/`MOBILE`/`PHONE`), each with a primary flag; contacts additionally track verification state | Implemented |
| FR-PTY-06 | Directed, role-aware relationships between two Parties (e.g. owns, manages, partners-with) with an effective date range and arbitrary JSONB metadata | Implemented, including pre-flight dry-run validation (`/relation/validate`) |
| FR-PTY-07 | An identity-service user can be delegated authority over a Party (`OWNER`/`ADMIN`/`MEMBER`/`CONTACT`) without a cross-service DB foreign key | Implemented |
| FR-PTY-08 | Every mutation produces an append-only audit record with before/after JSONB diffs, correlation ID, and actor | Implemented |
| FR-PTY-09 | Party, role, relation, address, and contact data is searchable with pagination and filters; aggregate KPI stats are available | Implemented |

## 5. Functional Requirements — Workflow Service

| ID | Requirement | Status |
|---|---|---|
| FR-WF-01 | Workflow definitions are authored as a versioned, JSONB-configured state graph (states, transitions, actions, retry/failure policy) and move through `DRAFT → VALIDATED → PUBLISHED → ACTIVE → INACTIVE → RETIRED` | Implemented |
| FR-WF-02 | A published definition can be started as a runtime instance bound to a business entity (`business_type` + `business_reference_id`); only one active instance per (workflow_code, business entity) is allowed | Implemented, DB-enforced (V8 partial unique index) |
| FR-WF-03 | Instances support `INITIAL`, `INPUT`, `SYSTEM_TASK`, `DECISION`, `HUMAN_REVIEW`, `WAIT`, `FORK`, `JOIN`, `TERMINAL_SUCCESS`, `TERMINAL_REJECT` state types, with SpEL-evaluated branching on `DECISION` states | Implemented — FORK/JOIN and SpEL are **not yet reflected** in `VALID_DOCUMENTS.md`, the service's own "definitive specification" |
| FR-WF-04 | `SYSTEM_TASK` states invoke a registered downstream service over HTTP with configurable retry (fixed/linear/exponential backoff + jitter), idempotency keys, and failure classification (business/validation/auth/technical/transient) | Implemented |
| FR-WF-05 | An instance can be paused (saving partial form data per state) and resumed later, by reference ID or by business key | Implemented (`/instances/resume`, `/instances/find-active` — **missing from the OpenAPI spec**) |
| FR-WF-06 | Every state transition, task execution, retry attempt, and failure is recorded in an immutable instance audit ledger with timing and sanitized request/response metadata | Implemented |
| FR-WF-07 | A workflow definition can be simulated (dry-run through branches) without creating a persisted instance | Implemented (`WorkflowSimulatorController`) |
| FR-WF-08 | Only an allow-listed set of service codes may be targeted by a `SYSTEM_TASK`; arbitrary external URLs are rejected at validation time | Implemented (`WorkflowValidator.ALLOWED_SERVICES`) — **allow-list (9 services) is far larger than the set with a configured base URL (2: `PARTY_SERVICE`, `IDENTITY_SERVICE`)**, so most allow-listed services would pass validation but fail at execution |
| FR-WF-09 | A canonical `PARTNER_ONBOARDING` definition exists out of the box (seeded, V9) | Implemented but **non-functional today** — it calls `PARTNER_SERVICE`, which has no configured base URL, so any instance reaching that system task fails at dispatch |

## 6. Functional Requirements — Frontend

| ID | Requirement | Status |
|---|---|---|
| FR-UI-01 | Authenticated SPA shell with sidebar/top-nav layout modes, light/dark/system theme, JWT-based session with silent refresh-on-401 | Implemented |
| FR-UI-02 | Full identity-service admin UI: users, roles, permissions, sessions, audit timeline, dashboard KPIs | Implemented |
| FR-UI-03 | Full party-service admin UI: dashboard, directory/search, 8-step creation wizard, detail workspace (8 tabs), relationship explorer, onboarding Kanban | Implemented |
| FR-UI-04 | Workflow designer, instance list/runtime form, and simulator UI | Implemented (substantial — `features/workflow` ~11.6k lines) |
| FR-UI-07 | Product, category and inventory UI | **Implemented** — backed by product-service |
| FR-UI-08 | Back office for orders: dashboard, list, detail, packing, shipping, cancelling | **Implemented** — backed by order-service |
| FR-UI-09 | Customer shop: browse, search, cart, create account, pay-on-delivery checkout, follow and cancel own orders | **Implemented** — `frontend/projects/shop` |
| FR-UI-10 | Subcategories and product details (fabric, pattern, fit…): staff manage them, sellers choose them, customers browse and filter by them | **Implemented** — product-service V3 |
| FR-UI-11 | Products for women, men or unisex, and sizes with their own stock, from the product form to the order | **Implemented** — product-service V4, order-service V2 |
| FR-UI-12 | Shop accounts need a confirmed email address; forgotten passwords are replaced through a link | **Implemented** — identity-service V16. Needs a mail server |
| FR-UI-13 | Returns and exchanges, from the customer's order to the seller's stock | **Implemented** — order-service V3. The seller pays money back outside the system |
| FR-UI-14 | Customers page for staff | **Implemented** |
| FR-UI-15 | Activity page: what customers and organizations did, across all services, for the platform administrator | **Implemented** |
| FR-UI-16 | Front page of the shop put together in the back office: banners with size and speed, deals, trending, occasions, categories, in any order and for a set time | **Implemented** — product-service V6 |
| FR-UI-17 | Deals: a lower price for a set time, which is also what is charged | **Implemented** — product-service V6. Set by staff, not by sellers |
| FR-UI-18 | Customers have a profile in the shop, with addresses they save, change and choose from at checkout | **Implemented** — order-service V4 |
| FR-UI-19 | The shop sells in India: prices in rupees, Indian addresses, and the PIN code fills in city and state from India Post or, when that fails, from our own master | **Implemented** — product-service V7 and V8, order-service V5 |
| FR-UI-20 | Sellers choose the states and PIN codes they deliver to; customers elsewhere are told on the product page, in the bag and at checkout, and cannot order | **Implemented** — product-service V7 |
| FR-UI-05 | Payment, campaign, and reporting UIs | **Not implemented** — scaffolded placeholders only, no live API wiring confirmed |
| FR-UI-06 | Audit-log REST consumption and an aggregated dashboard-stats endpoint | **Not implemented on the backend** — frontend already has graceful fallbacks for both (mock audit data; client-side `forkJoin` of 4 separate searches instead of one stats call), documented in `frontend/README.md` §4 "Rule 40 Compliance" |

## 7. Non-Functional Requirements

| ID | Requirement | Status |
|---|---|---|
| NFR-01 | Stateless JWT auth (HS256), BCrypt(12) password hashing | Implemented, identity-service only |
| NFR-02 | Optimistic concurrency control on all mutable records | Implemented across all three services |
| NFR-03 | Distributed traceability: every request carries/propagates a correlation ID and execution ID through logs and audit records | Implemented across all three services |
| NFR-04 | Service-to-service calls must be authenticated | **Not implemented** — see gap doc, highest-priority architectural gap |
| NFR-05 | Externalized, environment-specific configuration (no secrets in source) | **Not implemented** — DB credentials and (in identity-service) the JWT signing secret are hardcoded literals in `application.yml`/`context.xml` |
| NFR-06 | Observability: health/metrics/Prometheus endpoints exposed per service | Implemented (Actuator) |
| NFR-07 | Resilience: reads retried automatically, writes never retried unless explicitly opted in; slow queries (>1000ms) logged | Implemented via shared `data-access` library |
| NFR-08 | Consistent data-integrity conventions (status/active code pattern, audit columns, reference-ID scheme) across services | **Partially implemented** — conventions exist but have drifted (see `docs/database/schema-overview.md` §Cross-Service Drift) |
| NFR-09 | Automated test coverage for all persistence-layer SQL | **Not implemented** — all three services test repositories via mocks only; no integration test exercises real/H2 SQL against the actual schema |

## 8. Out of scope (today)

Online payments, campaigns, notifications, and any event-driven/async integration (Kafka, EventBridge) are referenced in docs and UI scaffolding as intended future scope but have no real backend implementation. Treat any request to "wire up" these areas as net-new work, not a bug fix.
