-- V7__create_party_contact_table.sql
-- Create party_contact table for party communication channels

CREATE TABLE IF NOT EXISTS party_mgmt.party_contact (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    party_id BIGINT NOT NULL REFERENCES party_mgmt.party(id) ON DELETE CASCADE,
    contact_type VARCHAR(30) NOT NULL,
    contact_value VARCHAR(255) NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    status_code VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    updated_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT chk_party_contact_type CHECK (contact_type IN ('EMAIL', 'MOBILE', 'PHONE')),
    CONSTRAINT chk_party_contact_active CHECK (active_code IN ('ACTV', 'INACTV'))
);
