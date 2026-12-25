-- ============================================================================
-- V7: Add Exhaustive Workflow Engine Database Comments
-- Purpose: Complete documentation of tables, columns, constraints, and semantics
-- ============================================================================

-- Table 1: workflow.workflow_definition comments
COMMENT ON TABLE workflow.workflow_definition IS 'Stores reusable, configuration-driven business workflow definitions. Versioned and immutable once published.';
COMMENT ON COLUMN workflow.workflow_definition.id IS 'Internal surrogate primary key generated via BIGSERIAL.';
COMMENT ON COLUMN workflow.workflow_definition.reference_id IS 'Unique public non-enumerable reference identifier with prefix WDEF.';
COMMENT ON COLUMN workflow.workflow_definition.workflow_code IS 'Machine-readable business process identifier (e.g. CUSTOMER_ONBOARDING, PRODUCT_APPROVAL, KYC_ONBOARDING).';
COMMENT ON COLUMN workflow.workflow_definition.workflow_name IS 'Human-readable title displayed in administration consoles and workflow designer.';
COMMENT ON COLUMN workflow.workflow_definition.description IS 'Operational narrative detailing the purpose, scope, and SLA requirements of the workflow.';
COMMENT ON COLUMN workflow.workflow_definition.version IS 'Strict monotonically incrementing version number. Published versions are immutable.';
COMMENT ON COLUMN workflow.workflow_definition.status_code IS 'Governance status: DRAFT, VALIDATED, PUBLISHED, ACTIVE, INACTIVE, RETIRED.';
COMMENT ON COLUMN workflow.workflow_definition.active_code IS 'Binary lifecycle indicator: ACTV (Active) or INACTV (Inactive).';
COMMENT ON COLUMN workflow.workflow_definition.configuration_json IS 'Complete JSONB structure declaring states, transitions, user task fields, validations, actions, and system task execution configurations.';
COMMENT ON COLUMN workflow.workflow_definition.created_by IS 'Principal or service actor that authored the workflow definition.';
COMMENT ON COLUMN workflow.workflow_definition.created_at IS 'Audit timestamp when the workflow definition record was inserted.';
COMMENT ON COLUMN workflow.workflow_definition.updated_by IS 'Principal or service actor that last modified the workflow definition.';
COMMENT ON COLUMN workflow.workflow_definition.updated_at IS 'Audit timestamp of the most recent modification.';

-- Table 2: workflow.workflow_instance comments
COMMENT ON TABLE workflow.workflow_instance IS 'Represents an active or completed runtime execution instance of a specific workflow definition.';
COMMENT ON COLUMN workflow.workflow_instance.id IS 'Internal surrogate primary key generated via BIGSERIAL.';
COMMENT ON COLUMN workflow.workflow_instance.reference_id IS 'Unique public non-enumerable runtime instance reference identifier with prefix WINST.';
COMMENT ON COLUMN workflow.workflow_instance.workflow_definition_id IS 'Foreign key reference to workflow.workflow_definition.';
COMMENT ON COLUMN workflow.workflow_instance.workflow_code IS 'Denormalized copy of workflow code for high-performance querying and audit traceability.';
COMMENT ON COLUMN workflow.workflow_instance.workflow_version IS 'Denormalized version of workflow definition to ensure instances stick to their creation version.';
COMMENT ON COLUMN workflow.workflow_instance.business_reference_id IS 'External entity reference identifier that this workflow instance orchestrates (e.g., PTY20260926001, PRD88231).';
COMMENT ON COLUMN workflow.workflow_instance.business_type IS 'Domain classification of the target entity (e.g. PARTY, PARTNER, CREATOR, PRODUCT, ORDER).';
COMMENT ON COLUMN workflow.workflow_instance.current_state IS 'The current active workflow state code. Strictly uses STATE terminology (never node).';
COMMENT ON COLUMN workflow.workflow_instance.status_code IS 'Runtime execution state: NOT_STARTED, IN_PROGRESS, PAUSED, COMPLETED, FAILED, CANCELLED, EXPIRED, COMPENSATING, COMPENSATED.';
COMMENT ON COLUMN workflow.workflow_instance.active_code IS 'Binary execution state indicator: ACTV (active execution) or INACTV (dormant or terminated).';
COMMENT ON COLUMN workflow.workflow_instance.started_by IS 'Principal or identity user that initiated this workflow instance.';
COMMENT ON COLUMN workflow.workflow_instance.started_at IS 'Timestamp when execution was initially triggered.';
COMMENT ON COLUMN workflow.workflow_instance.last_activity_at IS 'Timestamp of the most recent user action, system transition, or event processing.';
COMMENT ON COLUMN workflow.workflow_instance.completed_at IS 'Timestamp when the instance entered an END state or was permanently terminated.';
COMMENT ON COLUMN workflow.workflow_instance.correlation_id IS 'Distributed tracing correlation identifier linking distributed service logs across the platform.';
COMMENT ON COLUMN workflow.workflow_instance.version IS 'Optimistic concurrency control version to prevent lost updates during concurrent requests.';
COMMENT ON COLUMN workflow.workflow_instance.created_by IS 'Creator actor for audit tracking.';
COMMENT ON COLUMN workflow.workflow_instance.created_at IS 'Timestamp of initial database insertion.';
COMMENT ON COLUMN workflow.workflow_instance.updated_by IS 'Actor that last updated this instance.';
COMMENT ON COLUMN workflow.workflow_instance.updated_at IS 'Timestamp of latest database update.';

-- Table 3: workflow.workflow_instance_data comments
COMMENT ON TABLE workflow.workflow_instance_data IS 'Persists state-specific form input and business payload data, allowing users to save, logout, and resume without loss.';
COMMENT ON COLUMN workflow.workflow_instance_data.id IS 'Internal surrogate primary key generated via BIGSERIAL.';
COMMENT ON COLUMN workflow.workflow_instance_data.reference_id IS 'Unique public non-enumerable reference identifier with prefix WDATA.';
COMMENT ON COLUMN workflow.workflow_instance_data.workflow_instance_id IS 'Foreign key reference to parent workflow.workflow_instance.';
COMMENT ON COLUMN workflow.workflow_instance_data.state_code IS 'The specific workflow state code to which this persisted data payload belongs.';
COMMENT ON COLUMN workflow.workflow_instance_data.data_json IS 'JSONB payload storing user-entered form values or system task step output.';
COMMENT ON COLUMN workflow.workflow_instance_data.version IS 'Optimistic concurrency control version.';
COMMENT ON COLUMN workflow.workflow_instance_data.created_by IS 'Actor that first saved data for this state.';
COMMENT ON COLUMN workflow.workflow_instance_data.created_at IS 'Timestamp of data record creation.';
COMMENT ON COLUMN workflow.workflow_instance_data.updated_by IS 'Actor that last modified data in this state.';
COMMENT ON COLUMN workflow.workflow_instance_data.updated_at IS 'Timestamp of latest data modification.';

-- Table 4: workflow.workflow_instance_audit comments
COMMENT ON TABLE workflow.workflow_instance_audit IS 'Immutable chronological audit trail recording every state transition, user action, service invocation, retry, and error.';
COMMENT ON COLUMN workflow.workflow_instance_audit.id IS 'Internal surrogate primary key generated via BIGSERIAL.';
COMMENT ON COLUMN workflow.workflow_instance_audit.reference_id IS 'Unique public non-enumerable reference identifier with prefix WAUD.';
COMMENT ON COLUMN workflow.workflow_instance_audit.workflow_instance_id IS 'Foreign key reference to parent workflow.workflow_instance.';
COMMENT ON COLUMN workflow.workflow_instance_audit.state_code IS 'The workflow state in which the audited event occurred.';
COMMENT ON COLUMN workflow.workflow_instance_audit.event_code IS 'Event type identifier (e.g. WORKFLOW_STARTED, STATE_ENTERED, ACTION_EXECUTED, SERVICE_CALL_FAILED, RETRY_STARTED).';
COMMENT ON COLUMN workflow.workflow_instance_audit.action_code IS 'The specific action executed if triggered by user or system (e.g. SAVE, CONTINUE, APPROVE, REJECT).';
COMMENT ON COLUMN workflow.workflow_instance_audit.from_state IS 'Prior workflow state code before transition.';
COMMENT ON COLUMN workflow.workflow_instance_audit.to_state IS 'Destination workflow state code after transition.';
COMMENT ON COLUMN workflow.workflow_instance_audit.status_code IS 'Resulting status of the audited step (e.g. SUCCESS, FAILED, RETRY, PENDING).';
COMMENT ON COLUMN workflow.workflow_instance_audit.task_reference_id IS 'Reference ID of external or internal task execution.';
COMMENT ON COLUMN workflow.workflow_instance_audit.service_code IS 'Target microservice code for system tasks (e.g. PARTY_SERVICE, IDENTITY_SERVICE).';
COMMENT ON COLUMN workflow.workflow_instance_audit.operation_code IS 'Target business operation name (e.g. VALIDATE_KYC, ACTIVATE_PARTY).';
COMMENT ON COLUMN workflow.workflow_instance_audit.handler_type IS 'Execution handler protocol: REST, KAFKA, NOTIFICATION, or POST_PROCESSOR.';
COMMENT ON COLUMN workflow.workflow_instance_audit.attempt_number IS 'Sequential execution attempt counter for retry tracking.';
COMMENT ON COLUMN workflow.workflow_instance_audit.started_at IS 'Timestamp when the audited action or service call began.';
COMMENT ON COLUMN workflow.workflow_instance_audit.completed_at IS 'Timestamp when the action or service call finished.';
COMMENT ON COLUMN workflow.workflow_instance_audit.duration_ms IS 'Execution elapsed time in milliseconds for performance profiling.';
COMMENT ON COLUMN workflow.workflow_instance_audit.error_code IS 'Standard platform error classification code if execution failed.';
COMMENT ON COLUMN workflow.workflow_instance_audit.error_message IS 'Human-readable error diagnostic message.';
COMMENT ON COLUMN workflow.workflow_instance_audit.retryable IS 'Boolean flag indicating whether the failure was deemed transient and retryable.';
COMMENT ON COLUMN workflow.workflow_instance_audit.request_metadata_json IS 'Sanitized JSONB metadata of outbound service payload (credentials and secrets stripped).';
COMMENT ON COLUMN workflow.workflow_instance_audit.response_metadata_json IS 'Sanitized JSONB metadata of inbound service response.';
COMMENT ON COLUMN workflow.workflow_instance_audit.audit_data_json IS 'Additional contextual runtime diff or evaluation metadata in JSONB format.';
COMMENT ON COLUMN workflow.workflow_instance_audit.performed_by IS 'User principal or automated system agent that executed the action.';
COMMENT ON COLUMN workflow.workflow_instance_audit.correlation_id IS 'Distributed tracing correlation identifier.';
COMMENT ON COLUMN workflow.workflow_instance_audit.execution_id IS 'Unique execution cycle identifier.';
COMMENT ON COLUMN workflow.workflow_instance_audit.ip_address IS 'Client IP address where available.';
COMMENT ON COLUMN workflow.workflow_instance_audit.created_at IS 'Timestamp when the audit record was permanently appended.';
