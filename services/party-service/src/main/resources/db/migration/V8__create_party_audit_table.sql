-- V8__create_party_audit_table.sql
-- Create append-only party_audit table capturing entity state changes with JSONB diffs

CREATE TABLE IF NOT EXISTS party_mgmt.party_audit (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    party_id BIGINT REFERENCES party_mgmt.party(id) ON DELETE SET NULL,
    event_type VARCHAR(50) NOT NULL,
    event_name VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id VARCHAR(100) NOT NULL,
    actor VARCHAR(100) NOT NULL,
    source VARCHAR(50) NOT NULL,
    correlation_id VARCHAR(100),
    execution_id VARCHAR(100),
    old_data JSONB,
    new_data JSONB,
    changed_fields JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
