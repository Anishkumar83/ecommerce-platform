-- ============================================================================
-- V8: Add Partial Unique Index for Active Workflow Instances
-- Purpose: Guarantees idempotency and prevents duplicate active workflow instances
--          for the same business entity (workflow_code, business_reference_id).
-- ============================================================================

CREATE UNIQUE INDEX IF NOT EXISTS uq_workflow_inst_active_entity
    ON workflow.workflow_instance (workflow_code, business_reference_id)
    WHERE status_code IN ('NOT_STARTED', 'IN_PROGRESS', 'PAUSED', 'COMPENSATING')
      AND active_code = 'ACTV';
