-- V6__create_iam_session_table.sql
-- User active session tracking table

CREATE TABLE IF NOT EXISTS identity.iam_user_session (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL REFERENCES identity.iam_user(id) ON DELETE CASCADE,
    refresh_token_reference_id VARCHAR(100),
    device_id VARCHAR(255),
    device_type VARCHAR(100),
    ip_address INET,
    user_agent VARCHAR(1000),
    login_at TIMESTAMP NOT NULL,
    last_activity_at TIMESTAMP,
    logout_at TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    status_code VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    version BIGINT NOT NULL DEFAULT 0,
    created_by BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_iam_user_session_status CHECK (status_code IN ('ACTIVE', 'LOGGED_OUT', 'EXPIRED', 'REVOKED')),
    CONSTRAINT chk_iam_user_session_active CHECK (active_code IN ('ACTV', 'INAC'))
);
