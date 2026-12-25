-- V9__create_party_indexes.sql
-- Create performance, composite, and partial indexes for Party Service

-- Party indexes
CREATE INDEX IF NOT EXISTS idx_party_type_status ON party_mgmt.party (type_code, status_code, active_code);
CREATE INDEX IF NOT EXISTS idx_party_display_name ON party_mgmt.party (display_name);
CREATE INDEX IF NOT EXISTS idx_party_active ON party_mgmt.party (status_code) WHERE active_code = 'ACTV';

-- Party Role indexes
CREATE INDEX IF NOT EXISTS idx_party_role_party_id ON party_mgmt.party_role (party_id);
CREATE INDEX IF NOT EXISTS idx_party_role_code ON party_mgmt.party_role (role_code);

-- Party User indexes
CREATE INDEX IF NOT EXISTS idx_party_user_party_id ON party_mgmt.party_user (party_id);
CREATE INDEX IF NOT EXISTS idx_party_user_external_uid ON party_mgmt.party_user (user_id);
CREATE INDEX IF NOT EXISTS idx_party_user_external_ref ON party_mgmt.party_user (user_reference_id);

-- Party Relation indexes
CREATE INDEX IF NOT EXISTS idx_party_rel_from ON party_mgmt.party_relation (from_party_id, from_role_code);
CREATE INDEX IF NOT EXISTS idx_party_rel_to ON party_mgmt.party_relation (to_party_id, to_role_code);
CREATE INDEX IF NOT EXISTS idx_party_rel_type ON party_mgmt.party_relation (relation_code);
CREATE INDEX IF NOT EXISTS idx_party_rel_metadata ON party_mgmt.party_relation USING gin (metadata);

-- Party Address indexes
CREATE INDEX IF NOT EXISTS idx_party_address_party_id ON party_mgmt.party_address (party_id);
CREATE INDEX IF NOT EXISTS idx_party_addr_primary ON party_mgmt.party_address (party_id, address_type) WHERE is_primary = TRUE;

-- Party Contact indexes
CREATE INDEX IF NOT EXISTS idx_party_contact_party_id ON party_mgmt.party_contact (party_id);
CREATE INDEX IF NOT EXISTS idx_party_contact_primary ON party_mgmt.party_contact (party_id, contact_type) WHERE is_primary = TRUE;
CREATE INDEX IF NOT EXISTS idx_party_contact_val ON party_mgmt.party_contact (contact_value);

-- Party Audit indexes
CREATE INDEX IF NOT EXISTS idx_party_audit_party_created ON party_mgmt.party_audit (party_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_party_audit_corr_id ON party_mgmt.party_audit (correlation_id);
CREATE INDEX IF NOT EXISTS idx_party_audit_entity ON party_mgmt.party_audit (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_party_audit_old_data ON party_mgmt.party_audit USING gin (old_data);
CREATE INDEX IF NOT EXISTS idx_party_audit_new_data ON party_mgmt.party_audit USING gin (new_data);
