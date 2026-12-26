# Party Service & Ecosystem — Architectural Specification

## 1. Executive Architecture Overview

The **Party Service** (`services/party-service`, listening on port **8082**) governs all participants, legal entities, commercial roles, user associations, and business relationships across the enterprise e-commerce platform.

It is decoupled from authentication and authorization credentials, which are strictly managed by the **Identity Service** (`services/identity-service`, listening on port **8081**).

```mermaid
flowchart TD
    subgraph Frontend["Angular 19 Enterprise Web Shell (Port 4200)"]
        UI_IAM["IAM Administration (/users, /roles)"]
        UI_PTY["Party & Ecosystem Management (/parties)"]
        UI_WIZ["8-Step Creation Wizard"]
        UI_REL["Relationship Explorer & Graph"]
        UI_ONB["KYC & Onboarding Pipeline"]
    end

    subgraph API_Proxy["Vite Dev Server / Edge Gateway"]
        P_IAM["/api/v1/auth, /api/v1/users &rarr; 8081"]
        P_PTY["/api/v1/party/** &rarr; 8082"]
    end

    subgraph IdentityService["Identity Service (Port 8081)"]
        IAM_AUTH["JWT & Session Auth"]
        IAM_USERS["iam_user & Credentials"]
        IAM_RBAC["RBAC Roles & Permissions"]
    end

    subgraph PartyService["Party Service (Port 8082)"]
        PTY_CORE["Party Core (PERSON / ENTITY)"]
        PTY_ROLES["Multi-Role Management"]
        PTY_USERS["Party-User Delegations"]
        PTY_ADDR["Addresses & Contacts"]
        PTY_REL["Role-Aware Relationships"]
        PTY_LIFECYCLE["Party Lifecycle & KYC Verification Hooks"]
        PTY_AUDIT["Audit Trail & JSONB Diff Engine"]
    end

    subgraph Database["PostgreSQL (ecommerce)"]
        SCH_IAM["identity schema"]
        SCH_PTY["party_mgmt schema"]
    end

    UI_IAM --> P_IAM --> IdentityService
    UI_PTY --> P_PTY --> PartyService
    UI_WIZ --> P_PTY
    UI_REL --> P_PTY
    UI_ONB --> P_PTY

    IdentityService --> SCH_IAM
    PartyService --> SCH_PTY
    PartyService -.->|"REST Validation /api/v1/users/resolve (No DB FK)"| IdentityService
```

---

## 2. Microservice Boundaries & Architectural Invariants

### 2.1 Identity Service vs. Party Service Separation of Concerns
1. **Identity Service (Port 8081)**:
   - Owns authentication, password hashing (Argon2id/BCrypt), multi-factor authentication, refresh tokens, active sessions, and RBAC authorization privileges (`ADMIN`, `OPERATOR`, `AUDITOR`).
   - Represents **Who is logging in**.
2. **Party Service (Port 8082)**:
   - Owns real-world participants (either a natural `PERSON` or an incorporated `ENTITY`).
   - Governs commercial capabilities via **Multi-Role Assignment** (`CUSTOMER`, `SELLER`, `PARTNER`, `CREATOR`, `INFLUENCER`).
   - Manages physical and registered postal addresses, verified contacts (email, phone), and inter-party contracts/ownership.
   - Represents **What real-world entity they represent and what business agreements they hold**.

### 2.2 Cross-Service Database Decoupling
- **Zero Foreign Keys Across Schemas**: Under no circumstances does `party_mgmt.party_user` have a database foreign key constraint to `identity.iam_user`.
- Cross-service user verification is orchestrated at runtime via `IdentityClient` HTTP communication (`/api/v1/users/resolve`). If Identity Service is unreachable, resilient fallback mechanisms permit asynchronous user resolution or cached responses without breaking transaction integrity.

---

## 3. Database Schema Design (`party_mgmt`)

All persistence utilizes Spring `JdbcTemplate` via `:common:data-access`. JPA / Hibernate is strictly banned.

### 3.1 Entity Relationship Diagram

```mermaid
erDiagram
    party ||--o{ party_role : "has many"
    party ||--o{ party_user : "delegated to"
    party ||--o{ party_address : "locates at"
    party ||--o{ party_contact : "contacted via"
    party ||--o{ party_relation : "initiates (from)"
    party ||--o{ party_relation : "receives (to)"
    party ||--o{ party_audit : "audited by"

    party {
        bigserial id PK
        varchar reference_id UK "PTY..."
        varchar type_code "PERSON | ENTITY"
        varchar display_name
        varchar legal_name
        varchar status_code "DRAFT | KYC_PENDING | VERIFIED | ACTIVE | SUSPENDED | TERMINATED"
        varchar active_code "ACTV | INACTV"
        varchar kyc_status "PENDING | VERIFIED | SKIPPED | REJECTED"
        varchar workflow_step
        bigint version
    }

    party_role {
        bigserial id PK
        varchar reference_id UK "PROLE..."
        bigint party_id FK
        varchar role_code "CUSTOMER | SELLER | PARTNER | CREATOR | INFLUENCER"
        varchar status_code
        varchar active_code
    }

    party_user {
        bigserial id PK
        varchar reference_id UK "PUSER..."
        bigint party_id FK
        bigint user_id "External IAM User ID"
        varchar user_reference_id "External IAM Ref ID"
        varchar relation_code "OWNER | ADMIN | MEMBER | CONTACT"
        varchar status_code
        varchar active_code
    }

    party_relation {
        bigserial id PK
        varchar reference_id UK "PREL..."
        bigint from_party_id FK
        varchar from_role_code
        bigint to_party_id FK
        varchar to_role_code
        varchar relation_code "OWNS | SUBSIDIARY_OF | MANAGES | PARTNERS_WITH | ..."
        timestamp effective_from
        timestamp effective_to
        varchar status_code
    }

    party_address {
        bigserial id PK
        varchar reference_id UK "PADDR..."
        bigint party_id FK
        varchar address_type "RESIDENTIAL | BUSINESS | BILLING | SHIPPING | REGISTERED"
        varchar address_line1
        varchar city
        varchar country_code
        boolean is_primary
    }

    party_contact {
        bigserial id PK
        varchar reference_id UK "PCONT..."
        bigint party_id FK
        varchar contact_type "EMAIL | MOBILE | PHONE"
        varchar contact_value
        boolean is_primary
        boolean is_verified
    }

    party_audit {
        bigserial id PK
        varchar reference_id UK "PAUD..."
        bigint party_id FK
        varchar event_type
        varchar event_name
        varchar actor
        jsonb old_data
        jsonb new_data
        jsonb changed_fields
    }
```

### 3.2 Reference ID Convention
Every domain entity carries a human-readable, non-enumerable reference ID generated according to:
`[PREFIX][yyyyMMddHHmmss][4-HEX-RANDOM]`

Prefixes:
- `PTY` &mdash; Party
- `PROLE` &mdash; Party Role
- `PUSER` &mdash; Party User Association
- `PREL` &mdash; Party Relationship
- `PADDR` &mdash; Party Address
- `PCONT` &mdash; Party Contact
- `PAUD` &mdash; Party Audit

---

## 4. Multi-Role Ecosystem & Dynamic Capabilities

A single party can hold multiple business roles simultaneously:
1. **CUSTOMER**: Can make purchases, save payment methods, manage delivery addresses.
2. **SELLER**: Can list products in catalogs, operate merchant storefronts, process order fulfillments.
3. **PARTNER**: Can integrate external software, provide logistics/courier fulfillment, or manage white-label operations.
4. **CREATOR**: Can publish digital assets, courses, designs, and merchandise templates.
5. **INFLUENCER**: Can participate in affiliate referral programs and social campaigns.

Roles can be assigned, activated, or revoked independently without affecting other roles held by the same party.

---

## 5. KYC & Onboarding Finite State Machine

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Party Created (autoActivate=false)
    [*] --> ACTIVE : Party Created (autoActivate=true)

    DRAFT --> KYC_PENDING : SUBMIT_KYC
    KYC_PENDING --> VERIFIED : APPROVE_KYC
    KYC_PENDING --> DRAFT : REJECT_KYC

    VERIFIED --> ACTIVE : ACTIVATE
    ACTIVE --> SUSPENDED : SUSPEND
    SUSPENDED --> ACTIVE : REACTIVATE

    ACTIVE --> TERMINATED : TERMINATE
    SUSPENDED --> TERMINATED : TERMINATE
    DRAFT --> TERMINATED : TERMINATE
    TERMINATED --> [*]
```

---

## 6. API Architecture (100% POST-Only Invariant)

To guarantee idempotency enforcement, secure non-caching in browser proxies, audit correlation propagation, and uniform telemetry handling, **100% of endpoints across Party Service are POST-only**:

| Endpoint | Request Body | Response Envelope | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/v1/party/create` | `CreatePartyRequest` | `ApiResponse<Party>` | Provisions new Person or Entity |
| `/api/v1/party/update` | `UpdatePartyRequest` | `ApiResponse<Party>` | Updates displayName and legalName |
| `/api/v1/party/detail` | `{ referenceId }` | `ApiResponse<Party>` | Fetches full party with child collections |
| `/api/v1/party/search` | `PartySearchRequest` | `ApiResponse<PageDto<PartySummary>>` | Multi-filter pagination search |
| `/api/v1/party/stats` | `{}` | `ApiResponse<PartyStats>` | Totals by type, status and role, plus `dailyGrowth` (parties added and running total for each of the last 30 days) |
| `/api/v1/party/status` | `PartyStatusRequest` | `ApiResponse<Party>` | Updates lifecycle status with audit notes |
| `/api/v1/party/role/assign` | `AssignPartyRoleRequest` | `ApiResponse<PartyRole>` | Assigns new business role |
| `/api/v1/party/role/revoke` | `RevokePartyRoleRequest` | `ApiResponse<PartyRole>` | Revokes business role |
| `/api/v1/party/role/list` | `{ partyReferenceId }` | `ApiResponse<PartyRole[]>` | Lists all assigned roles |
| `/api/v1/party/user/associate` | `AssociatePartyUserRequest` | `ApiResponse<PartyUser>` | Binds IAM user delegation |
| `/api/v1/party/user/unassociate` | `UnassociatePartyUserRequest` | `ApiResponse<PartyUser>` | Removes IAM user delegation |
| `/api/v1/party/user/search` | `{ partyReferenceId, ... }` | `ApiResponse<PageDto<PartyUser>>` | Searches party-user delegations |
| `/api/v1/party/address/save` | `SavePartyAddressRequest` | `ApiResponse<PartyAddress>` | Adds/updates address |
| `/api/v1/party/address/delete` | `{ referenceId }` | `ApiResponse<void>` | Soft deletes address |
| `/api/v1/party/contact/save` | `SavePartyContactRequest` | `ApiResponse<PartyContact>` | Adds/updates contact |
| `/api/v1/party/contact/delete` | `{ referenceId }` | `ApiResponse<void>` | Soft deletes contact |
| `/api/v1/party/relation/create` | `CreatePartyRelationRequest` | `ApiResponse<PartyRelation>` | Creates directional relationship |
| `/api/v1/party/relation/status` | `{ referenceId, statusCode, version }`| `ApiResponse<PartyRelation>` | Updates relationship status |
| `/api/v1/party/relation/detail` | `{ referenceId }` | `ApiResponse<PartyRelation>` | Fetches relationship details |
| `/api/v1/party/relation/search` | `PartyRelationSearchRequest` | `ApiResponse<PageDto<PartyRelation>>` | Searches relations |
| `/api/v1/party/relation/validate` | `CreatePartyRelationRequest` | `ApiResponse<{ valid, issues }>` | Pre-flight dry run validation |
| `/api/v1/party/network/search` | `PartyNetworkSearchRequest` | `ApiResponse<PartyNetworkSearchResponse>` | Retrieve network topology for a pivot party and its depth-N relationships |
| `/api/v1/party/network/detail` | `PartyNetworkDetailRequest` | `ApiResponse<PartyNetworkDetailResponse>` | Fetch detailed network graph nodes and edges |
| `/api/v1/party/network/validate` | `ValidateNetworkRelationRequest` | `ApiResponse<ValidateNetworkRelationResponse>` | Pre-flight dry-run validation of proposed relationship |
| `/api/v1/party/onboard` | `OnboardPartyRequest` | `ApiResponse<PartyResponse>` | Simplified onboarding entry point creating party with initial roles |
| `/api/v1/party/audit/search` | `{ partyReferenceId, ... }` | `ApiResponse<PageDto<PartyAudit>>` | Searches immutable audit trail |

---

## 7. Frontend UI Architecture (Angular 19 Pure SCSS)

The UI integrates seamlessly into the unified platform shell without third-party utility frameworks like Tailwind CSS, utilizing pure SCSS design tokens, signals, and standalone components:

1. **Party Dashboard (`/parties/dashboard`)**:
   - Executive header with live status indicators and real-time refresh.
   - High-Tech Orbital Loading Spinner during telemetry synchronizations.
   - 4 High-Impact KPI stat cards (Total Parties, Persons vs Entities, KYC Reviews Pending, Business Roles).
   - Multi-role distribution progress charts.
   - 4-stage visual funnel tracker (Draft &rarr; KYC Pending &rarr; Verified &rarr; Active).
   - Recently registered parties data table with quick access links.
2. **Directory & Search (`/parties`)**:
   - Filter bar with search by name/refId, Type filter (`PERSON`/`ENTITY`), Role filter, and Lifecycle Status filter.
   - Reusable `DataTableComponent` with custom cell templates, status badges, and action buttons.
   - Quick Status Update modal and Role Assignment modal.
3. **8-Step Registration Wizard (`/parties/create`)**:
   - Step 1: Party Classification (visual Person vs Legal Entity cards).
   - Step 2: Identity & Legal Information (display and legal names).
   - Step 3: Business Roles Assignment (Customer, Seller, Partner, Creator, Influencer multi-selection).
   - Step 4: Communication Channels (Email, Phone, Mobile).
   - Step 5: Headquarters / Residential Postal Address.
   - Step 6: IAM User Delegation Binding (`OWNER`, `ADMIN`, `MEMBER`, `CONTACT`).
   - Step 7: Governance & Immediate Activation Toggle.
   - Step 8: Comprehensive Review and Provisioning Submission.
4. **Party Detail (`/parties/:id`)**:
   - Executive profile banner with type icon, name, copyable IDs, and status pills.
   - 8 Tab navigation: Overview, Roles, Users, Contacts, Addresses, Relationships, Workflow Engine, and Audit Trail.
   - Interactive modals for role assignment, user binding, contact/address addition, relationship creation, and workflow state progression.
5. **Relationship Network Explorer (`/parties/relationships`)**:
   - Visual node-and-link network cards showing source party, directional relationship semantics, and target party.
   - Interactive dry-run relationship validator testing self-relationship constraints and role compatibility before submission.
6. **KYC & Onboarding Pipeline (`/parties/onboarding`)**:
   - 4-Column Kanban workflow board (`Draft Initial`, `KYC Under Review`, `KYC Verified`, `Active Participants`).
   - Direct action triggers ("Submit for KYC", "Approve", "Reject", "Activate Platform Access", "Suspend").
