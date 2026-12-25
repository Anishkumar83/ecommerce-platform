# Workflow Service — Central Platform Workflow Engine

The **Workflow Service** is the centralized, reusable, configuration-driven state machine and business process engine for the entire E-Commerce Platform. It provides dynamic orchestration for any platform process—including **Party Onboarding**, **Partner Verification**, **Creator / Influencer Onboarding**, **Product Approval**, **KYC Compliance**, **Payment Disbursements**, and custom business flows.

All workflow-specific and KYC state-machine responsibilities have been completely decoupled from individual business domains (such as `party-service`) and consolidated here.

---

## 1. Architectural Highlights

- **Port**: `8083` (Default HTTP endpoint)
- **Runtime & Framework**: Java 25 & Spring Boot 4.1.1
- **Database**: PostgreSQL 16 (Dedicated schema: `workflow`)
- **Connection Pool**: HikariCP (`WorkflowHikariPool`)
- **Data Access Layer**: Spring `JdbcTemplate` via `:common:data-access` (Strictly **NO JPA / Hibernate**)
- **Bean Wiring & Dependency Injection**: Spring XML (`context.xml`) with **Setter Injection** (`@Setter`, `@NoArgsConstructor`). Constructor injection is strictly avoided to align with platform design conventions.
- **API Paradigm**: **100% POST Endpoints** across definition management, instance orchestration, dry-run simulation, and audit logging.
- **Traceability & Observability**: Every request and state transition is tagged with `X-Correlation-Id` and `X-Execution-Id` via `CorrelationIdFilter` and logged in MDC and database audit ledgers.

---

## 2. Core Terminology Standard

To maintain rigorous domain boundaries and technical clarity, the engine strictly enforces **STATE** terminology across all code, DTOs, database tables, and UI components:

| Enforced Term | Prohibited Term | Context |
| :--- | :--- | :--- |
| **STATE** | Node / Step | A discrete stage in the state machine (e.g., `INPUT`, `SYSTEM_TASK`, `HUMAN_REVIEW`) |
| **STATE DEFINITION** | Node Definition | Schema configuration of a state in `WorkflowConfig` |
| **CURRENT STATE** | Active Node / Current Step | The active state of a runtime `WorkflowInstance` |
| **NEXT STATE** | Target Node | Destination state of a transition |
| **TRANSITION** | Edge / Link / Arrow | Routing rule between `fromState` and `toState` evaluated on actions and conditions |
| **ACTION** | Event / Command Button | Explicit user or system trigger (e.g. `SUBMIT`, `APPROVE`, `REJECT`, `SAVE_DRAFT`) |

---

## 3. Database Architecture (The 4 Core Tables)

All state machine operations are persisted across exactly 4 normalized, high-performance tables under PostgreSQL schema `workflow`:

```mermaid
erDiagram
    WORKFLOW_DEFINITION ||--o{ WORKFLOW_INSTANCE : executes
    WORKFLOW_INSTANCE ||--o{ WORKFLOW_INSTANCE_DATA : accumulates
    WORKFLOW_INSTANCE ||--o{ WORKFLOW_INSTANCE_AUDIT : records

    WORKFLOW_DEFINITION {
        bigserial id PK
        varchar reference_id UK "WDEF..."
        varchar workflow_code "e.g. PARTY_ONBOARDING"
        varchar workflow_name
        bigint version "1, 2, 3..."
        varchar status_code "DRAFT, PUBLISHED, ACTIVE"
        varchar active_code "ACTV, INACTV"
        jsonb configuration_json "Full state graph & rules"
        timestamp created_at
        timestamp updated_at
    }

    WORKFLOW_INSTANCE {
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
        varchar correlation_id
        bigint version "Optimistic lock counter"
        timestamp started_at
        timestamp last_activity_at
        timestamp completed_at
    }

    WORKFLOW_INSTANCE_DATA {
        bigserial id PK
        varchar reference_id UK "WDATA..."
        bigint workflow_instance_id FK
        varchar state_code "State that produced data"
        jsonb data_json "Persisted form/task payload"
        bigint version
        timestamp updated_at
    }

    WORKFLOW_INSTANCE_AUDIT {
        bigserial id PK
        varchar reference_id UK "WAUD..."
        bigint workflow_instance_id FK
        varchar state_code
        varchar event_code "STATE_TRANSITION, SYSTEM_TASK..."
        varchar action_code "APPROVE, SUBMIT..."
        varchar from_state
        varchar to_state
        varchar status_code "SUCCESS, FAILED"
        varchar task_reference_id "WTASK..."
        varchar service_code "PARTY_SERVICE..."
        bigint duration_ms
        varchar error_code
        text error_message
        boolean retryable
        jsonb request_metadata_json
        jsonb response_metadata_json
        varchar correlation_id
        varchar execution_id
        timestamp created_at
    }
```

---

## 4. REST API Endpoint Index (100% POST)

All APIs consume and produce `application/json` wrapped in the standard `ApiResponse<T>` envelope.

### 4.1 Workflow Definition APIs
- `POST /api/v1/workflow/definitions/create`: Create a new workflow definition draft.
- `POST /api/v1/workflow/definitions/update`: Update an existing draft definition.
- `POST /api/v1/workflow/definitions/publish`: Validate graph integrity and publish definition to `PUBLISHED` & `ACTIVE`.
- `POST /api/v1/workflow/definitions/validate`: Test definition schema for orphan states, dead-ends, or syntax errors.
- `POST /api/v1/workflow/definitions/get`: Retrieve definition details and full `WorkflowConfig` by `referenceId` or `workflowCode`.
- `POST /api/v1/workflow/definitions/search`: Paginated search with filtering by code, name, and status.
- `POST /api/v1/workflow/definitions/stats`: Definition summary counts (total, draft, published, active).

### 4.2 Workflow Instance APIs
- `POST /api/v1/workflow/instances/start`: Start a new execution instance for a business entity (`businessReferenceId`, `businessType`, `workflowCode`, `initialData`).
- `POST /api/v1/workflow/instances/execute-action`: Execute an action in the current state with submitted form data. Automatically evaluates transitions and advances state.
- `POST /api/v1/workflow/instances/save-draft`: Save intermediate form data in the current state without advancing, setting status to `PAUSED` (pause and resume later).
- `POST /api/v1/workflow/instances/get`: Retrieve live instance state, active actions, form schema, accumulated data, and audit history.
- `POST /api/v1/workflow/instances/search`: Search and filter runtime instances by status, business reference, or workflow.
- `POST /api/v1/workflow/instances/retry`: Retry a failed system task in the current state.
- `POST /api/v1/workflow/instances/cancel`: Cancel an active execution.
- `POST /api/v1/workflow/instances/stats`: Metrics on total, running, completed, failed, and paused instances.

### 4.3 Simulator & Diagnostic APIs
- `POST /api/v1/workflow/simulator/run`: Dry-run complete execution paths or step-by-step actions with mock data.
- `POST /api/v1/workflow/simulator/validate`: Diagnostics verifying reachability, terminal states, and field consistency.

### 4.4 Audit APIs
- `POST /api/v1/workflow/audits/search`: Search chronological audit log records by instance ID, state code, or event.
- `POST /api/v1/workflow/audits/get`: Retrieve single audit event record with full request/response metadata.

---

## 5. Microservice Integration Workflow

When a platform service (e.g. `party-service`) needs to initiate or observe a workflow:

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Admin / User
    participant Frontend as Angular Portal
    participant PartySvc as Party Service (Port 8082)
    participant WfSvc as Workflow Service (Port 8083)

    Admin->>Frontend: Creates New Party (e.g. Seller / Creator)
    Frontend->>PartySvc: POST /api/v1/parties/create
    PartySvc-->>Frontend: Party Created [PTY20260927001, status: DRAFT]

    Frontend->>WfSvc: POST /api/v1/workflow/instances/start<br/>{ workflowCode: "PARTY_ONBOARDING", businessRef: "PTY20260927001", businessType: "PARTY" }
    WfSvc-->>Frontend: Instance Started [WINST..., currentState: "BASIC_INFO"]

    Admin->>Frontend: Completes Onboarding Form & Clicks "Submit"
    Frontend->>WfSvc: POST /api/v1/workflow/instances/execute-action<br/>{ actionCode: "SUBMIT_INFO", data: { taxId: "XX-YY", revenue: 750000 } }
    
    Note over WfSvc: Evaluates transition -> advances to SYSTEM_TASK "AUTO_KYC"
    WfSvc->>PartySvc: POST /api/v1/parties/verify-kyc (Automated REST Task)
    PartySvc-->>WfSvc: { verified: true, riskScore: 12 }
    
    Note over WfSvc: Evaluates branching condition -> advances to "APPROVED"
    WfSvc-->>Frontend: Instance Status: COMPLETED, Final State: APPROVED
```

---

## 6. How to Build & Test

```bash
# Clean and run unit tests for workflow-service (from repository root)
./mvnw -pl services/workflow-service -am test

# Clean and run unit tests for party-service (ensuring decoupling)
./mvnw -pl services/party-service -am test

# Run full Maven reactor verification across all Java modules
./mvnw clean verify

# Build and verify Angular frontend
cd frontend
npm run build
```
