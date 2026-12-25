-- ============================================================================
-- V3: Create Workflow Instance Table
-- Purpose: Stores runtime execution states, current progress, and business bindings
-- ============================================================================

CREATE TABLE IF NOT EXISTS workflow.workflow_instance (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    workflow_definition_id BIGINT NOT NULL,
    workflow_code VARCHAR(100) NOT NULL,
    workflow_version BIGINT NOT NULL,
    business_reference_id VARCHAR(100) NOT NULL,
    business_type VARCHAR(100) NOT NULL,
    current_state VARCHAR(100) NOT NULL,
    status_code VARCHAR(50) NOT NULL DEFAULT 'NOT_STARTED',
    active_code VARCHAR(20) NOT NULL DEFAULT 'ACTV',
    started_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_activity_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    correlation_id VARCHAR(100),
    version BIGINT NOT NULL DEFAULT 0,
    created_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(100),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_workflow_inst_def FOREIGN KEY (workflow_definition_id)
        REFERENCES workflow.workflow_definition (id) ON DELETE RESTRICT,
    CONSTRAINT chk_workflow_inst_status CHECK (status_code IN (
        'NOT_STARTED', 'IN_PROGRESS', 'PAUSED', 'COMPLETED',
        'FAILED', 'CANCELLED', 'EXPIRED', 'COMPENSATING', 'COMPENSATED'
    )),
    CONSTRAINT chk_workflow_inst_active CHECK (active_code IN ('ACTV', 'INACTV'))
);
