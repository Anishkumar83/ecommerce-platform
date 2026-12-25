-- ============================================================================
-- V2: Create Workflow Definition Table
-- Purpose: Stores reusable, configuration-driven workflow process definitions
-- ============================================================================

CREATE TABLE IF NOT EXISTS workflow.workflow_definition (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    workflow_code VARCHAR(100) NOT NULL,
    workflow_name VARCHAR(255) NOT NULL,
    description TEXT,
    version BIGINT NOT NULL DEFAULT 1,
    status_code VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    active_code VARCHAR(20) NOT NULL DEFAULT 'ACTV',
    configuration_json JSONB NOT NULL,
    created_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(100),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_workflow_def_code_version UNIQUE (workflow_code, version),
    CONSTRAINT chk_workflow_def_version CHECK (version > 0),
    CONSTRAINT chk_workflow_def_status CHECK (status_code IN ('DRAFT', 'VALIDATED', 'PUBLISHED', 'ACTIVE', 'INACTIVE', 'RETIRED')),
    CONSTRAINT chk_workflow_def_active CHECK (active_code IN ('ACTV', 'INACTV'))
);
