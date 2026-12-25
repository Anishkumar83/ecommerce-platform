# Workflow Service — Central Platform State Machine & Orchestrator

## 1. System Context & Microservices Topology

The **Workflow Service** (`services/workflow-service`, listening on port **8083**) is the dedicated, generic, configuration-driven state machine and business process orchestrator for the entire enterprise e-commerce platform.

It is decoupled from individual domain concerns (Party, Identity, Creator, Product, Payment), providing a reusable workflow substrate for any process requiring state transitions, human interactions, automated task executions, branching decision rules, retry policies, and compliance audits.

**Design lineage**: the workflow-definition JSON schema is deliberately modeled on AWS Step Functions' Amazon States Language (ASL) — `stateType` maps to ASL's `Type`, `execution.serviceCode`/`operationCode`/`endpoint` maps to ASL's `Resource` (a registered internal REST endpoint instead of a Lambda ARN), `retryPolicy` maps to ASL's `Retry`, `failurePolicy` maps to ASL's `Catch`, and `FORK`/`JOIN` maps to ASL's `Parallel`. The engine is intentionally domain-agnostic, exactly as Step Functions is decoupled from the compute it orchestrates. See `docs/adr/README.md` ADR-0009 for the full mapping table and the principle for extending the schema going forward (model new capabilities on their ASL equivalent first).

```mermaid
flowchart TD
    subgraph Frontend["Angular 19 Enterprise Web Shell (Port 4200)"]
        UI_IAM["IAM Administration (/users, /roles)"]
        UI_PTY["Party & Ecosystem Management (/parties)"]
        UI_WF_CAT["Workflow Catalog (/workflows)"]
        UI_WF_DES["Visual Workflow Designer (/workflows/designer/:id)"]
        UI_WF_SIM["Interactive Simulator (/workflows/simulator)"]
        UI_WF_INST["Execution Telemetry & Tasks (/workflows/instances)"]
    end

    subgraph API_Proxy["Vite Dev Server / Edge Gateway"]
        P_IAM["/api/v1/auth, /api/v1/users &rarr; 8081"]
        P_PTY["/api/v1/party/** &rarr; 8082"]
        P_WF["/api/v1/workflow/** &rarr; 8083"]
    end

    subgraph IdentityService["Identity Service (Port 8081)"]
        IAM_AUTH["JWT & Session Auth"]
        IAM_USERS["iam_user & Credentials"]
        IAM_RBAC["RBAC Roles & Permissions"]
    end

    subgraph PartyService["Party Service (Port 8082)"]
        PTY_CORE["Party Core (PERSON / ENTITY)"]
        PTY_ROLES["Commercial Roles (CREATOR, SELLER, PARTNER)"]
        PTY_ADDR["Addresses & Contacts"]
        PTY_REL["Role-Aware Relationships"]
    end

    subgraph WorkflowService["Workflow Service (Port 8083)"]
        WF_DEF["Definition Engine & Graph Integrity"]
        WF_ENG["State Machine Orchestrator"]
        WF_COND["SpEL & Operator Rule Evaluator"]
        WF_TASK["Microservice REST & Task Executors"]
        WF_SIM["Dry-Run Interactive Simulator"]
        WF_AUDIT["Chronological Event & State Ledger"]
    end

    subgraph Database["PostgreSQL (ecommerce)"]
        SCH_IAM["identity schema"]
        SCH_PTY["party_mgmt schema"]
        SCH_WF["workflow schema (4 Core Tables)"]
    end

    UI_IAM --> P_IAM --> IdentityService
    UI_PTY --> P_PTY --> PartyService
    UI_WF_CAT --> P_WF --> WorkflowService
    UI_WF_DES --> P_WF
    UI_WF_SIM --> P_WF
    UI_WF_INST --> P_WF

    IdentityService --> SCH_IAM
    PartyService --> SCH_PTY
    WorkflowService --> SCH_WF

    WorkflowService -.->|"SYSTEM_TASK Execution (REST)"| PartyService
    WorkflowService -.->|"SYSTEM_TASK Execution (REST)"| IdentityService
```

---

## 2. The 4 Core Workflow Tables

All state machine operations are contained within 4 production tables in the `workflow` schema:

1. `workflow.workflow_definition`: Stores definition metadata, versioning, status (`DRAFT`, `PUBLISHED`, `ACTIVE`), and the complete graph schema in `configuration_json` (JSONB).
2. `workflow.workflow_instance`: Tracks active execution state, `current_state`, business entity binding (`business_reference_id`, `business_type`), and optimistic locking version.
3. `workflow.workflow_instance_data`: Stores accumulated payload data per state (`data_json` JSONB), uniquely keyed by `(workflow_instance_id, state_code)`. Enables pause, resume, and step resumption.
4. `workflow.workflow_instance_audit`: Comprehensive chronological event log tracking state transitions, system task executions, attempt numbers, durations, errors, retryability, and request/response metadata.

---

## 3. Strict State Machine Invariants

- **Terminology Standard**: Strictly uses **STATE** (never "node"), **STATE DEFINITION**, **CURRENT STATE**, **NEXT STATE**, **TRANSITION**, and **ACTION**.
- **Data Access**: Spring `JdbcTemplate` via `:common:data-access`. Strictly **NO JPA / Hibernate**.
- **Dependency Injection**: Spring XML bean definitions in `context.xml` with **Setter Injection** (`@Setter`, `@NoArgsConstructor`).
- **100% POST Endpoints**: All endpoints use HTTP POST with request body envelopes.
- **Traceability**: All transitions and task executions carry `X-Correlation-Id` and `X-Execution-Id` in MDC and audit records.
