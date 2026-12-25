-- V5__create_party_relation_table.sql
-- Create role-aware party_relation table for inter-party business relationships

CREATE TABLE IF NOT EXISTS party_mgmt.party_relation (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    from_party_id BIGINT NOT NULL REFERENCES party_mgmt.party(id) ON DELETE CASCADE,
    from_role_code VARCHAR(50) NOT NULL,
    to_party_id BIGINT NOT NULL REFERENCES party_mgmt.party(id) ON DELETE CASCADE,
    to_role_code VARCHAR(50) NOT NULL,
    relation_code VARCHAR(50) NOT NULL,
    effective_from TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    effective_to TIMESTAMPTZ,
    metadata JSONB,
    status_code VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    updated_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT chk_party_rel_dates CHECK (effective_to IS NULL OR effective_to >= effective_from),
    CONSTRAINT chk_party_rel_active CHECK (active_code IN ('ACTV', 'INACTV'))
);
