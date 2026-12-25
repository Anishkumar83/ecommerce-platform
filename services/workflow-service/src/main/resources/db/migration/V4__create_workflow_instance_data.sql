-- ============================================================================
-- V4: Create Workflow Instance Data Table
-- Purpose: Persists state-specific form/payload data enabling pause, logout & resume
-- ============================================================================

CREATE TABLE IF NOT EXISTS workflow.workflow_instance_data (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    workflow_instance_id BIGINT NOT NULL,
    state_code VARCHAR(100) NOT NULL,
    data_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    version BIGINT NOT NULL DEFAULT 0,
    created_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(100),
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_workflow_data_inst FOREIGN KEY (workflow_instance_id)
        REFERENCES workflow.workflow_instance (id) ON DELETE RESTRICT,
    CONSTRAINT uq_workflow_data_inst_state UNIQUE (workflow_instance_id, state_code)
);
