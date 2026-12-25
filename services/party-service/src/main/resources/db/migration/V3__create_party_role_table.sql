-- V3__create_party_role_table.sql
-- Create party_role table to support multiple simultaneous business roles

CREATE TABLE IF NOT EXISTS party_mgmt.party_role (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    party_id BIGINT NOT NULL REFERENCES party_mgmt.party(id) ON DELETE CASCADE,
    role_code VARCHAR(50) NOT NULL,
    status_code VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    updated_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT uq_party_role_composite UNIQUE (party_id, role_code),
    CONSTRAINT chk_party_role_code CHECK (role_code IN ('CUSTOMER', 'PARTNER', 'CREATOR', 'INFLUENCER', 'SELLER')),
    CONSTRAINT chk_party_role_active CHECK (active_code IN ('ACTV', 'INACTV'))
);
