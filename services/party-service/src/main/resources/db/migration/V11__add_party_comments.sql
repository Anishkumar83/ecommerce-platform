-- V11__add_party_comments.sql
-- Comprehensive PostgreSQL COMMENT statements for all tables and columns in party_mgmt

-- party table comments
COMMENT ON TABLE party_mgmt.party IS 'Represents a real-world participant (individual person or organizational entity) in the platform.';
COMMENT ON COLUMN party_mgmt.party.id IS 'Internal surrogate auto-incrementing primary key.';
COMMENT ON COLUMN party_mgmt.party.reference_id IS 'Unique public business reference identifier used in APIs and cross-service calls (PTY...).';
COMMENT ON COLUMN party_mgmt.party.type_code IS 'Party discriminator code: PERSON or ENTITY.';
COMMENT ON COLUMN party_mgmt.party.display_name IS 'Common commercial or personal display name for UI presentation.';
COMMENT ON COLUMN party_mgmt.party.legal_name IS 'Official legally registered entity name or full legal name for compliance and taxation.';
COMMENT ON COLUMN party_mgmt.party.status_code IS 'Current party lifecycle state (DRAFT, KYC_PENDING, VERIFIED, ACTIVE, SUSPENDED, TERMINATED).';
COMMENT ON COLUMN party_mgmt.party.active_code IS 'Operational status indicator (ACTV or INACTV).';
COMMENT ON COLUMN party_mgmt.party.kyc_status IS 'Know-Your-Customer identity verification status (PENDING, VERIFIED, SKIPPED, REJECTED).';
COMMENT ON COLUMN party_mgmt.party.workflow_step IS 'Current milestone in onboarding workflow.';
COMMENT ON COLUMN party_mgmt.party.version IS 'Optimistic locking concurrency version number.';
COMMENT ON COLUMN party_mgmt.party.created_at IS 'UTC timestamp when this party record was created.';
COMMENT ON COLUMN party_mgmt.party.updated_at IS 'UTC timestamp when this party record was last modified.';
COMMENT ON COLUMN party_mgmt.party.created_by IS 'Actor or service principal responsible for creating this party.';
COMMENT ON COLUMN party_mgmt.party.updated_by IS 'Actor or service principal responsible for last modifying this party.';

-- party_role table comments
COMMENT ON TABLE party_mgmt.party_role IS 'Represents a business capacity (e.g. CUSTOMER, SELLER, CREATOR) assumed by a party.';
COMMENT ON COLUMN party_mgmt.party_role.id IS 'Internal surrogate primary key for the party role assignment.';
COMMENT ON COLUMN party_mgmt.party_role.reference_id IS 'Unique public business reference identifier for the role (PROLE...).';
COMMENT ON COLUMN party_mgmt.party_role.party_id IS 'Foreign key referencing the parent party in party_mgmt.party.';
COMMENT ON COLUMN party_mgmt.party_role.role_code IS 'Business role classification code (CUSTOMER, PARTNER, CREATOR, INFLUENCER, SELLER).';
COMMENT ON COLUMN party_mgmt.party_role.status_code IS 'Status of this role assignment (ACTIVE or INACTIVE).';
COMMENT ON COLUMN party_mgmt.party_role.active_code IS 'Operational active flag (ACTV or INACTV).';
COMMENT ON COLUMN party_mgmt.party_role.version IS 'Optimistic locking concurrency version number.';
COMMENT ON COLUMN party_mgmt.party_role.created_at IS 'UTC timestamp when this role was assigned.';
COMMENT ON COLUMN party_mgmt.party_role.updated_at IS 'UTC timestamp when this role was last updated.';
COMMENT ON COLUMN party_mgmt.party_role.created_by IS 'Actor or service principal responsible for creating this role.';
COMMENT ON COLUMN party_mgmt.party_role.updated_by IS 'Actor or service principal responsible for modifying this role.';

-- party_user table comments
COMMENT ON TABLE party_mgmt.party_user IS 'Links Identity Service IAM users to a party with designated authority. No cross-service DB FK.';
COMMENT ON COLUMN party_mgmt.party_user.id IS 'Internal surrogate primary key for the party-user link.';
COMMENT ON COLUMN party_mgmt.party_user.reference_id IS 'Unique public reference identifier for the association (PUSER...).';
COMMENT ON COLUMN party_mgmt.party_user.party_id IS 'Foreign key referencing party_mgmt.party.';
COMMENT ON COLUMN party_mgmt.party_user.user_id IS 'Numeric ID of the user in Identity Service (external reference).';
COMMENT ON COLUMN party_mgmt.party_user.user_reference_id IS 'Business reference ID of the user in Identity Service (USR...).';
COMMENT ON COLUMN party_mgmt.party_user.relation_code IS 'Authority relationship code (OWNER, ADMIN, MEMBER, CONTACT).';
COMMENT ON COLUMN party_mgmt.party_user.status_code IS 'Lifecycle status of this user link.';
COMMENT ON COLUMN party_mgmt.party_user.active_code IS 'Operational active flag (ACTV or INACTV).';
COMMENT ON COLUMN party_mgmt.party_user.version IS 'Optimistic locking concurrency version number.';
COMMENT ON COLUMN party_mgmt.party_user.created_at IS 'UTC timestamp when this user association was created.';
COMMENT ON COLUMN party_mgmt.party_user.updated_at IS 'UTC timestamp when this user association was last updated.';
COMMENT ON COLUMN party_mgmt.party_user.created_by IS 'Actor that associated the user.';
COMMENT ON COLUMN party_mgmt.party_user.updated_by IS 'Actor that modified the association.';

-- party_relation table comments
COMMENT ON TABLE party_mgmt.party_relation IS 'Role-aware directed relationship between two parties in specified business roles.';
COMMENT ON COLUMN party_mgmt.party_relation.id IS 'Internal surrogate primary key for the relationship.';
COMMENT ON COLUMN party_mgmt.party_relation.reference_id IS 'Unique public reference identifier for the relation (PREL...).';
COMMENT ON COLUMN party_mgmt.party_relation.from_party_id IS 'Source party foreign key referencing party_mgmt.party.';
COMMENT ON COLUMN party_mgmt.party_relation.from_role_code IS 'Role code in which the source party participates.';
COMMENT ON COLUMN party_mgmt.party_relation.to_party_id IS 'Target party foreign key referencing party_mgmt.party.';
COMMENT ON COLUMN party_mgmt.party_relation.to_role_code IS 'Role code in which the target party participates.';
COMMENT ON COLUMN party_mgmt.party_relation.relation_code IS 'Relationship type code (COLLABORATES_WITH, REPRESENTED_BY, REFERRED_BY, MANAGES, OWNED_BY, SUBSIDIARY_OF).';
COMMENT ON COLUMN party_mgmt.party_relation.effective_from IS 'UTC timestamp when this relationship begins to take effect.';
COMMENT ON COLUMN party_mgmt.party_relation.effective_to IS 'UTC timestamp when this relationship expires or was terminated (NULL if indefinitely active).';
COMMENT ON COLUMN party_mgmt.party_relation.metadata IS 'Extensible JSONB payload containing contract terms, commission percentages, or operational notes.';
COMMENT ON COLUMN party_mgmt.party_relation.status_code IS 'Lifecycle status of this relationship (ACTIVE or INACTIVE).';
COMMENT ON COLUMN party_mgmt.party_relation.active_code IS 'Operational active flag (ACTV or INACTV).';
COMMENT ON COLUMN party_mgmt.party_relation.version IS 'Optimistic locking concurrency version number.';
COMMENT ON COLUMN party_mgmt.party_relation.created_at IS 'UTC timestamp when relation was established.';
COMMENT ON COLUMN party_mgmt.party_relation.updated_at IS 'UTC timestamp when relation was last modified.';
COMMENT ON COLUMN party_mgmt.party_relation.created_by IS 'Actor that created the relationship.';
COMMENT ON COLUMN party_mgmt.party_relation.updated_by IS 'Actor that modified the relationship.';

-- party_address table comments
COMMENT ON TABLE party_mgmt.party_address IS 'Physical, billing, shipping, and registered legal locations associated with a party.';
COMMENT ON COLUMN party_mgmt.party_address.id IS 'Internal surrogate primary key for the address entry.';
COMMENT ON COLUMN party_mgmt.party_address.reference_id IS 'Unique public reference identifier for the address (PADDR...).';
COMMENT ON COLUMN party_mgmt.party_address.party_id IS 'Foreign key referencing party_mgmt.party.';
COMMENT ON COLUMN party_mgmt.party_address.address_type IS 'Address purpose: RESIDENTIAL, BUSINESS, BILLING, SHIPPING, or REGISTERED.';
COMMENT ON COLUMN party_mgmt.party_address.address_line1 IS 'Primary street address line.';
COMMENT ON COLUMN party_mgmt.party_address.address_line2 IS 'Secondary street address line (apartment, suite, unit).';
COMMENT ON COLUMN party_mgmt.party_address.city IS 'City, town, or locality name.';
COMMENT ON COLUMN party_mgmt.party_address.state IS 'State, province, prefecture, or administrative region.';
COMMENT ON COLUMN party_mgmt.party_address.postal_code IS 'Postal code or ZIP code.';
COMMENT ON COLUMN party_mgmt.party_address.country_code IS 'ISO-3166-1 alpha-2 or alpha-3 country code.';
COMMENT ON COLUMN party_mgmt.party_address.is_primary IS 'Flag indicating whether this is the default address for its type.';
COMMENT ON COLUMN party_mgmt.party_address.status_code IS 'Status of this address.';
COMMENT ON COLUMN party_mgmt.party_address.active_code IS 'Operational active flag (ACTV or INACTV).';
COMMENT ON COLUMN party_mgmt.party_address.version IS 'Optimistic locking concurrency version number.';
COMMENT ON COLUMN party_mgmt.party_address.created_at IS 'UTC timestamp when address was recorded.';
COMMENT ON COLUMN party_mgmt.party_address.updated_at IS 'UTC timestamp when address was last modified.';
COMMENT ON COLUMN party_mgmt.party_address.created_by IS 'Actor that created the address.';
COMMENT ON COLUMN party_mgmt.party_address.updated_by IS 'Actor that updated the address.';

-- party_contact table comments
COMMENT ON TABLE party_mgmt.party_contact IS 'Communication endpoints (email, phone, mobile) associated with a party.';
COMMENT ON COLUMN party_mgmt.party_contact.id IS 'Internal surrogate primary key for the contact entry.';
COMMENT ON COLUMN party_mgmt.party_contact.reference_id IS 'Unique public reference identifier for the contact (PCONT...).';
COMMENT ON COLUMN party_mgmt.party_contact.party_id IS 'Foreign key referencing party_mgmt.party.';
COMMENT ON COLUMN party_mgmt.party_contact.contact_type IS 'Channel classification: EMAIL, MOBILE, or PHONE.';
COMMENT ON COLUMN party_mgmt.party_contact.contact_value IS 'Normalized contact value (e.g. email address, E.164 phone number).';
COMMENT ON COLUMN party_mgmt.party_contact.is_primary IS 'Flag indicating whether this is the default contact for this channel.';
COMMENT ON COLUMN party_mgmt.party_contact.is_verified IS 'Flag indicating whether this contact endpoint has been verified.';
COMMENT ON COLUMN party_mgmt.party_contact.status_code IS 'Status of this contact.';
COMMENT ON COLUMN party_mgmt.party_contact.active_code IS 'Operational active flag (ACTV or INACTV).';
COMMENT ON COLUMN party_mgmt.party_contact.version IS 'Optimistic locking concurrency version number.';
COMMENT ON COLUMN party_mgmt.party_contact.created_at IS 'UTC timestamp when contact was recorded.';
COMMENT ON COLUMN party_mgmt.party_contact.updated_at IS 'UTC timestamp when contact was last modified.';
COMMENT ON COLUMN party_mgmt.party_contact.created_by IS 'Actor that created the contact.';
COMMENT ON COLUMN party_mgmt.party_contact.updated_by IS 'Actor that updated the contact.';

-- party_audit table comments
COMMENT ON TABLE party_mgmt.party_audit IS 'Immutable chronological ledger of mutations for compliance and tracking.';
COMMENT ON COLUMN party_mgmt.party_audit.id IS 'Internal surrogate primary key for the audit entry.';
COMMENT ON COLUMN party_mgmt.party_audit.reference_id IS 'Unique public reference identifier for the audit event (PAUD...).';
COMMENT ON COLUMN party_mgmt.party_audit.party_id IS 'Optional party reference associated with the mutation.';
COMMENT ON COLUMN party_mgmt.party_audit.event_type IS 'Category of event (e.g. PARTY_CREATED, ROLE_ASSIGNED, STATUS_CHANGED).';
COMMENT ON COLUMN party_mgmt.party_audit.event_name IS 'Descriptive summary title of the audit event.';
COMMENT ON COLUMN party_mgmt.party_audit.entity_type IS 'Domain entity type affected by the mutation.';
COMMENT ON COLUMN party_mgmt.party_audit.entity_id IS 'Public reference ID of the affected domain entity.';
COMMENT ON COLUMN party_mgmt.party_audit.actor IS 'User or system principal executing the operation.';
COMMENT ON COLUMN party_mgmt.party_audit.source IS 'Source system or interface: REST_API, WORKFLOW, BATCH, or SYSTEM.';
COMMENT ON COLUMN party_mgmt.party_audit.correlation_id IS 'Distributed tracing correlation identifier.';
COMMENT ON COLUMN party_mgmt.party_audit.execution_id IS 'Single request execution identifier.';
COMMENT ON COLUMN party_mgmt.party_audit.old_data IS 'JSONB snapshot of entity state prior to mutation.';
COMMENT ON COLUMN party_mgmt.party_audit.new_data IS 'JSONB snapshot of entity state after mutation.';
COMMENT ON COLUMN party_mgmt.party_audit.changed_fields IS 'JSONB array of changed field names.';
COMMENT ON COLUMN party_mgmt.party_audit.created_at IS 'UTC timestamp when the audit event occurred.';
