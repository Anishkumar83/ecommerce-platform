# Changelog

All notable changes to the E-Commerce Platform are documented in this file.

The format follows:
- **Added**: New features and architectural components.
- **Changed**: Modifications to existing functionality and architecture.
- **Fixed**: Bug fixes and error resolutions.
- **Security**: Security hardening, authentication, authorization, and auditability.
- **Database**: Schema, migrations, data modeling, indexes, and constraints.
- **UI/UX**: Frontend screens, design system, tokens, and reusable components.
- **Documentation**: Architecture specifications, schema dictionaries, and operational guides.
- **Testing**: Automated unit, integration, and end-to-end verification.

---

## [Unreleased]

### Added
#### Party Service
- Introduced dedicated **Party Service** microservice (`services/party-service`, port 8082) responsible for platform participants.
- Implemented `PERSON` and `ENTITY` party modeling with support for legal names and display names.
- Implemented multi-role assignment allowing a single party to concurrently hold roles:
  - `CUSTOMER`: End-consumer buying goods or services.
  - `PARTNER`: Channel and business partner.
  - `CREATOR`: Digital media and content creator.
  - `INFLUENCER`: Marketing affiliate and social brand ambassador.
  - `SELLER`: Merchant offering products in the catalog.
- Implemented Party-to-Identity User association without cross-service database foreign keys (`OWNER`, `ADMIN`, `MEMBER`, `CONTACT`).
- Implemented role-aware party relationships (`from_party` + `from_role` -> `to_party` + `to_role`) with effective date validity and JSONB metadata.
- Implemented party communication endpoints (Email, Mobile, Phone) with primary and verification flags.
- Implemented physical and billing party address management.
- Implemented multi-step onboarding workflow engine (`DRAFT` -> `KYC_PENDING` -> `VERIFIED` -> `ACTIVE` -> `SUSPENDED` -> `TERMINATED`) with configurable KYC skip.
- Implemented append-only immutable audit trail capturing granular field-level diffs (`old_data`, `new_data`, `changed_fields`).

#### Angular Shared Platform UI
- Added Party Dashboard (`/parties/dashboard`) featuring key participant telemetry, SVG charts, and onboarding funnels.
- Added Party Directory (`/parties`) with multi-attribute filtering, sorting, server-side pagination, and row actions.
- Added 8-step Party Creation Wizard (`/parties/create`) with conditional Person vs Entity workflows.
- Added Party Detail Workspace (`/parties/:id`) with tabbed sub-panels (Overview, Roles, Users, Contacts, Addresses, Relationships, Workflow, Audit).
- Added Party Relationship Explorer (`/parties/relationships`) with interactive graph visualization and relationship creation modal.
- Added Party Onboarding Center (`/parties/onboarding`) with workflow stepper and administrative review actions.
- Updated main sidebar and top navigation to support Party domain navigation seamlessly.

### Changed
#### Architecture & Service Boundaries
- Codified strict architectural boundary: **Identity Service** = Authentication & Authorization (IAM); **Party Service** = Platform Participants & Business Roles; **`common:data-access`** = High-performance JDBC execution infrastructure; **Angular Shared UI** = Unified Platform User Experience.
- Standardized 100% HTTP POST-only APIs across all microservices wrapped in standard `ApiResponse<T>` and `PageDto<T>` envelopes.
- Configured Vite frontend reverse proxy to route `/api/v1/party` to Party Service on port 8082 while maintaining Identity Service routes on port 8081.

### Database
- Created PostgreSQL schema `party_mgmt`.
- Introduced Flyway migrations `V1` through `V12`:
  - `V1__create_party_schema.sql`
  - `V2__create_party_table.sql`
  - `V3__create_party_role_table.sql`
  - `V4__create_party_user_table.sql`
  - `V5__create_party_relation_table.sql`
  - `V6__create_party_address_table.sql`
  - `V7__create_party_contact_table.sql`
  - `V8__create_party_audit_table.sql`
  - `V9__create_party_indexes.sql`
  - `V10__create_party_constraints.sql`
  - `V11__add_party_comments.sql`
  - `V12__seed_party_reference_data.sql`
- Added comprehensive PostgreSQL `COMMENT ON TABLE` and `COMMENT ON COLUMN` statements for all tables and attributes in `party_mgmt`.

### Documentation
- Created `docs/database/SQL_CHANGELOG.md` tracking all Flyway migrations and schema iterations.
- Created `docs/database/party-schema.md` comprehensive data dictionary with data types, nullability, defaults, constraints, and indexes.
- Created `docs/architecture/party-service-architecture.md` detailing architectural design and boundary principles.
