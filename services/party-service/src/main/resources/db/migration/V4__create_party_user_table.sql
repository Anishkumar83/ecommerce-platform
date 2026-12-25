-- V4__create_party_user_table.sql
-- Create party_user table linking Identity Service IAM users without cross-service DB foreign keys

CREATE TABLE IF NOT EXISTS party_mgmt.party_user (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    party_id BIGINT NOT NULL REFERENCES party_mgmt.party(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL,
    user_reference_id VARCHAR(100) NOT NULL,
    relation_code VARCHAR(50) NOT NULL,
    status_code VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    updated_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT uq_party_user_assoc UNIQUE (party_id, user_id, relation_code),
    CONSTRAINT chk_party_user_rel CHECK (relation_code IN ('OWNER', 'ADMIN', 'MEMBER', 'CONTACT')),
    CONSTRAINT chk_party_user_active CHECK (active_code IN ('ACTV', 'INACTV'))
);
