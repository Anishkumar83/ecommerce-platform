-- V5__create_iam_password_tables.sql
-- Password history and password reset token tables

CREATE TABLE IF NOT EXISTS identity.iam_password_history (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL REFERENCES identity.iam_user(id) ON DELETE CASCADE,
    password_hash VARCHAR(500) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT
);

CREATE TABLE IF NOT EXISTS identity.iam_password_reset (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL REFERENCES identity.iam_user(id) ON DELETE CASCADE,
    token_hash VARCHAR(500) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP,
    status_code VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by BIGINT,
    CONSTRAINT chk_iam_password_reset_status CHECK (status_code IN ('ACTIVE', 'USED', 'EXPIRED')),
    CONSTRAINT chk_iam_password_reset_active CHECK (active_code IN ('ACTV', 'INAC'))
);
