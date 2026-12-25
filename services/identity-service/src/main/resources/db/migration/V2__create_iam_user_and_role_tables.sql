-- V2__create_iam_user_and_role_tables.sql
-- Core IAM user, role, and mapping tables

CREATE TABLE IF NOT EXISTS identity.iam_user (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    username VARCHAR(150) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(500) NOT NULL,
    status_code VARCHAR(30) NOT NULL DEFAULT 'NEW',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    last_login_at TIMESTAMP,
    failed_login_count INTEGER NOT NULL DEFAULT 0,
    locked_until TIMESTAMP,
    version BIGINT NOT NULL DEFAULT 0,
    created_by BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_iam_user_status CHECK (status_code IN ('NEW', 'ACTIVE', 'LOCKED', 'SUSPENDED', 'DISABLED', 'DELETED')),
    CONSTRAINT chk_iam_user_active CHECK (active_code IN ('ACTV', 'INAC'))
);

CREATE TABLE IF NOT EXISTS identity.iam_role (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    role_code VARCHAR(100) NOT NULL UNIQUE,
    role_name VARCHAR(150) NOT NULL,
    description VARCHAR(500),
    status_code VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    version BIGINT NOT NULL DEFAULT 0,
    created_by BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_iam_role_status CHECK (status_code IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT chk_iam_role_active CHECK (active_code IN ('ACTV', 'INAC'))
);

CREATE TABLE IF NOT EXISTS identity.iam_user_role (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL REFERENCES identity.iam_user(id) ON DELETE CASCADE,
    role_id BIGINT NOT NULL REFERENCES identity.iam_role(id) ON DELETE RESTRICT,
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    version BIGINT NOT NULL DEFAULT 0,
    created_by BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_iam_user_role UNIQUE(user_id, role_id),
    CONSTRAINT chk_iam_user_role_active CHECK (active_code IN ('ACTV', 'INAC'))
);
