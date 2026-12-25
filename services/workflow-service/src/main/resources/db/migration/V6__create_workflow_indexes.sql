-- ============================================================================
-- V6: Create Workflow Engine Production Performance Indexes
-- Purpose: Optimized lookup indices for workflow execution, resumability, and audit
-- ============================================================================

-- Table 1: workflow.workflow_definition indexes
CREATE INDEX IF NOT EXISTS idx_workflow_def_code
    ON workflow.workflow_definition (workflow_code);

CREATE INDEX IF NOT EXISTS idx_workflow_def_status_active
    ON workflow.workflow_definition (status_code, active_code);

-- Table 2: workflow.workflow_instance indexes
CREATE INDEX IF NOT EXISTS idx_workflow_inst_def
    ON workflow.workflow_instance (workflow_definition_id);

CREATE INDEX IF NOT EXISTS idx_workflow_inst_code_ver
    ON workflow.workflow_instance (workflow_code, workflow_version);

CREATE INDEX IF NOT EXISTS idx_workflow_inst_business
    ON workflow.workflow_instance (business_reference_id, business_type);

CREATE INDEX IF NOT EXISTS idx_workflow_inst_resumable
    ON workflow.workflow_instance (business_reference_id, status_code, active_code);

CREATE INDEX IF NOT EXISTS idx_workflow_inst_state
    ON workflow.workflow_instance (current_state);

CREATE INDEX IF NOT EXISTS idx_workflow_inst_correlation
    ON workflow.workflow_instance (correlation_id);

CREATE INDEX IF NOT EXISTS idx_workflow_inst_last_activity
    ON workflow.workflow_instance (last_activity_at DESC);

-- Table 3: workflow.workflow_instance_data indexes
CREATE INDEX IF NOT EXISTS idx_workflow_data_instance
    ON workflow.workflow_instance_data (workflow_instance_id);

CREATE INDEX IF NOT EXISTS idx_workflow_data_state
    ON workflow.workflow_instance_data (state_code);

-- Table 4: workflow.workflow_instance_audit indexes
CREATE INDEX IF NOT EXISTS idx_workflow_audit_instance_time
    ON workflow.workflow_instance_audit (workflow_instance_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_workflow_audit_event
    ON workflow.workflow_instance_audit (event_code);

CREATE INDEX IF NOT EXISTS idx_workflow_audit_service_failure
    ON workflow.workflow_instance_audit (service_code, operation_code, status_code)
    WHERE status_code IN ('FAILED', 'RETRY');

CREATE INDEX IF NOT EXISTS idx_workflow_audit_correlation
    ON workflow.workflow_instance_audit (correlation_id);

CREATE INDEX IF NOT EXISTS idx_workflow_audit_execution
    ON workflow.workflow_instance_audit (execution_id);

CREATE INDEX IF NOT EXISTS idx_workflow_audit_duration
    ON workflow.workflow_instance_audit (duration_ms)
    WHERE duration_ms IS NOT NULL;
