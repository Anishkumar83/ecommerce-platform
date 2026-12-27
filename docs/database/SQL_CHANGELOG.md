# Party Service — SQL Changelog

This document tracks all database schema and SQL changes made to Party Service.

Database: PostgreSQL  
Schema: `party_mgmt`  
Migration tool: Flyway  

---

## V1 — Create Party Schema

**File:** `V1__create_party_schema.sql`

### Changes
Created:
```sql
CREATE SCHEMA IF NOT EXISTS party_mgmt;
```

### Purpose
Creates the dedicated PostgreSQL schema for the Party Service to isolate platform participants from authentication (`identity`) and other business bounded contexts.

---

## V2 — Create Party Table

**File:** `V2__create_party_table.sql`

### Table
`party_mgmt.party`

### Added Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key |
| `reference_id` | VARCHAR(100) | NO | - | External business reference (`PTY...`) |
| `type_code` | VARCHAR(30) | NO | - | Party discriminator (`PERSON` or `ENTITY`) |
| `display_name` | VARCHAR(255) | NO | - | Common public or trading name |
| `legal_name` | VARCHAR(255) | YES | NULL | Official legal registration or registered name |
| `status_code` | VARCHAR(30) | NO | 'DRAFT' | Lifecycle state (`DRAFT`, `KYC_PENDING`, `VERIFIED`, `ACTIVE`, `SUSPENDED`, `TERMINATED`) |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Active indicator (`ACTV` or `INACTV`) |
| `kyc_status` | VARCHAR(30) | NO | 'PENDING' | Identity verification status (`PENDING`, `VERIFIED`, `SKIPPED`, `REJECTED`) |
| `workflow_step` | VARCHAR(50) | NO | 'BASIC_INFO' | Current step in the onboarding workflow |
| `version` | BIGINT | NO | 0 | Optimistic concurrency control lock version |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Audit timestamp when record was created |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Audit timestamp when record was last updated |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | User or service principal that created the record |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | User or service principal that last modified the record |

### Constraints
- `pk_party`: Primary key on `id`.
- `uq_party_reference_id`: Unique constraint on `reference_id`.
- `chk_party_type`: Check constraint `type_code IN ('PERSON', 'ENTITY')`.
- `chk_party_status`: Check constraint `status_code IN ('DRAFT', 'KYC_PENDING', 'VERIFIED', 'ACTIVE', 'SUSPENDED', 'TERMINATED')`.
- `chk_party_active`: Check constraint `active_code IN ('ACTV', 'INACTV')`.
- `chk_party_kyc`: Check constraint `kyc_status IN ('PENDING', 'VERIFIED', 'SKIPPED', 'REJECTED')`.

### Indexes
- `idx_party_reference_id`: Unique B-Tree index on `reference_id`.
- `idx_party_type_status`: Composite index on `(type_code, status_code, active_code)`.
- `idx_party_display_name`: Index on `display_name` for lookup queries.

---

## V3 — Create Party Role Table

**File:** `V3__create_party_role_table.sql`

### Table
`party_mgmt.party_role`

### Purpose
Enables a single Party (Person or Entity) to take on multiple simultaneous business roles across the platform without entity duplication.

### Added Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Surrogate primary key |
| `reference_id` | VARCHAR(100) | NO | - | External business reference (`PROLE...`) |
| `party_id` | BIGINT | NO | - | Foreign key referencing `party_mgmt.party(id)` |
| `role_code` | VARCHAR(50) | NO | - | Business role (`CUSTOMER`, `PARTNER`, `CREATOR`, `INFLUENCER`, `SELLER`) |
| `status_code` | VARCHAR(30) | NO | 'ACTIVE' | Role lifecycle state (`ACTIVE`, `INACTIVE`) |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Active flag (`ACTV`, `INACTV`) |
| `version` | BIGINT | NO | 0 | Optimistic concurrency control lock version |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Audit creation timestamp |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Audit modification timestamp |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator actor |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | Modifier actor |

### Constraints
- `pk_party_role`: Primary key on `id`.
- `uq_party_role_reference_id`: Unique on `reference_id`.
- `fk_party_role_party`: Foreign key to `party(id)` ON DELETE CASCADE.
- `uq_party_role_composite`: Unique composite constraint on `(party_id, role_code)`.
- `chk_party_role_code`: Check constraint `role_code IN ('CUSTOMER', 'PARTNER', 'CREATOR', 'INFLUENCER', 'SELLER', 'PLATFORM')`.

### Indexes
- `idx_party_role_party_id`: B-Tree index on `party_id`.
- `idx_party_role_code`: Index on `role_code`.

---

## V4 — Create Party User Table

**File:** `V4__create_party_user_table.sql`

### Table
`party_mgmt.party_user`

### Purpose
Links Identity Service IAM users (`iam_user`) to Parties with a designated authority relationship. Adheres strictly to the microservice boundary: **NO cross-service database foreign keys**.

### Added Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Surrogate primary key |
| `reference_id` | VARCHAR(100) | NO | - | External business reference (`PUSER...`) |
| `party_id` | BIGINT | NO | - | Foreign key referencing `party_mgmt.party(id)` |
| `user_id` | BIGINT | NO | - | External Identity Service IAM user numeric ID |
| `user_reference_id` | VARCHAR(100) | NO | - | External Identity Service IAM user reference (`USR...`) |
| `relation_code` | VARCHAR(50) | NO | - | User authority role (`OWNER`, `ADMIN`, `MEMBER`, `CONTACT`) |
| `status_code` | VARCHAR(30) | NO | 'ACTIVE' | Lifecycle state |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Active indicator |
| `version` | BIGINT | NO | 0 | Optimistic concurrency control lock version |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Modification timestamp |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator principal |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | Modifier principal |

### Constraints
- `pk_party_user`: Primary key on `id`.
- `uq_party_user_reference_id`: Unique on `reference_id`.
- `fk_party_user_party`: Foreign key to `party(id)` ON DELETE CASCADE.
- `uq_party_user_assoc`: Unique composite constraint on `(party_id, user_id, relation_code)`.
- `chk_party_user_rel`: Check constraint `relation_code IN ('OWNER', 'ADMIN', 'MEMBER', 'CONTACT')`.

### Indexes
- `idx_party_user_party_id`: B-Tree index on `party_id`.
- `idx_party_user_external_uid`: Index on `user_id`.
- `idx_party_user_external_ref`: Index on `user_reference_id`.

---

## V5 — Create Party Relation Table

**File:** `V5__create_party_relation_table.sql`

### Table
`party_mgmt.party_relation`

### Purpose
Implements role-aware, bidirectional and directed relationships between Parties acting in specific business roles. Preserves relationship history via soft deactivation.

### Added Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Surrogate primary key |
| `reference_id` | VARCHAR(100) | NO | - | External reference ID (`PREL...`) |
| `from_party_id` | BIGINT | NO | - | Source party ID referencing `party(id)` |
| `from_role_code` | VARCHAR(50) | NO | - | Role in which source party participates |
| `to_party_id` | BIGINT | NO | - | Target party ID referencing `party(id)` |
| `to_role_code` | VARCHAR(50) | NO | - | Role in which target party participates |
| `relation_code` | VARCHAR(50) | NO | - | Relationship type code |
| `effective_from` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Valid start timestamp |
| `effective_to` | TIMESTAMPTZ | YES | NULL | Expiration / deactivation timestamp |
| `metadata` | JSONB | YES | NULL | Arbitrary attributes (commission, contract terms) |
| `status_code` | VARCHAR(30) | NO | 'ACTIVE' | Relationship state (`ACTIVE`, `INACTIVE`) |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Active flag (`ACTV`, `INACTV`) |
| `version` | BIGINT | NO | 0 | Optimistic concurrency control lock version |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Modification timestamp |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator principal |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | Modifier principal |

### Constraints
- `pk_party_relation`: Primary key on `id`.
- `uq_party_relation_reference_id`: Unique on `reference_id`.
- `fk_party_rel_from`: Foreign key to `party(id)` ON DELETE CASCADE.
- `fk_party_rel_to`: Foreign key to `party(id)` ON DELETE CASCADE.
- `chk_party_rel_dates`: Check `effective_to IS NULL OR effective_to >= effective_from`.

### Indexes
- `idx_party_rel_from`: Composite index on `(from_party_id, from_role_code)`.
- `idx_party_rel_to`: Composite index on `(to_party_id, to_role_code)`.
- `idx_party_rel_type`: Index on `relation_code`.
- `idx_party_rel_metadata`: GIN index on `metadata`.

---

## V6 — Create Party Address Table

**File:** `V6__create_party_address_table.sql`

### Table
`party_mgmt.party_address`

### Purpose
Stores physical, billing, shipping, and legal addresses for parties.

### Added Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Surrogate primary key |
| `reference_id` | VARCHAR(100) | NO | - | External reference ID (`PADDR...`) |
| `party_id` | BIGINT | NO | - | Foreign key to `party(id)` |
| `address_type` | VARCHAR(30) | NO | - | Type (`RESIDENTIAL`, `BUSINESS`, `BILLING`, `SHIPPING`, `REGISTERED`) |
| `address_line1` | VARCHAR(255) | NO | - | Primary street address line |
| `address_line2` | VARCHAR(255) | YES | NULL | Suite, apartment, unit, building |
| `city` | VARCHAR(100) | NO | - | City or municipality |
| `state` | VARCHAR(100) | YES | NULL | State, province, or region |
| `postal_code` | VARCHAR(20) | NO | - | Postal / ZIP code |
| `country_code` | VARCHAR(3) | NO | - | ISO-3166-1 alpha-2/3 country code |
| `is_primary` | BOOLEAN | NO | FALSE | Flag indicating default address for type |
| `status_code` | VARCHAR(30) | NO | 'ACTIVE' | Address state |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Active indicator |
| `version` | BIGINT | NO | 0 | Optimistic concurrency control lock version |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Modification timestamp |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator actor |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | Modifier actor |

---

## V7 — Create Party Contact Table

**File:** `V7__create_party_contact_table.sql`

### Table
`party_mgmt.party_contact`

### Purpose
Stores communication endpoints (Email, Mobile, Phone) with verification state.

### Added Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Surrogate primary key |
| `reference_id` | VARCHAR(100) | NO | - | External reference ID (`PCONT...`) |
| `party_id` | BIGINT | NO | - | Foreign key to `party(id)` |
| `contact_type` | VARCHAR(30) | NO | - | Channel type (`EMAIL`, `MOBILE`, `PHONE`) |
| `contact_value` | VARCHAR(255) | NO | - | Normalized contact target |
| `is_primary` | BOOLEAN | NO | FALSE | Default flag |
| `is_verified` | BOOLEAN | NO | FALSE | Confirmation flag |
| `status_code` | VARCHAR(30) | NO | 'ACTIVE' | State |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Active indicator |
| `version` | BIGINT | NO | 0 | Optimistic locking version |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Modification timestamp |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | Modifier |

---

## V8 — Create Party Audit Table

**File:** `V8__create_party_audit_table.sql`

### Table
`party_mgmt.party_audit`

### Purpose
Append-only immutable audit trail capturing entity mutations with JSONB payloads.

### Added Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Primary key |
| `reference_id` | VARCHAR(100) | NO | - | Reference ID (`PAUD...`) |
| `party_id` | BIGINT | YES | NULL | Party ID referenced |
| `event_type` | VARCHAR(50) | NO | - | Event category |
| `event_name` | VARCHAR(100) | NO | - | Specific event name |
| `entity_type` | VARCHAR(50) | NO | - | Entity affected |
| `entity_id` | VARCHAR(100) | NO | - | Entity reference ID |
| `actor` | VARCHAR(100) | NO | - | Initiating user or service principal |
| `source` | VARCHAR(50) | NO | - | Origin (`REST_API`, `WORKFLOW`, `BATCH`) |
| `correlation_id` | VARCHAR(100) | YES | NULL | Distributed trace correlation ID |
| `execution_id` | VARCHAR(100) | YES | NULL | Request execution ID |
| `old_data` | JSONB | YES | NULL | State prior to modification |
| `new_data` | JSONB | YES | NULL | State after modification |
| `changed_fields` | JSONB | YES | NULL | Array/map of changed attribute names |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | Event recording timestamp |

---

## V9 — Create Party Indexes

**File:** `V9__create_party_indexes.sql`
- Partial index on active parties: `idx_party_active ON party_mgmt.party (status_code) WHERE active_code = 'ACTV'`.
- Partial index on primary addresses: `idx_party_addr_primary ON party_mgmt.party_address (party_id, address_type) WHERE is_primary = TRUE`.
- Partial index on primary contacts: `idx_party_contact_primary ON party_mgmt.party_contact (party_id, contact_type) WHERE is_primary = TRUE`.
- GIN index on `party_audit(old_data)` and `party_audit(new_data)`.
- Index on `party_audit(party_id, created_at DESC)`.

---

## V10 — Add Party Constraints

**File:** `V10__create_party_constraints.sql`
- Check constraints on address types and contact types.
- Check constraints on relationship codes.

---

## V11 — Add Database Comments

**File:** `V11__add_party_comments.sql`
- Exhaustive PostgreSQL `COMMENT ON TABLE` and `COMMENT ON COLUMN` statements for all tables and attributes in `party_mgmt`.

---

## V12 — Seed Party Reference Data

**File:** `V12__seed_party_reference_data.sql`
- Seed representative production demo parties (Person, Entity, Customers, Sellers, Creators, Influencers, Partners), addresses, contacts, and initial cross-party relationships.

---

## V13 — Add Platform Role Code

**File:** `V13__add_platform_role_code.sql`
- Adds `PLATFORM` to the `role_code` check constraint on `party_mgmt.party_role` table to support internal platform/ecosystem-onboarding roles.

---

## V14 — Key Party Users by User Reference

**File:** `V14__key_party_user_by_user_reference.sql`
- `party_user.user_id` becomes nullable and existing `0` values become `NULL`: identity-service does not expose numeric user IDs, so `0` was a placeholder.
- **Deletes duplicate rows** with the same (`party_id`, `user_reference_id`, `relation_code`), keeping the active one, then the oldest.
- `uq_party_user_assoc` now covers (`party_id`, `user_reference_id`, `relation_code`) instead of `user_id`, so several users can hold the same relation to a party.

---

## SQL Change Rules
1. **Never modify applied migrations**: Once committed and migrated, changes must occur in subsequent migrations (`V15+`).
2. **Every schema change must be documented**: Any addition to schema requires updates in this changelog.
3. **Every new column requires documentation**: Must specify type, nullability, default, and purpose.
4. **Every index must have a justified reason**: Document access patterns and query filtering performance rationale.

---

# Workflow Engine — SQL Changelog

This document tracks all database schema and SQL changes made to Workflow Engine (`workflow-service`, Port 8083).

Database: PostgreSQL  
Schema: `workflow`  
Migration tool: Flyway  
Tables Count: **4 Core Tables** (`workflow_definition`, `workflow_instance`, `workflow_instance_data`, `workflow_instance_audit`)

---

## V1 — Create Workflow Schema

**File:** `V1__create_workflow_schema.sql`

### Changes
```sql
CREATE SCHEMA IF NOT EXISTS workflow;
```

### Purpose
Creates the dedicated PostgreSQL schema `workflow` isolating the generic, configuration-driven Workflow Engine from business microservices (`identity`, `party_mgmt`, etc.).

---

## V2 — Create Workflow Definition Table

**File:** `V2__create_workflow_definition.sql`

### Table
`workflow.workflow_definition`

### Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key |
| `reference_id` | VARCHAR(100) | NO | - | Unique public reference ID with prefix `WDEF` |
| `workflow_code` | VARCHAR(100) | NO | - | Business process code (e.g. `CUSTOMER_ONBOARDING`, `KYC_ONBOARDING`) |
| `workflow_name` | VARCHAR(255) | NO | - | Human-readable workflow title |
| `description` | TEXT | YES | NULL | Functional narrative and operational scope |
| `version` | BIGINT | NO | 1 | Monotonically incrementing version number |
| `status_code` | VARCHAR(50) | NO | 'DRAFT' | Governance state: `DRAFT`, `VALIDATED`, `PUBLISHED`, `ACTIVE`, `INACTIVE`, `RETIRED` |
| `active_code` | VARCHAR(20) | NO | 'ACTV' | Lifecycle state: `ACTV` or `INACTV` |
| `configuration_json` | JSONB | NO | - | Complete configuration (states, fields, validations, actions, transitions, retries) |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Authoring user or service principal |
| `created_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | Record insertion timestamp |
| `updated_by` | VARCHAR(100) | YES | NULL | Modifying user or service principal |
| `updated_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | Last modification timestamp |

### Constraints
- `uq_workflow_def_code_version`: UNIQUE on `(workflow_code, version)`.
- `chk_workflow_def_version`: `CHECK (version > 0)`.
- `chk_workflow_def_status`: `CHECK (status_code IN ('DRAFT', 'VALIDATED', 'PUBLISHED', 'ACTIVE', 'INACTIVE', 'RETIRED'))`.
- `chk_workflow_def_active`: `CHECK (active_code IN ('ACTV', 'INACTV'))`.

---

## V3 — Create Workflow Instance Table

**File:** `V3__create_workflow_instance.sql`

### Table
`workflow.workflow_instance`

### Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key |
| `reference_id` | VARCHAR(100) | NO | - | Unique runtime instance reference ID with prefix `WINST` |
| `workflow_definition_id` | BIGINT | NO | - | Foreign key to `workflow.workflow_definition(id)` |
| `workflow_code` | VARCHAR(100) | NO | - | Denormalized process code for high-throughput querying |
| `workflow_version` | BIGINT | NO | - | Denormalized definition version to lock runtime execution |
| `business_reference_id` | VARCHAR(100) | NO | - | Business entity target ID (e.g. `PTY20260926001`) |
| `business_type` | VARCHAR(100) | NO | - | Target domain classification (e.g. `PARTY`, `PARTNER`, `PRODUCT`) |
| `current_state` | VARCHAR(100) | NO | - | Current active workflow state code (Strictly STATE terminology) |
| `status_code` | VARCHAR(50) | NO | 'NOT_STARTED' | Execution state: `NOT_STARTED`, `IN_PROGRESS`, `PAUSED`, `COMPLETED`, `FAILED`, `CANCELLED`, `EXPIRED`, `COMPENSATING`, `COMPENSATED` |
| `active_code` | VARCHAR(20) | NO | 'ACTV' | Execution indicator: `ACTV` or `INACTV` |
| `started_by` | VARCHAR(100) | NO | 'SYSTEM' | Initiating actor |
| `started_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | Execution initiation timestamp |
| `last_activity_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | Last user action or transition timestamp |
| `completed_at` | TIMESTAMP | YES | NULL | Final completion or termination timestamp |
| `correlation_id` | VARCHAR(100) | YES | NULL | Distributed tracing correlation ID |
| `version` | BIGINT | NO | 0 | Optimistic concurrency control lock version |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator actor |
| `created_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | Record insertion timestamp |
| `updated_by` | VARCHAR(100) | YES | NULL | Modifying actor |
| `updated_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | Last modification timestamp |

### Constraints
- `fk_workflow_inst_def`: FOREIGN KEY to `workflow.workflow_definition(id)` ON DELETE RESTRICT.
- `chk_workflow_inst_status`: Check constraint on allowed instance statuses.
- `chk_workflow_inst_active`: `CHECK (active_code IN ('ACTV', 'INACTV'))`.

---

## V4 — Create Workflow Instance Data Table

**File:** `V4__create_workflow_instance_data.sql`

### Table
`workflow.workflow_instance_data`

### Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key |
| `reference_id` | VARCHAR(100) | NO | - | Unique reference ID with prefix `WDATA` |
| `workflow_instance_id` | BIGINT | NO | - | Foreign key to `workflow.workflow_instance(id)` |
| `state_code` | VARCHAR(100) | NO | - | Target state code whose form/payload is persisted |
| `data_json` | JSONB | NO | '{}'::jsonb | State-specific form/payload data enabling pause & resume |
| `version` | BIGINT | NO | 0 | Optimistic concurrency control lock version |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator actor |
| `created_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | Creation timestamp |
| `updated_by` | VARCHAR(100) | YES | NULL | Modifying actor |
| `updated_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | Modification timestamp |

### Constraints
- `fk_workflow_data_inst`: FOREIGN KEY to `workflow.workflow_instance(id)` ON DELETE RESTRICT.
- `uq_workflow_data_inst_state`: UNIQUE on `(workflow_instance_id, state_code)`.

---

## V5 — Create Workflow Instance Audit Table

**File:** `V5__create_workflow_instance_audit.sql`

### Table
`workflow.workflow_instance_audit`

### Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key |
| `reference_id` | VARCHAR(100) | NO | - | Unique audit log reference ID with prefix `WAUD` |
| `workflow_instance_id` | BIGINT | NO | - | Foreign key to `workflow.workflow_instance(id)` |
| `state_code` | VARCHAR(100) | NO | - | Current state when event occurred |
| `event_code` | VARCHAR(100) | NO | - | Event type (e.g. `WORKFLOW_STARTED`, `ACTION_EXECUTED`, `SERVICE_CALL_FAILED`) |
| `action_code` | VARCHAR(100) | YES | NULL | Action code (e.g. `SAVE`, `CONTINUE`, `SUBMIT`) |
| `from_state` | VARCHAR(100) | YES | NULL | Prior state before transition |
| `to_state` | VARCHAR(100) | YES | NULL | Destination state after transition |
| `status_code` | VARCHAR(50) | NO | - | Resulting status: `SUCCESS`, `FAILED`, `RETRY`, etc. |
| `task_reference_id` | VARCHAR(100) | YES | NULL | Task execution reference |
| `service_code` | VARCHAR(100) | YES | NULL | Target service code (e.g. `PARTY_SERVICE`) |
| `operation_code` | VARCHAR(100) | YES | NULL | Target operation code (e.g. `VALIDATE_KYC`) |
| `handler_type` | VARCHAR(50) | YES | NULL | Handler type: `REST`, `KAFKA`, `NOTIFICATION`, `POST_PROCESSOR` |
| `attempt_number` | INT | NO | 1 | Retry attempt counter |
| `started_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | Step execution start timestamp |
| `completed_at` | TIMESTAMP | YES | NULL | Step execution completion timestamp |
| `duration_ms` | BIGINT | YES | NULL | Elapsed duration in milliseconds |
| `error_code` | VARCHAR(100) | YES | NULL | Standard platform error code |
| `error_message` | TEXT | YES | NULL | Diagnostic failure explanation |
| `retryable` | BOOLEAN | YES | FALSE | Whether failure was transient/retryable |
| `request_metadata_json` | JSONB | NO | '{}'::jsonb | Outbound service payload metadata (sanitized) |
| `response_metadata_json` | JSONB | NO | '{}'::jsonb | Inbound service response metadata (sanitized) |
| `audit_data_json` | JSONB | NO | '{}'::jsonb | Contextual evaluation metadata |
| `performed_by` | VARCHAR(100) | NO | 'SYSTEM' | User or system actor |
| `correlation_id` | VARCHAR(100) | YES | NULL | Distributed tracing correlation ID |
| `execution_id` | VARCHAR(100) | YES | NULL | Execution tracking ID |
| `ip_address` | VARCHAR(45) | YES | NULL | Client IP address |
| `created_at` | TIMESTAMP | NO | CURRENT_TIMESTAMP | Permanent insertion timestamp |

### Constraints
- `fk_workflow_audit_inst`: FOREIGN KEY to `workflow.workflow_instance(id)` ON DELETE RESTRICT (No cascade).

---

## V6 — Create Workflow Production Indexes

**File:** `V6__create_workflow_indexes.sql`
- Indices on definition (`workflow_code`, `status_code, active_code`).
- Indices on instance (`workflow_definition_id`, `workflow_code, workflow_version`, `business_reference_id, business_type`, resumable index on `business_reference_id, status_code, active_code`, `current_state`, `correlation_id`, `last_activity_at DESC`).
- Indices on instance data (`workflow_instance_id`, `state_code`).
- Indices on audit (`workflow_instance_id, created_at DESC`, `event_code`, service failure partial index, `correlation_id`, `execution_id`, `duration_ms` partial index).

---

## V7 — Add Workflow Database Comments

**File:** `V7__add_workflow_comments.sql`
- Exhaustive PostgreSQL `COMMENT ON TABLE` and `COMMENT ON COLUMN` statements for all 4 tables and their attributes.

---

## V8 — Add Workflow Instance Active Unique Index

**File:** `V8__add_workflow_instance_active_unique_index.sql`
- Adds a partial unique index enforcing at most one active instance per `(workflow_code, business_reference_id)` combination, for idempotent workflow-start semantics.

---

## V9 — Seed Partner Onboarding Workflow Definition (Version 1)

**File:** `V9__seed_partner_onboarding_definition.sql`
- Seeds the initial `PARTNER_ONBOARDING` workflow definition (version 1).
- Note: version 1 was later retired by V10 due to an unconfigured target service and incorrect failurePolicy JSON keys.

---

## V10 — Fix Partner Onboarding Workflow Definition (Version 2)

**File:** `V10__fix_partner_onboarding_workflow_definition.sql`
- Retires v1 of `PARTNER_ONBOARDING` (sets status_code='RETIRED', active_code='INACTV').
- Publishes v2 targeting PARTY_SERVICE's real `/api/v1/party/detail` and `/api/v1/party/status` endpoints, using the correct `businessFailure`/`technicalFailure` failurePolicy field names, and adds REFRESH_PARTY/ACTIVATE_PARTY states that write the onboarding outcome back into `party.status_code`.

---

# Identity Service — SQL Changelog

Schema: `identity`. V1–V12 are described in `services/identity-service/docs/implementation-status.md`.

## V13 — Widen Active Code Constraints

**File:** `V13__widen_identity_active_code_constraints.sql`
- The `active_code` check constraints accept `INACTV` in addition to `ACTV` and `INAC`, matching party-service and workflow-service. Existing rows are unchanged.

## V14 — Seed Platform Permissions

**File:** `V14__seed_platform_permissions.sql`
- Adds the permission codes that party-, workflow- and product-service check, including the new `PARTY_ALL`, `WORKFLOW_EXECUTE` and `PRODUCT_ALL`, and grants them to `PLATFORM_ADMIN`, `PLATFORM_OPERATOR` and `SUPPORT`. Codes that exist are left as they are.
- Sign in again after this migration: permissions are read from the token, which is issued at sign-in or refresh.

## V15 — Add Customer Accounts

**File:** `V15__add_customer_accounts.sql`
- Adds the `CUSTOMER` role where it is missing, because shoppers now create their own accounts.
- Adds `ORDER_PLACE` (granted to `CUSTOMER`) and `ORDER_ALL` (granted to `PLATFORM_ADMIN`, `PLATFORM_OPERATOR` and `SUPPORT`).

## V16 — Add Sign-Up Checks

**File:** `V16__add_sign_up_checks.sql`
- Creates `iam_sign_up` (sign-ups waiting for the code from the email) and `iam_attempt` (how often something was tried in the current time window). Existing accounts are unchanged.

## V17 — Add Activity

**File:** `V17__add_activity.sql`
- `iam_auth_audit` gets `actor`: who did it, when that was not the user of the account.
- Adds the permission `ACTIVITY_READ` for `PLATFORM_ADMIN`.
- Adds the missing `CREATE_USER` entries of existing customers, dated by their account.

---

# Product Service — SQL Changelog

Schema: `product`.

## V1 — Create Product Schema

**File:** `V1__create_product_schema.sql`
- Creates `category`, `product` and `stock_movement` with their checks, indexes and comments.

## V2 — Add Images and Order Stock

**File:** `V2__add_images_and_order_stock.sql`
- Creates `product_image`.
- `stock_movement` gets `source_reference` with an index, and accepts the reason `CANCELLED`. Existing rows are unchanged.

## V3 — Add Subcategories and Attributes

**File:** `V3__add_subcategories_and_attributes.sql`
- `category` gets `parent_id` with an index. `uq_category_name` now covers the name under the same parent instead of all names.
- Creates `attribute`, `attribute_option`, `category_attribute` and `product_attribute_option`.
- Structure only: existing categories stay at the top and existing products have no options.

## V4 — Add Audience and Sizes

**File:** `V4__add_audience_and_sizes.sql`
- `category` gets `audience_code` and `size_scale_code`, `product` gets `audience_code`, `stock_movement` gets `size_code`. All are null for existing rows, which behave as before.
- Creates `product_size`.

## V5 — Add Product Event

**File:** `V5__add_product_event.sql`
- Creates `product_event`, the append-only history of changes to products.

## V6 — Add Home Page and Deals

**File:** `V6__add_home_page_and_deals.sql`
- Creates `home_section` (the front page of the shop, filled with what it showed before) and `shop_image`.
- `product` gets `deal_price`, `deal_starts_at` and `deal_ends_at`. All null for existing products.

## V7 — Sell in India

**File:** `V7__sell_in_india.sql`
- **Changes data:** prices and deal prices become rupees at round rates (USD 85, EUR 92, GBP 108), ending in 9. `chk_product_currency` allows only `INR` from now on.
- Creates `pincode`, `seller_delivery` and `seller_delivery_rule`.

## V8 — Load PIN Codes

**File:** `V8__load_pincodes.sql`
- Fills `pincode` with 19,299 PIN codes from the All India Pincode Directory (data.gov.in, June 2024). Generated.

---

# Order Service — SQL Changelog

Schema: `orders`.

## V1 — Create Orders Schema

**File:** `V1__create_orders_schema.sql`
- Creates `checkout`, `customer_order`, `order_line` and `order_event` with their checks, indexes and comments.

## V2 — Add Order Line Size

**File:** `V2__add_order_line_size.sql`
- `order_line` gets `size_code`. Null for existing orders.

## V3 — Add Returns

**File:** `V3__add_returns.sql`
- Creates `return_request`, `return_line` and `return_event`. `customer_order` gets `exchange`, false for existing orders.

## V4 — Add Customer Address

**File:** `V4__add_customer_address.sql`
- Creates `customer_address`, the address book of customers. Everybody who has ordered starts with the address of their latest order.

## V5 — Sell in India

**File:** `V5__sell_in_india.sql`
- **Changes data:** amounts of orders and returns become rupees by the same sum as product V7. `chk_order_currency` allows only `INR` from now on.
- **Deletes data:** saved addresses outside India. Orders keep the address they went to. `customer_address.state` becomes mandatory and `chk_address_india` checks country and PIN code.
