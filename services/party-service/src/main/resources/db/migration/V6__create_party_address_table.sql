-- V6__create_party_address_table.sql
-- Create party_address table for party locations

CREATE TABLE IF NOT EXISTS party_mgmt.party_address (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    party_id BIGINT NOT NULL REFERENCES party_mgmt.party(id) ON DELETE CASCADE,
    address_type VARCHAR(30) NOT NULL,
    address_line1 VARCHAR(255) NOT NULL,
    address_line2 VARCHAR(255),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100),
    postal_code VARCHAR(20) NOT NULL,
    country_code VARCHAR(3) NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    status_code VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    updated_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    CONSTRAINT chk_party_address_type CHECK (address_type IN ('RESIDENTIAL', 'BUSINESS', 'BILLING', 'SHIPPING', 'REGISTERED')),
    CONSTRAINT chk_party_address_active CHECK (active_code IN ('ACTV', 'INACTV'))
);
