# Platform Database — Consolidated Table Structure

One PostgreSQL database (`ecommerce`), three schemas, one per service, zero cross-schema foreign keys (ADR-0005). This document is the cross-service index; full column-level data dictionaries already exist per service:

- Identity: no standalone data-dictionary doc exists yet (table list below is sourced directly from migrations/domain classes — see `GAPS_AND_IMPROVEMENTS.md`). Architecture context: `services/identity-service/docs/architecture.md`.
- Party: [`party-schema.md`](party-schema.md) (full dictionary), [`SQL_CHANGELOG.md`](SQL_CHANGELOG.md) (migration history — **stops at V12; V13 undocumented, see §3 below**).
- Workflow: [`workflow-schema.md`](workflow-schema.md) (full dictionary), [`SQL_CHANGELOG.md`](SQL_CHANGELOG.md) (migration history — **stops at V7; V8 and V9 undocumented, see §3 below**).

## 1. Schema: `identity` (11 tables, V1–V14)

| Table | Purpose | PK | FK | Has `version`? |
|---|---|---|---|---|
| `iam_user` | Account credentials, status, lockout state | `id` | — | Yes |
| `iam_role` | Named roles (`PLATFORM_ADMIN`, etc.) | `id` | — | Yes |
| `iam_user_role` | User ↔ role assignment | `id` | `user_id→iam_user`(CASCADE), `role_id→iam_role`(RESTRICT) | Yes |
| `iam_permission` | `resource_code` + `operation_code` pairs | `id` | — | Yes |
| `iam_role_permission` | Role ↔ permission assignment | `id` | `role_id→iam_role`(CASCADE), `permission_id→iam_permission`(RESTRICT) | Yes |
| `iam_refresh_token` | Hashed refresh tokens, rotation/revocation state | `id` | `user_id→iam_user`(CASCADE) | No (append-only-ish; revocation is an UPDATE) |
| `iam_login_attempt` | Append-only login attempt log | `id` | `user_id→iam_user`(SET NULL) | No |
| `iam_auth_audit` | Append-only auth event audit (JSONB metadata) | `id` | `user_id→iam_user`(SET NULL) | No |
| `iam_password_history` | Last-5-passwords check | `id` | `user_id→iam_user`(CASCADE) | No |
| `iam_password_reset` | Password-reset tokens | `id` | `user_id→iam_user`(CASCADE) | No |
| `iam_user_session` | Active session tracking per device | `id` | `user_id→iam_user`(CASCADE) | Yes |

`active_code` check constraint here is **`('ACTV','INAC','INACTV')`** since `V13`; party/workflow accept only `('ACTV','INACTV')` (see §4). `created_by` on `iam_user` etc. is **`BIGINT`**, not `VARCHAR`, unlike party/workflow. `V12__seed_admin_user.sql` (seeds the bootstrap `admin` account) exists but is not mentioned in identity-service's own `docs/implementation-status.md`, which still says "11 migrations, V1–V11."

## 2. Schema: `party_mgmt` (7 tables, V1–V13)

| Table | Purpose | PK | FK | Has `version`? |
|---|---|---|---|---|
| `party` | Person/Entity participant record + lifecycle/KYC state | `id` | — | Yes |
| `party_role` | Business role held by a party (`CUSTOMER`/`SELLER`/`PARTNER`/`CREATOR`/`INFLUENCER`, **+`PLATFORM` since V13**) | `id` | `party_id→party`(CASCADE) | Yes |
| `party_user` | Identity-service user ↔ party delegation (no cross-schema FK) | `id` | `party_id→party`(CASCADE) | Yes |
| `party_relation` | Directed, role-aware relationship between two parties | `id` | `from_party_id→party`(CASCADE), `to_party_id→party`(CASCADE) | Yes |
| `party_address` | Physical/billing/shipping address | `id` | `party_id→party`(CASCADE) | Yes |
| `party_contact` | Email/mobile/phone contact | `id` | `party_id→party`(CASCADE) | Yes |
| `party_audit` | Append-only JSONB diff audit trail | `id` | `party_id→party`(SET NULL) | No |

Full dictionary: [`party-schema.md`](party-schema.md). **Gap**: that doc and `SQL_CHANGELOG.md` both list only 5 `party_role.role_code` values and stop at V12 — migration `V13__add_platform_role_code.sql` adds `'PLATFORM'` to the check constraint (backing the undocumented `PartyNetworkController` ecosystem-onboarding feature) and is not reflected in either doc.

## 3. Schema: `workflow` (4 tables, V1–V9)

| Table | Purpose | PK | FK | Has `version`? |
|---|---|---|---|---|
| `workflow_definition` | Versioned, JSONB-configured process definition | `id` | — | No (uses its own `version` business column, not optimistic-lock semantics) |
| `workflow_instance` | Runtime execution bound to a business entity | `id` | `workflow_definition_id→workflow_definition`(RESTRICT) | Yes |
| `workflow_instance_data` | Per-state saved form/payload data (pause/resume) | `id` | `workflow_instance_id→workflow_instance`(RESTRICT) | Yes |
| `workflow_instance_audit` | Append-only transition/task-execution ledger | `id` | `workflow_instance_id→workflow_instance`(RESTRICT, no cascade) | No |

Full dictionary: [`workflow-schema.md`](workflow-schema.md). **Gap**: that doc and `SQL_CHANGELOG.md` stop at V7. Two later migrations are undocumented:
- `V8__add_workflow_instance_active_unique_index.sql` — partial unique index enforcing one active instance per `(workflow_code, business_reference_id)`, load-bearing for idempotent-start semantics (covered by `WorkflowInstanceServiceTest`'s concurrent-race test).
- `V9__seed_partner_onboarding_definition.sql` — seeds the canonical `PARTNER_ONBOARDING` definition (currently non-functional at runtime; see `platform-architecture.md` §5).

## 3a. Schema: `product` (15 tables, V8)

| Table | Purpose | Key | Foreign keys | Versioned |
|---|---|---|---|---|
| `category` | Product groups in shop order, two levels | `id` | `parent_id→category` | Yes |
| `attribute` | Kinds of product details, such as fabric | `id` | — | Yes |
| `attribute_option` | The choices within an attribute | `id` | `attribute_id→attribute` | Yes |
| `category_attribute` | Which details a category has | `category_id, attribute_id` | `→category`, `→attribute` | No |
| `product_attribute_option` | The options chosen for a product | `product_id, option_id` | `→product`, `→attribute_option` | No |
| `product` | One item a seller offers, with price and stock | `id` | `category_id→category` | Yes |
| `stock_movement` | Append-only stock history | `id` | `product_id→product` | No |
| `product_size` | Sizes of a product, each with its stock | `product_id, size_code` | `product_id→product` | No, guarded by the product row |
| `product_event` | Append-only history of changes | `id` | `product_id→product` | No |
| `home_section` | Parts of the shop's front page | `id` | — | Yes |
| `shop_image` | Pictures of the front page | `id` | — | No |
| `product_image` | Pictures, stored in the database | `id` | `product_id→product` | No |
| `pincode` | Master of all PIN codes | `pincode` | — | No |
| `seller_delivery` | Where a seller delivers | `id` | — | Yes |
| `seller_delivery_rule` | States and PIN codes that differ | `delivery_id, kind_code, place` | `delivery_id→seller_delivery` | No, guarded by its settings |

Full dictionary: [`product-schema.md`](product-schema.md).

## 3b. Schema: `orders` (8 tables, V5)

| Table | Purpose | Key | Foreign keys | Versioned |
|---|---|---|---|---|
| `checkout` | One press of "Place order" | `id` | — | No, guarded by its status |
| `customer_order` | What one customer bought from one seller | `id` | `checkout_id→checkout` | Yes |
| `order_line` | Products as they were when bought | `id` | `order_id→customer_order` | No |
| `customer_address` | Address book of a customer | `id` | — | Yes |
| `return_request` | Goods a customer sends back | `id` | `order_id→customer_order`, `replacement_order_id→customer_order` | Yes |
| `return_line` | Which order lines, and the new size | `return_id, order_line_id` | both | No |
| `return_event` | Append-only return history | `id` | `return_id→return_request` | No |
| `order_event` | Append-only order history | `id` | `order_id→customer_order` | No |

Full dictionary: [`order-schema.md`](order-schema.md).

## 4. Cross-Service Drift (consolidated — not a library concern, since `data-access` is intentionally column-name-agnostic; this is organic per-service drift)

| Convention | identity | party_mgmt | workflow | Risk |
|---|---|---|---|---|
| Inactive status code | `'INAC'` or `'INACTV'` | `'INACTV'` | `'INACTV'` | Low (each service checks its own constraint), but a shared library/report that assumes one value across services will silently misclassify identity records |
| `created_by` column type | `BIGINT` | `VARCHAR(100) DEFAULT 'SYSTEM'` | `VARCHAR(100) DEFAULT 'SYSTEM'` | Medium — blocks a future unified audit/reporting view across schemas without a cast/lookup |
| PK strategy | `BIGSERIAL` + `reference_id` | `BIGSERIAL` + `reference_id` | `BIGSERIAL` + `reference_id` | None — consistent |
| Soft delete | Status-code transition only (`DELETED`/`DISABLED` style), no `deleted_at`/`is_deleted` column anywhere | same | same | None — consistent, just worth stating explicitly since it's easy to assume a soft-delete column exists |
| Optimistic locking | `version BIGINT`, manual increment | same | same (on instance/data tables) | None — consistent |

## 5. Recommendation

If/when a 4th service or a reporting/analytics layer needs to read across schemas, normalize `created_by` type and the inactive-status literal first — both are cheap, additive migrations (a new column + backfill, or a `CHECK` constraint change) versus a breaking one. Track both in `GAPS_AND_IMPROVEMENTS.md` §Architectural Gaps rather than fixing silently, since any consumer currently hardcoding `'INAC'` or `'INACTV'` per service would need to be found first.
