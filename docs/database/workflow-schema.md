# Workflow Service — Database Schema Specification

Database: PostgreSQL 16
Schema: `workflow`
Migration tool: Flyway (`V1` to `V7`)
Data access library: `:common:data-access` (Spring `JdbcTemplate` — Strictly **NO JPA / Hibernate**)

---

## 1. Schema Entity Relationship Diagram

```mermaid
erDiagram
    workflow_definition ||--o{ workflow_instance : "instantiates (1:N)"
    workflow_instance ||--o{ workflow_instance_data : "accumulates (1:N)"
    workflow_instance ||--o{ workflow_instance_audit : "audits (1:N)"

    workflow_definition {
        bigserial id PK
        varchar reference_id UK "WDEF..."
        varchar workflow_code "Indexed"
        varchar workflow_name
        text description
        bigint version "1, 2, 3..."
        varchar status_code "DRAFT, PUBLISHED, ACTIVE"
        varchar active_code "ACTV, INACTV"
        jsonb configuration_json "Complete State Graph"
        varchar created_by
        timestamp created_at
        varchar updated_by
        timestamp updated_at
    }

    workflow_instance {
        bigserial id PK
        varchar reference_id UK "WINST..."
        bigint workflow_definition_id FK
        varchar workflow_code
        bigint workflow_version
        varchar business_reference_id "e.g. PTY2026..."
        varchar business_type "PARTY, CREATOR, PRODUCT"
        varchar current_state "Active stateCode"
        varchar status_code "IN_PROGRESS, PAUSED, COMPLETED, FAILED"
        varchar active_code "ACTV, INACTV"
        varchar started_by
        timestamp started_at
        timestamp last_activity_at
        timestamp completed_at
        varchar correlation_id
        bigint version "Optimistic lock version"
        varchar created_by
        timestamp created_at
        varchar updated_by
        timestamp updated_at
    }

    workflow_instance_data {
        bigserial id PK
        varchar reference_id UK "WDATA..."
        bigint workflow_instance_id FK
        varchar state_code
        jsonb data_json "State Payload Data"
        bigint version
        varchar created_by
        timestamp created_at
        varchar updated_by
        timestamp updated_at
    }

    workflow_instance_audit {
        bigserial id PK
        varchar reference_id UK "WAUD..."
        bigint workflow_instance_id FK
        varchar state_code
        varchar event_code "STATE_TRANSITION, SYSTEM_TASK..."
        varchar action_code
        varchar from_state
        varchar to_state
        varchar status_code "SUCCESS, FAILED"
        varchar task_reference_id "WTASK..."
        varchar service_code
        varchar operation_code
        varchar handler_type
        int attempt_number
        timestamp started_at
        timestamp completed_at
        bigint duration_ms
        varchar error_code
        text error_message
        boolean retryable
        jsonb request_metadata_json
        jsonb response_metadata_json
        jsonb audit_data_json
        varchar performed_by
        varchar correlation_id
        varchar execution_id
        varchar ip_address
        timestamp created_at
    }
```

---

## 2. Table Specifications

### 2.1 `workflow.workflow_definition`
Stores reusable, versioned workflow process definitions. The full state graph, form fields, action buttons, transition conditions, and execution bindings are persisted as JSONB in `configuration_json`.

### 2.2 `workflow.workflow_instance`
Stores runtime executions of a workflow process bound to a domain business entity (e.g. `business_reference_id: PTY2026...`, `business_type: PARTY`). Employs optimistic locking via `version`.

### 2.3 `workflow.workflow_instance_data`
Persists state-specific submitted form data or system task response payloads. Features a unique constraint on `(workflow_instance_id, state_code)` to enable upsert semantics and full pause/resume capabilities.

### 2.4 `workflow.workflow_instance_audit`
Immutable, chronological event ledger recording all state transitions, system task invocations, retry attempts, execution times, errors, and metadata.
