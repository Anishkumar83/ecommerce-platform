# Workflow Service — Configuration Schema & Valid Documents Reference

This document provides the definitive specification for building, validating, and executing configuration-driven workflow process definitions within the platform Workflow Engine.

---

## 1. Top-Level Workflow Configuration Schema (`WorkflowConfig`)

| Property | Type | Mandatory | Description |
| :--- | :--- | :--- | :--- |
| `workflowCode` | `String` | Yes | Unique business process code (e.g. `PARTY_ONBOARDING`, `SELLER_KYC`, `PRODUCT_APPROVAL`). |
| `workflowName` | `String` | Yes | Human-readable process display name. |
| `version` | `Long` | Yes | Auto-incremented version sequence (1, 2, 3...). |
| `initialState` | `String` | Yes | The entry-point state code where instances begin execution. |
| `description` | `String` | No | Operational description of the process. |
| `states` | `List<StateConfig>` | Yes | Array of discrete states defining the state machine. |
| `globalValidations` | `List<ValidationRuleConfig>` | No | Rules evaluated across all states. |
| `metadata` | `Map<String, Object>` | No | Custom tags, department codes, SLA targets. |

---

## 2. State Definition Specification (`StateConfig`)

Every state in the workflow graph represents a distinct phase of processing:

```json
{
  "stateCode": "SUBMIT_DOCUMENTS",
  "stateName": "Submit Regulatory Documents",
  "stateType": "INPUT",
  "category": "ONBOARDING",
  "assigneeRole": "SELLER",
  "description": "Upload certificate of incorporation and tax ID documentation.",
  "layout": { "x": 120.0, "y": 180.0 },
  "fields": [ ... ],
  "actions": [ ... ],
  "transitions": [ ... ],
  "execution": { ... },
  "retryPolicy": { ... }
}
```

### Supported State Types (`stateType`)

| State Type | Category | Purpose | Typical Next States |
| :--- | :--- | :--- | :--- |
| `INITIAL` | Control Flow | First state marking start of workflow. Can be combined with `INPUT`. | Next user or system state. |
| `INPUT` | Interaction | Generic form rendered for data collection. Blocks until action is executed. | Next processing state. |
| `SYSTEM_TASK` | Automated | Invokes an external REST endpoint, Kafka topic, or notification. Auto-advances on completion. | Target state or error state. |
| `DECISION` | Routing | Evaluates conditional rules and branches without human interaction. | Branching target states. |
| `HUMAN_REVIEW` | Approval | Tasks routed to backoffice agents, compliance officers, or admins with approve/reject actions. | Terminal or change request states. |
| `WAIT` | Lifecycle | Pauses instance execution until a duration expires or external event arrives. | Resumption state. |
| `FORK` | Parallel | Initiates parallel execution branches. Synchronizes at corresponding JOIN. | JOIN (synchronization point). |
| `JOIN` | Parallel | Synchronizes parallel branches (ALL, ANY, N_OF_M strategies). Auto-advances on merge. | Next state or terminal. |
| `TERMINAL_SUCCESS`| Final | Happy-path terminal state. Marks instance status as `COMPLETED`. | None (Terminal). |
| `TERMINAL_REJECT` | Final | Decline or cancellation terminal state. Marks instance status as `FAILED`. | None (Terminal). |

---

## 3. Form Field Schema (`FieldConfig`)

Interactive states (`INPUT`, `HUMAN_REVIEW`) define field schemas that are dynamically rendered in the generic runtime form:

| Property | Type | Values | Description |
| :--- | :--- | :--- | :--- |
| `fieldCode` | `String` | e.g. `taxId`, `annualRevenue` | Unique field identifier within state. Stored in state data. |
| `fieldName` | `String` | e.g. `Tax Identification Number` | Label displayed in form. |
| `fieldType` | `String` | `TEXT`, `NUMBER`, `EMAIL`, `PHONE`, `SELECT`, `RADIO`, `CHECKBOX`, `TEXTAREA`, `DATE`, `FILE_UPLOAD` | Input control type. |
| `required` | `boolean` | `true`, `false` | Enforces mandatory presence before transition execution. |
| `readOnly` | `boolean` | `true`, `false` | Displays field value without allowing edits. |
| `placeholder`| `String` | Text hint | Input placeholder. |
| `options` | `List` | `[{"label": "...", "value": "..."}]` | Dropdown or radio choice values. |
| `validation` | `Object` | `{ "min": 0, "max": 1000000, "pattern": "^[0-9]{9}$" }` | Format constraints. |

---

## 4. Transition Rules & Routing (`TransitionConfig`)

Transitions define how the state machine advances from `fromState` to `toState`:

```json
{
  "transitionCode": "T_KYC_TO_APPROVAL",
  "fromState": "AUTOMATED_KYC",
  "toState": "APPROVED",
  "actionCode": "*",
  "priority": 1,
  "condition": {
    "conditionType": "EXPRESSION",
    "expression": "#data['riskScore'] <= 25 && #data['sanctionsPassed'] == true"
  }
}
```

### Condition Evaluation Syntax

- `ALWAYS_TRUE`: Unconditionally passes (default fallback for last transition).
- `EXPRESSION`: Spring Expression Language (`SpEL`) expression evaluated against accumulated workflow data `#data`.
  - `#data['annualRevenue'] >= 500000`
  - `#data['country'] == 'US' && #data['kycVerified'] == true`
  - `#data['creditRating'] != 'POOR'`
- Operator Mode:
  - `conditionType: "GREATER_THAN"`, `field: "riskScore"`, `value: 50`

---

## 5. System Task Execution Specification (`ExecutionConfig`)

Automated states execute microservice calls configured in `execution`:

```json
{
  "serviceCode": "PARTY_SERVICE",
  "endpoint": "/api/v1/parties/verify-kyc",
  "httpMethod": "POST",
  "handlerType": "REST",
  "timeoutMs": 5000,
  "headers": {
    "X-Source": "WorkflowEngine"
  },
  "payloadTemplate": {
    "partyId": "${data.partyId}",
    "businessType": "${data.businessType}",
    "taxNumber": "${data.taxId}"
  }
}
```

---

## 6. Failure Policy Specification (`FailurePolicyConfig`)

Automated states (`SYSTEM_TASK`) can declare a `failurePolicy` to route execution on error, distinguishing business-level rejections from technical/infrastructure failures:

```json
{
  "failurePolicy": {
    "businessFailure": "COMPLIANCE_AUDIT",
    "technicalFailure": "SYSTEM_TASK_RETRY_QUEUE",
    "retryExhausted": "MANUAL_ESCALATION"
  }
}
```

| Property | Type | Mandatory | Description |
| :--- | :--- | :--- | :--- |
| `businessFailure` | `String` | No | State code (or policy string) to route to when the downstream service returns a business-rule rejection (e.g. validation failure, declined KYC). |
| `technicalFailure` | `String` | No | State code (or policy string) to route to when the call fails for infrastructure reasons (timeout, 5xx, connection error) before retries are exhausted. |
| `retryExhausted` | `String` | No | State code (or policy string) to route to once `retryPolicy.maxAttempts` has been exhausted without success. |

---

## 7. Retry Policy Specification (`RetryPolicyConfig`)

Extends the basic `retryPolicy` shown in Section 5 with an explicit backoff `strategy` and jitter control to avoid thundering-herd retries against downstream services:

```json
{
  "retryPolicy": {
    "maxAttempts": 3,
    "strategy": "EXPONENTIAL_BACKOFF",
    "initialIntervalMs": 1000,
    "multiplier": 2.0,
    "maxIntervalMs": 5000,
    "jitterFraction": 0.2
  }
}
```

| Property | Type | Values | Description |
| :--- | :--- | :--- | :--- |
| `strategy` | `String` | `FIXED`, `EXPONENTIAL_BACKOFF`, `LINEAR_BACKOFF`, `IMMEDIATE` | Backoff algorithm applied between retry attempts. |
| `maxAttempts` | `Integer` | e.g. `3` | Maximum number of execution attempts before routing to `failurePolicy.retryExhausted`. |
| `initialIntervalMs` | `Long` | e.g. `1000` | Delay before the first retry attempt. |
| `multiplier` | `Double` | e.g. `2.0` | Growth factor applied per attempt under `EXPONENTIAL_BACKOFF`. |
| `maxIntervalMs` | `Long` | e.g. `5000` | Upper bound on computed retry delay. |
| `jitterFraction` | `Double` | `0.0`–`1.0` | Fraction of randomized jitter applied to the computed delay to desynchronize concurrent retries. |

---

## 8. Timer Specification (`TimerConfig`)

`WAIT` states use `timerConfig` to declare when the instance should automatically resume, either after a fixed delay or on a cron schedule, with an explicit action to take if the timeout elapses before an external event arrives:

```json
{
  "timerConfig": {
    "delayMs": 86400000,
    "cronExpression": null,
    "timeoutAction": "ESCALATE_TO_REVIEW"
  }
}
```

| Property | Type | Mandatory | Description |
| :--- | :--- | :--- | :--- |
| `delayMs` | `Long` | No (one of `delayMs`/`cronExpression` required) | Fixed duration in milliseconds to wait before auto-resuming the instance. |
| `cronExpression` | `String` | No (one of `delayMs`/`cronExpression` required) | Cron expression for scheduled resumption instead of a fixed delay. |
| `timeoutAction` | `String` | No | State code or action code to invoke automatically if the wait period elapses without an external event. |

---

## 9. Complete Valid Sample Document: Party Onboarding & KYC

```json
{
  "workflowCode": "PARTY_ONBOARDING",
  "workflowName": "Party & Partner Onboarding",
  "version": 1,
  "initialState": "ORGANIZATION_PROFILE",
  "description": "Enterprise party onboarding with automated KYC sanctions and compliance approval",
  "states": [
    {
      "stateCode": "ORGANIZATION_PROFILE",
      "stateName": "Organization Profile",
      "stateType": "INPUT",
      "category": "ONBOARDING",
      "layout": { "x": 100, "y": 150 },
      "fields": [
        {
          "fieldCode": "legalName",
          "fieldName": "Legal Entity Name",
          "fieldType": "TEXT",
          "required": true
        },
        {
          "fieldCode": "taxId",
          "fieldName": "Tax Registration Number",
          "fieldType": "TEXT",
          "required": true,
          "validation": { "pattern": "^[0-9A-Z]{8,15}$" }
        },
        {
          "fieldCode": "annualRevenue",
          "fieldName": "Annual Projected Revenue ($)",
          "fieldType": "NUMBER",
          "required": true
        }
      ],
      "actions": [
        {
          "actionCode": "SUBMIT_PROFILE",
          "actionName": "Submit Application",
          "actionType": "PRIMARY"
        }
      ],
      "transitions": [
        {
          "transitionCode": "T_PROFILE_TO_KYC",
          "fromState": "ORGANIZATION_PROFILE",
          "toState": "AUTOMATED_KYC",
          "actionCode": "SUBMIT_PROFILE",
          "priority": 1,
          "condition": { "conditionType": "ALWAYS_TRUE" }
        }
      ]
    },
    {
      "stateCode": "AUTOMATED_KYC",
      "stateName": "Automated KYC Verification",
      "stateType": "SYSTEM_TASK",
      "category": "VERIFICATION",
      "layout": { "x": 380, "y": 150 },
      "execution": {
        "serviceCode": "PARTY_SERVICE",
        "endpoint": "/api/v1/parties/verify",
        "httpMethod": "POST",
        "handlerType": "REST",
        "timeoutMs": 5000,
        "payloadTemplate": {
          "taxId": "${data.taxId}",
          "legalName": "${data.legalName}"
        }
      },
      "retryPolicy": {
        "maxAttempts": 3,
        "initialIntervalMs": 1000,
        "multiplier": 2.0,
        "maxIntervalMs": 5000
      },
      "transitions": [
        {
          "transitionCode": "T_KYC_FAST_TRACK",
          "fromState": "AUTOMATED_KYC",
          "toState": "ACTIVE_APPROVED",
          "actionCode": "*",
          "priority": 1,
          "condition": {
            "conditionType": "EXPRESSION",
            "expression": "#data['annualRevenue'] >= 1000000"
          }
        },
        {
          "transitionCode": "T_KYC_MANUAL_REVIEW",
          "fromState": "AUTOMATED_KYC",
          "toState": "COMPLIANCE_AUDIT",
          "actionCode": "*",
          "priority": 2,
          "condition": { "conditionType": "ALWAYS_TRUE" }
        }
      ]
    },
    {
      "stateCode": "COMPLIANCE_AUDIT",
      "stateName": "Compliance Officer Audit",
      "stateType": "HUMAN_REVIEW",
      "category": "APPROVAL",
      "assigneeRole": "COMPLIANCE_OFFICER",
      "layout": { "x": 660, "y": 240 },
      "fields": [
        {
          "fieldCode": "officerNotes",
          "fieldName": "Compliance Review Notes",
          "fieldType": "TEXTAREA",
          "required": true
        },
        {
          "fieldCode": "riskTier",
          "fieldName": "Assigned Risk Tier",
          "fieldType": "SELECT",
          "required": true,
          "options": [
            { "label": "Low Risk", "value": "LOW" },
            { "label": "Medium Risk", "value": "MEDIUM" },
            { "label": "High Risk", "value": "HIGH" }
          ]
        }
      ],
      "actions": [
        {
          "actionCode": "APPROVE",
          "actionName": "Approve Entity",
          "actionType": "PRIMARY"
        },
        {
          "actionCode": "REJECT",
          "actionName": "Reject Entity",
          "actionType": "DANGER",
          "requiresConfirmation": true,
          "confirmationMessage": "Confirm permanent decline of this organization?"
        }
      ],
      "transitions": [
        {
          "transitionCode": "T_AUDIT_TO_APPROVED",
          "fromState": "COMPLIANCE_AUDIT",
          "toState": "ACTIVE_APPROVED",
          "actionCode": "APPROVE",
          "priority": 1
        },
        {
          "transitionCode": "T_AUDIT_TO_REJECTED",
          "fromState": "COMPLIANCE_AUDIT",
          "toState": "TERMINATED_REJECTED",
          "actionCode": "REJECT",
          "priority": 1
        }
      ]
    },
    {
      "stateCode": "ACTIVE_APPROVED",
      "stateName": "Active & Fully Approved",
      "stateType": "TERMINAL_SUCCESS",
      "category": "COMPLETE",
      "layout": { "x": 940, "y": 150 }
    },
    {
      "stateCode": "TERMINATED_REJECTED",
      "stateName": "Application Declined",
      "stateType": "TERMINAL_REJECT",
      "category": "COMPLETE",
      "layout": { "x": 940, "y": 320 }
    }
  ]
}
```
