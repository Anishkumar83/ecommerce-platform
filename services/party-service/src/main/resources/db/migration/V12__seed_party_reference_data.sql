-- V12__seed_party_reference_data.sql
-- Seed initial representative parties, roles, addresses, contacts, and relationships

-- 1. Parties
INSERT INTO party_mgmt.party (id, reference_id, type_code, display_name, legal_name, status_code, active_code, kyc_status, workflow_step, version, created_at, updated_at, created_by, updated_by)
VALUES
(1, 'PTY20260926000001A1', 'PERSON', 'Sarah Jenkins', 'Sarah Jenkins', 'ACTIVE', 'ACTV', 'VERIFIED', 'COMPLETED', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(2, 'PTY20260926000002B2', 'ENTITY', 'Apex Commerce LLC', 'Apex Commercial Solutions International LLC', 'ACTIVE', 'ACTV', 'VERIFIED', 'COMPLETED', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(3, 'PTY20260926000003C3', 'PERSON', 'Liam Sterling', 'Liam Sterling', 'ACTIVE', 'ACTV', 'VERIFIED', 'COMPLETED', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(4, 'PTY20260926000004D4', 'ENTITY', 'Quantum Media Agency', 'Quantum Global Media & Talent Partners Inc.', 'ACTIVE', 'ACTV', 'VERIFIED', 'COMPLETED', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(5, 'PTY20260926000005E5', 'PERSON', 'Elena Rostova', 'Elena Rostova', 'KYC_PENDING', 'ACTV', 'PENDING', 'KYC_SUBMITTED', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM')
ON CONFLICT (id) DO NOTHING;

SELECT setval('party_mgmt.party_id_seq', (SELECT MAX(id) FROM party_mgmt.party));

-- 2. Party Roles
INSERT INTO party_mgmt.party_role (id, reference_id, party_id, role_code, status_code, active_code, version, created_at, updated_at, created_by, updated_by)
VALUES
(1, 'PROLE2026092600000101', 1, 'CREATOR', 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(2, 'PROLE2026092600000102', 1, 'CUSTOMER', 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(3, 'PROLE2026092600000201', 2, 'SELLER', 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(4, 'PROLE2026092600000202', 2, 'PARTNER', 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(5, 'PROLE2026092600000301', 3, 'INFLUENCER', 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(6, 'PROLE2026092600000401', 4, 'PARTNER', 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(7, 'PROLE2026092600000501', 5, 'CUSTOMER', 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM')
ON CONFLICT (id) DO NOTHING;

SELECT setval('party_mgmt.party_role_id_seq', (SELECT MAX(id) FROM party_mgmt.party_role));

-- 3. Party Users (linking external IAM users without DB foreign keys)
INSERT INTO party_mgmt.party_user (id, reference_id, party_id, user_id, user_reference_id, relation_code, status_code, active_code, version, created_at, updated_at, created_by, updated_by)
VALUES
(1, 'PUSER2026092600000101', 1, 2, 'USR20260926000002F2', 'OWNER', 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(2, 'PUSER2026092600000201', 2, 1, 'USR20260926000001E1', 'ADMIN', 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(3, 'PUSER2026092600000401', 4, 1, 'USR20260926000001E1', 'OWNER', 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM')
ON CONFLICT (id) DO NOTHING;

SELECT setval('party_mgmt.party_user_id_seq', (SELECT MAX(id) FROM party_mgmt.party_user));

-- 4. Party Addresses
INSERT INTO party_mgmt.party_address (id, reference_id, party_id, address_type, address_line1, address_line2, city, state, postal_code, country_code, is_primary, status_code, active_code, version, created_at, updated_at, created_by, updated_by)
VALUES
(1, 'PADDR2026092600000101', 1, 'RESIDENTIAL', '742 Evergreen Terrace', NULL, 'Springfield', 'OR', '97477', 'USA', TRUE, 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(2, 'PADDR2026092600000201', 2, 'BUSINESS', '100 Enterprise Way', 'Floor 12, Suite 1200', 'San Francisco', 'CA', '94105', 'USA', TRUE, 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(3, 'PADDR2026092600000401', 4, 'REGISTERED', '450 Lexington Avenue', 'Suite 800', 'New York', 'NY', '10017', 'USA', TRUE, 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM')
ON CONFLICT (id) DO NOTHING;

SELECT setval('party_mgmt.party_address_id_seq', (SELECT MAX(id) FROM party_mgmt.party_address));

-- 5. Party Contacts
INSERT INTO party_mgmt.party_contact (id, reference_id, party_id, contact_type, contact_value, is_primary, is_verified, status_code, active_code, version, created_at, updated_at, created_by, updated_by)
VALUES
(1, 'PCONT2026092600000101', 1, 'EMAIL', 'sarah.jenkins@creatorhub.io', TRUE, TRUE, 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(2, 'PCONT2026092600000102', 1, 'MOBILE', '+15550192834', FALSE, TRUE, 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(3, 'PCONT2026092600000201', 2, 'EMAIL', 'contact@apexcommerce.com', TRUE, TRUE, 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(4, 'PCONT2026092600000301', 3, 'EMAIL', 'liam@sterlingmedia.tv', TRUE, TRUE, 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(5, 'PCONT2026092600000401', 4, 'EMAIL', 'partnerships@quantumtalent.com', TRUE, TRUE, 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM')
ON CONFLICT (id) DO NOTHING;

SELECT setval('party_mgmt.party_contact_id_seq', (SELECT MAX(id) FROM party_mgmt.party_contact));

-- 6. Party Relations (Role-Aware)
INSERT INTO party_mgmt.party_relation (id, reference_id, from_party_id, from_role_code, to_party_id, to_role_code, relation_code, effective_from, effective_to, metadata, status_code, active_code, version, created_at, updated_at, created_by, updated_by)
VALUES
(1, 'PREL2026092600000101', 1, 'CREATOR', 2, 'SELLER', 'COLLABORATES_WITH', CURRENT_TIMESTAMP, NULL, '{"commission_pct": 12.5, "contract_tier": "PREMIUM"}'::jsonb, 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(2, 'PREL2026092600000201', 3, 'INFLUENCER', 4, 'PARTNER', 'REPRESENTED_BY', CURRENT_TIMESTAMP, NULL, '{"exclusive": true, "territory": "GLOBAL"}'::jsonb, 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM'),
(3, 'PREL2026092600000301', 2, 'SELLER', 4, 'PARTNER', 'SUBSIDIARY_OF', CURRENT_TIMESTAMP, NULL, '{"ownership_pct": 51.0}'::jsonb, 'ACTIVE', 'ACTV', 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'SYSTEM', 'SYSTEM')
ON CONFLICT (id) DO NOTHING;

SELECT setval('party_mgmt.party_relation_id_seq', (SELECT MAX(id) FROM party_mgmt.party_relation));

-- 7. Party Audit initial records
INSERT INTO party_mgmt.party_audit (id, reference_id, party_id, event_type, event_name, entity_type, entity_id, actor, source, correlation_id, execution_id, old_data, new_data, changed_fields, created_at)
VALUES
(1, 'PAUD2026092600000101', 1, 'PARTY_CREATED', 'Initial party provisioning', 'PARTY', 'PTY20260926000001A1', 'SYSTEM', 'MIGRATION', 'corr-seed-01', 'exec-seed-01', NULL, '{"displayName": "Sarah Jenkins", "typeCode": "PERSON"}'::jsonb, '["all"]'::jsonb, CURRENT_TIMESTAMP),
(2, 'PAUD2026092600000201', 2, 'PARTY_CREATED', 'Initial party provisioning', 'PARTY', 'PTY20260926000002B2', 'SYSTEM', 'MIGRATION', 'corr-seed-02', 'exec-seed-02', NULL, '{"displayName": "Apex Commerce LLC", "typeCode": "ENTITY"}'::jsonb, '["all"]'::jsonb, CURRENT_TIMESTAMP)
ON CONFLICT (id) DO NOTHING;

SELECT setval('party_mgmt.party_audit_id_seq', (SELECT MAX(id) FROM party_mgmt.party_audit));
