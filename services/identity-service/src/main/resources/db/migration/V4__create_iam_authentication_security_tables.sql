-- V4__create_iam_authentication_security_tables.sql
-- Refresh tokens, login attempts, and authentication audit tables

CREATE TABLE IF NOT EXISTS identity.iam_refresh_token (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL REFERENCES identity.iam_user(id) ON DELETE CASCADE,
    token_hash VARCHAR(500) NOT NULL UNIQUE,
    issued_at TIMESTAMP NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP,
    status_code VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    client_type VARCHAR(50),
    device_id VARCHAR(255),
    ip_address INET,
    user_agent VARCHAR(1000),
    version BIGINT NOT NULL DEFAULT 0,
    created_by BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_iam_refresh_token_status CHECK (status_code IN ('ACTIVE', 'REVOKED', 'EXPIRED')),
    CONSTRAINT chk_iam_refresh_token_active CHECK (active_code IN ('ACTV', 'INAC'))
);

CREATE TABLE IF NOT EXISTS identity.iam_login_attempt (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    user_id BIGINT REFERENCES identity.iam_user(id) ON DELETE SET NULL,
    username VARCHAR(150),
    attempt_type VARCHAR(50) NOT NULL,
    result_code VARCHAR(50) NOT NULL,
    failure_reason_code VARCHAR(100),
    ip_address INET,
    user_agent VARCHAR(1000),
    attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS identity.iam_auth_audit (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    user_id BIGINT REFERENCES identity.iam_user(id) ON DELETE SET NULL,
    event_code VARCHAR(100) NOT NULL,
    result_code VARCHAR(50) NOT NULL,
    source VARCHAR(100),
    ip_address INET,
    user_agent VARCHAR(1000),
    correlation_id VARCHAR(100),
    metadata_json JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
