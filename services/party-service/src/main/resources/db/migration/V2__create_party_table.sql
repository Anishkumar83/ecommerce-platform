-- V2__create_party_table.sql
-- Create base party table for platform participants

CREATE TABLE IF NOT EXISTS party_mgmt.party (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    type_code VARCHAR(30) NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    legal_name VARCHAR(255),
    status_code VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    kyc_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    workflow_step VARCHAR(50) NOT NULL DEFAULT 'BASIC_INFO',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    updated_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT chk_party_type CHECK (type_code IN ('PERSON', 'ENTITY')),
    CONSTRAINT chk_party_status CHECK (status_code IN ('DRAFT', 'KYC_PENDING', 'VERIFIED', 'ACTIVE', 'SUSPENDED', 'TERMINATED')),
    CONSTRAINT chk_party_active CHECK (active_code IN ('ACTV', 'INACTV')),
    CONSTRAINT chk_party_kyc CHECK (kyc_status IN ('PENDING', 'VERIFIED', 'SKIPPED', 'REJECTED'))
);
