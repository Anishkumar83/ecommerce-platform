# Party Service — Database Schema Specification

This document provides complete data dictionary documentation for the `party_mgmt` schema in PostgreSQL.

Database: `ecommerce`  
Schema: `party_mgmt`  
Migration System: Flyway  

---

## 1. Table: `party_mgmt.party`

**Purpose:** Represents an identifiable real-world participant on the e-commerce platform. A party can be an individual (`PERSON`) or an organization/business (`ENTITY`).

### Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key. |
| `reference_id` | VARCHAR(100) | NO | - | Unique public business reference identifier (`PTY...`). |
| `type_code` | VARCHAR(30) | NO | - | Party discriminator: `PERSON` or `ENTITY`. |
| `display_name` | VARCHAR(255) | NO | - | Common public or commercial name displayed across the platform. |
| `legal_name` | VARCHAR(255) | YES | NULL | Official registered legal name for tax and regulatory purposes. |
| `status_code` | VARCHAR(30) | NO | 'DRAFT' | Lifecycle state: `DRAFT`, `KYC_PENDING`, `VERIFIED`, `ACTIVE`, `SUSPENDED`, `TERMINATED`. |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Logical operational state: `ACTV` or `INACTV`. |
| `kyc_status` | VARCHAR(30) | NO | 'PENDING' | Know-Your-Customer verification state: `PENDING`, `VERIFIED`, `SKIPPED`, `REJECTED`. |
| `workflow_step` | VARCHAR(50) | NO | 'BASIC_INFO' | Current phase in the onboarding process. |
| `version` | BIGINT | NO | 0 | Concurrency control version incremented on each update. |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC timestamp when record was created. |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC timestamp when record was last modified. |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | User ID or service principal that created the record. |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | User ID or service principal that last modified the record. |

### Constraints
- `pk_party`: Primary key (`id`).
- `uq_party_reference_id`: Unique constraint (`reference_id`).
- `chk_party_type`: `CHECK (type_code IN ('PERSON', 'ENTITY'))`.
- `chk_party_status`: `CHECK (status_code IN ('DRAFT', 'KYC_PENDING', 'VERIFIED', 'ACTIVE', 'SUSPENDED', 'TERMINATED'))`.
- `chk_party_active`: `CHECK (active_code IN ('ACTV', 'INACTV'))`.
- `chk_party_kyc`: `CHECK (kyc_status IN ('PENDING', 'VERIFIED', 'SKIPPED', 'REJECTED'))`.

### Indexes
- `idx_party_reference_id` on `(reference_id)` [UNIQUE]
- `idx_party_type_status` on `(type_code, status_code, active_code)`
- `idx_party_display_name` on `(display_name)`
- `idx_party_active` on `(status_code)` WHERE `active_code = 'ACTV'` [PARTIAL]

---

## 2. Table: `party_mgmt.party_role`

**Purpose:** Represents a business capacity assumed by a Party. A single Party can hold multiple simultaneous roles without entity duplication.

### Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key. |
| `reference_id` | VARCHAR(100) | NO | - | Unique public business reference identifier (`PROLE...`). |
| `party_id` | BIGINT | NO | - | Foreign key referencing `party_mgmt.party(id)`. |
| `role_code` | VARCHAR(50) | NO | - | Role classification: `CUSTOMER`, `PARTNER`, `CREATOR`, `INFLUENCER`, `SELLER`, `PLATFORM`. |
| `status_code` | VARCHAR(30) | NO | 'ACTIVE' | Lifecycle state: `ACTIVE`, `INACTIVE`. |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Operational indicator: `ACTV` or `INACTV`. |
| `version` | BIGINT | NO | 0 | Concurrency version. |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC creation timestamp. |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC modification timestamp. |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator actor. |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | Modifier actor. |

### Constraints
- `pk_party_role`: Primary key (`id`).
- `uq_party_role_reference_id`: Unique constraint (`reference_id`).
- `fk_party_role_party`: Foreign key to `party(id)` ON DELETE CASCADE.
- `uq_party_role_composite`: Unique composite constraint (`party_id`, `role_code`).
- `chk_party_role_code`: `CHECK (role_code IN ('CUSTOMER', 'PARTNER', 'CREATOR', 'INFLUENCER', 'SELLER', 'PLATFORM'))`.
- `chk_party_role_active`: `CHECK (active_code IN ('ACTV', 'INACTV'))`.

### Indexes
- `idx_party_role_party_id` on `(party_id)`
- `idx_party_role_code` on `(role_code)`

---

## 3. Table: `party_mgmt.party_user`

**Purpose:** Connects Identity Service IAM users (`iam_user`) to Parties with a designated authority relationship. Zero cross-service database foreign keys; external users are referenced by ID and reference ID.

### Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key. |
| `reference_id` | VARCHAR(100) | NO | - | Unique public reference ID (`PUSER...`). |
| `party_id` | BIGINT | NO | - | Foreign key referencing `party_mgmt.party(id)`. |
| `user_id` | BIGINT | YES | - | External numeric user ID. Normally NULL: identity-service does not expose it. |
| `user_reference_id` | VARCHAR(100) | NO | - | External Identity Service user reference ID (`USR...`). |
| `relation_code` | VARCHAR(50) | NO | - | Authority relation: `OWNER`, `ADMIN`, `MEMBER`, `CONTACT`. |
| `status_code` | VARCHAR(30) | NO | 'ACTIVE' | Association state: `ACTIVE`, `INACTIVE`. |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Operational indicator: `ACTV` or `INACTV`. |
| `version` | BIGINT | NO | 0 | Concurrency version. |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC creation timestamp. |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC modification timestamp. |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator actor. |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | Modifier actor. |

### Constraints
- `pk_party_user`: Primary key (`id`).
- `uq_party_user_reference_id`: Unique constraint (`reference_id`).
- `fk_party_user_party`: Foreign key to `party(id)` ON DELETE CASCADE.
- `uq_party_user_assoc`: Unique composite constraint (`party_id`, `user_reference_id`, `relation_code`).
- `chk_party_user_rel`: `CHECK (relation_code IN ('OWNER', 'ADMIN', 'MEMBER', 'CONTACT'))`.
- `chk_party_user_active`: `CHECK (active_code IN ('ACTV', 'INACTV'))`.

### Indexes
- `idx_party_user_party_id` on `(party_id)`
- `idx_party_user_external_uid` on `(user_id)`
- `idx_party_user_external_ref` on `(user_reference_id)`

---

## 4. Table: `party_mgmt.party_relation`

**Purpose:** Implements role-aware, directed relationships between two Parties acting in specific business roles. Preserves relationship history through soft deactivation.

### Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key. |
| `reference_id` | VARCHAR(100) | NO | - | Unique public reference ID (`PREL...`). |
| `from_party_id` | BIGINT | NO | - | Source party foreign key referencing `party(id)`. |
| `from_role_code` | VARCHAR(50) | NO | - | Role in which source party participates. |
| `to_party_id` | BIGINT | NO | - | Target party foreign key referencing `party(id)`. |
| `to_role_code` | VARCHAR(50) | NO | - | Role in which target party participates. |
| `relation_code` | VARCHAR(50) | NO | - | Relationship code (e.g., `COLLABORATES_WITH`, `REPRESENTED_BY`, `REFERRED_BY`, `MANAGES`, `OWNED_BY`, `SUBSIDIARY_OF`). |
| `effective_from` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC timestamp when relationship becomes effective. |
| `effective_to` | TIMESTAMPTZ | YES | NULL | UTC timestamp when relationship expires or was deactivated. |
| `metadata` | JSONB | YES | NULL | Extensible attributes (terms, commission, agreements). |
| `status_code` | VARCHAR(30) | NO | 'ACTIVE' | State: `ACTIVE`, `INACTIVE`. |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Operational indicator: `ACTV` or `INACTV`. |
| `version` | BIGINT | NO | 0 | Concurrency version. |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC creation timestamp. |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC modification timestamp. |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator actor. |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | Modifier actor. |

### Constraints
- `pk_party_relation`: Primary key (`id`).
- `uq_party_relation_reference_id`: Unique constraint (`reference_id`).
- `fk_party_rel_from`: Foreign key to `party(id)` ON DELETE CASCADE.
- `fk_party_rel_to`: Foreign key to `party(id)` ON DELETE CASCADE.
- `chk_party_rel_dates`: `CHECK (effective_to IS NULL OR effective_to >= effective_from)`.
- `chk_party_rel_active`: `CHECK (active_code IN ('ACTV', 'INACTV'))`.

### Indexes
- `idx_party_rel_from` on `(from_party_id, from_role_code)`
- `idx_party_rel_to` on `(to_party_id, to_role_code)`
- `idx_party_rel_type` on `(relation_code)`
- `idx_party_rel_metadata` on `(metadata)` USING gin

---

## 5. Table: `party_mgmt.party_address`

**Purpose:** Physical and legal mailing locations associated with a Party.

### Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key. |
| `reference_id` | VARCHAR(100) | NO | - | Unique public reference ID (`PADDR...`). |
| `party_id` | BIGINT | NO | - | Foreign key referencing `party(id)`. |
| `address_type` | VARCHAR(30) | NO | - | Classification: `RESIDENTIAL`, `BUSINESS`, `BILLING`, `SHIPPING`, `REGISTERED`. |
| `address_line1` | VARCHAR(255) | NO | - | Street address, building number. |
| `address_line2` | VARCHAR(255) | YES | NULL | Suite, floor, apartment unit. |
| `city` | VARCHAR(100) | NO | - | City or municipality name. |
| `state` | VARCHAR(100) | YES | NULL | State, province, or region. |
| `postal_code` | VARCHAR(20) | NO | - | Postal code or ZIP code. |
| `country_code` | VARCHAR(3) | NO | - | ISO 3166-1 alpha-2/3 country code. |
| `is_primary` | BOOLEAN | NO | FALSE | Indicates primary address for this address type. |
| `status_code` | VARCHAR(30) | NO | 'ACTIVE' | State: `ACTIVE`, `INACTIVE`. |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Operational indicator: `ACTV` or `INACTV`. |
| `version` | BIGINT | NO | 0 | Concurrency version. |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC creation timestamp. |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC modification timestamp. |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator actor. |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | Modifier actor. |

### Constraints
- `pk_party_address`: Primary key (`id`).
- `uq_party_address_reference_id`: Unique constraint (`reference_id`).
- `fk_party_address_party`: Foreign key to `party(id)` ON DELETE CASCADE.
- `chk_party_address_type`: `CHECK (address_type IN ('RESIDENTIAL', 'BUSINESS', 'BILLING', 'SHIPPING', 'REGISTERED'))`.

### Indexes
- `idx_party_address_party_id` on `(party_id)`
- `idx_party_addr_primary` on `(party_id, address_type)` WHERE `is_primary = TRUE` [PARTIAL]

---

## 6. Table: `party_mgmt.party_contact`

**Purpose:** Communication endpoints (Email, Phone, Mobile) associated with a Party.

### Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key. |
| `reference_id` | VARCHAR(100) | NO | - | Unique public reference ID (`PCONT...`). |
| `party_id` | BIGINT | NO | - | Foreign key referencing `party(id)`. |
| `contact_type` | VARCHAR(30) | NO | - | Channel type: `EMAIL`, `MOBILE`, `PHONE`. |
| `contact_value` | VARCHAR(255) | NO | - | Phone number or email address value. |
| `is_primary` | BOOLEAN | NO | FALSE | Indicates primary communication endpoint for type. |
| `is_verified` | BOOLEAN | NO | FALSE | Indicates endpoint has completed verification challenge. |
| `status_code` | VARCHAR(30) | NO | 'ACTIVE' | State: `ACTIVE`, `INACTIVE`. |
| `active_code` | VARCHAR(10) | NO | 'ACTV' | Operational indicator: `ACTV` or `INACTV`. |
| `version` | BIGINT | NO | 0 | Concurrency version. |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC creation timestamp. |
| `updated_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC modification timestamp. |
| `created_by` | VARCHAR(100) | NO | 'SYSTEM' | Creator actor. |
| `updated_by` | VARCHAR(100) | NO | 'SYSTEM' | Modifier actor. |

### Constraints
- `pk_party_contact`: Primary key (`id`).
- `uq_party_contact_reference_id`: Unique constraint (`reference_id`).
- `fk_party_contact_party`: Foreign key to `party(id)` ON DELETE CASCADE.
- `chk_party_contact_type`: `CHECK (contact_type IN ('EMAIL', 'MOBILE', 'PHONE'))`.

### Indexes
- `idx_party_contact_party_id` on `(party_id)`
- `idx_party_contact_primary` on `(party_id, contact_type)` WHERE `is_primary = TRUE` [PARTIAL]
- `idx_party_contact_val` on `(contact_value)`

---

## 7. Table: `party_mgmt.party_audit`

**Purpose:** Immutable, chronological log of all mutations affecting parties, roles, users, relationships, addresses, and contacts.

### Columns
| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | BIGSERIAL | NO | sequence | Internal surrogate primary key. |
| `reference_id` | VARCHAR(100) | NO | - | Unique public reference ID (`PAUD...`). |
| `party_id` | BIGINT | YES | NULL | Party ID referenced (NULL if party was deleted). |
| `event_type` | VARCHAR(50) | NO | - | Event category (`PARTY_CREATED`, `ROLE_ASSIGNED`, `STATUS_CHANGED`, etc.). |
| `event_name` | VARCHAR(100) | NO | - | Descriptive event summary. |
| `entity_type` | VARCHAR(50) | NO | - | Affected entity name (`PARTY`, `PARTY_ROLE`, `PARTY_RELATION`, etc.). |
| `entity_id` | VARCHAR(100) | NO | - | Affected entity reference ID. |
| `actor` | VARCHAR(100) | NO | - | User ID or service principal that performed the action. |
| `source` | VARCHAR(50) | NO | - | Channel or origin (`REST_API`, `WORKFLOW`, `BATCH`). |
| `correlation_id` | VARCHAR(100) | YES | NULL | Distributed trace correlation ID (`X-Correlation-Id`). |
| `execution_id` | VARCHAR(100) | YES | NULL | Single-request execution ID (`X-Execution-Id`). |
| `old_data` | JSONB | YES | NULL | Entity state before modification. |
| `new_data` | JSONB | YES | NULL | Entity state after modification. |
| `changed_fields` | JSONB | YES | NULL | Array or map of modified attribute keys. |
| `created_at` | TIMESTAMPTZ | NO | CURRENT_TIMESTAMP | UTC recording timestamp. |

### Constraints
- `pk_party_audit`: Primary key (`id`).
- `uq_party_audit_reference_id`: Unique constraint (`reference_id`).
- `fk_party_audit_party`: Foreign key to `party(id)` ON DELETE SET NULL.

### Indexes
- `idx_party_audit_party_created` on `(party_id, created_at DESC)`
- `idx_party_audit_corr_id` on `(correlation_id)`
- `idx_party_audit_old_data` on `(old_data)` USING gin
- `idx_party_audit_new_data` on `(new_data)` USING gin
