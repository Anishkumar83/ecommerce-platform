-- V3__create_iam_permission_tables.sql
-- Permission definition and role-permission assignment tables

CREATE TABLE IF NOT EXISTS identity.iam_permission (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    permission_code VARCHAR(150) NOT NULL UNIQUE,
    permission_name VARCHAR(150) NOT NULL,
    resource_code VARCHAR(100) NOT NULL,
    operation_code VARCHAR(100) NOT NULL,
    description VARCHAR(500),
    status_code VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    version BIGINT NOT NULL DEFAULT 0,
    created_by BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_iam_permission_status CHECK (status_code IN ('ACTIVE', 'INACTIVE')),
    CONSTRAINT chk_iam_permission_active CHECK (active_code IN ('ACTV', 'INAC'))
);

CREATE TABLE IF NOT EXISTS identity.iam_role_permission (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    role_id BIGINT NOT NULL REFERENCES identity.iam_role(id) ON DELETE CASCADE,
    permission_id BIGINT NOT NULL REFERENCES identity.iam_permission(id) ON DELETE RESTRICT,
    active_code VARCHAR(10) NOT NULL DEFAULT 'ACTV',
    version BIGINT NOT NULL DEFAULT 0,
    created_by BIGINT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by BIGINT,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_iam_role_permission UNIQUE(role_id, permission_id),
    CONSTRAINT chk_iam_role_permission_active CHECK (active_code IN ('ACTV', 'INAC'))
);
