-- ============================================================================
-- V5: Create Workflow Instance Audit Table
-- Purpose: Complete chronological audit ledger for all workflow events, state
--          transitions, system task executions, retries, and errors
-- ============================================================================

CREATE TABLE IF NOT EXISTS workflow.workflow_instance_audit (
    id BIGSERIAL PRIMARY KEY,
    reference_id VARCHAR(100) NOT NULL UNIQUE,
    workflow_instance_id BIGINT NOT NULL,
    state_code VARCHAR(100) NOT NULL,
    event_code VARCHAR(100) NOT NULL,
    action_code VARCHAR(100),
    from_state VARCHAR(100),
    to_state VARCHAR(100),
    status_code VARCHAR(50) NOT NULL,
    task_reference_id VARCHAR(100),
    service_code VARCHAR(100),
    operation_code VARCHAR(100),
    handler_type VARCHAR(50),
    attempt_number INT NOT NULL DEFAULT 1,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    duration_ms BIGINT,
    error_code VARCHAR(100),
    error_message TEXT,
    retryable BOOLEAN DEFAULT FALSE,
    request_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    response_metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    audit_data_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    performed_by VARCHAR(100) NOT NULL DEFAULT 'SYSTEM',
    correlation_id VARCHAR(100),
    execution_id VARCHAR(100),
    ip_address VARCHAR(45),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_workflow_audit_inst FOREIGN KEY (workflow_instance_id)
        REFERENCES workflow.workflow_instance (id) ON DELETE RESTRICT
);
