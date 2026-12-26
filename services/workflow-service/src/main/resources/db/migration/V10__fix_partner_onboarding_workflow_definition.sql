-- ============================================================================
-- V10: Fix Partner Onboarding Workflow Definition (PARTNER_ONBOARDING v2)
-- Purpose: V1 of this definition (V9__seed_partner_onboarding_definition.sql) is
--          non-functional:
--            1. Its VALIDATE_PARTNER system task targets serviceCode PARTNER_SERVICE,
--               which has no configured baseUrl anywhere (context.xml's
--               restTaskExecutor bean only registers PARTY_SERVICE, IDENTITY_SERVICE,
--               PAYMENT_SERVICE, ORDER_SERVICE) -- the call fails at dispatch.
--            2. Its failurePolicy uses the keys "businessFailureDestination" /
--               "technicalFailureDestination", but FailurePolicyConfig's real fields
--               are "businessFailure" / "technicalFailure" (see
--               model/config/FailurePolicyConfig.java). Because
--               jackson.deserialization.fail-on-unknown-properties is false, those
--               keys were silently dropped -- the failure policy never actually
--               applied.
--            3. Approval (COMPLIANCE_REVIEW -> END_SUCCESS) never wrote anything back
--               to party-service -- the workflow's own documented lifecycle
--               (DRAFT -> KYC_PENDING -> VERIFIED -> ACTIVE) was never actually
--               enforced by this definition.
--          Per the "never modify applied migrations" rule, V1 is retired rather than
--          edited in place; V2 is published as the active definition.
-- ============================================================================

UPDATE workflow.workflow_definition
SET status_code = 'RETIRED',
    active_code = 'INACTV',
    updated_by = 'SYSTEM',
    updated_at = CURRENT_TIMESTAMP
WHERE workflow_code = 'PARTNER_ONBOARDING'
  AND version = 1;

INSERT INTO workflow.workflow_definition (
    reference_id,
    workflow_code,
    workflow_name,
    description,
    version,
    status_code,
    active_code,
    configuration_json,
    created_by,
    created_at,
    updated_by,
    updated_at
)
VALUES (
    'WDEF-PARTNER-ONBOARDING-V2',
    'PARTNER_ONBOARDING',
    'Partner Onboarding',
    'End-to-end partner verification, identity validation, banking setup, compliance review, and party activation.',
    2,
    'PUBLISHED',
    'ACTV',
    '{
      "workflowCode": "PARTNER_ONBOARDING",
      "workflowName": "Partner Onboarding",
      "version": 2,
      "initialState": "START",
      "description": "End-to-end partner verification, identity validation, banking setup, compliance review, and party activation.",
      "states": [
        {
          "stateCode": "START",
          "stateName": "Start",
          "stateType": "INITIAL",
          "layout": { "x": 50, "y": 140 },
          "transitions": [
            {
              "transitionCode": "T_START_1",
              "fromState": "START",
              "toState": "BASIC_DETAILS",
              "actionCode": "*"
            }
          ]
        },
        {
          "stateCode": "BASIC_DETAILS",
          "stateName": "Basic Details",
          "stateType": "INPUT",
          "layout": { "x": 135, "y": 105 },
          "fields": [
            { "fieldCode": "partnerName", "fieldName": "Partner Legal Name", "fieldType": "TEXT", "required": true },
            { "fieldCode": "contactEmail", "fieldName": "Primary Contact Email", "fieldType": "EMAIL", "required": true },
            { "fieldCode": "phoneNumber", "fieldName": "Phone Number", "fieldType": "PHONE", "required": true },
            { "fieldCode": "country", "fieldName": "Country of Incorporation", "fieldType": "SELECT", "required": true, "options": [
              { "value": "IN", "label": "India" },
              { "value": "US", "label": "United States" },
              { "value": "GB", "label": "United Kingdom" },
              { "value": "SG", "label": "Singapore" },
              { "value": "AE", "label": "United Arab Emirates" }
            ]}
          ],
          "actions": [
            { "actionCode": "SUBMIT_BASIC", "actionName": "Continue to Business Details", "actionType": "PRIMARY" }
          ],
          "transitions": [
            {
              "transitionCode": "T_BASIC_1",
              "fromState": "BASIC_DETAILS",
              "toState": "BUSINESS_DETAILS",
              "actionCode": "SUBMIT_BASIC"
            }
          ]
        },
        {
          "stateCode": "BUSINESS_DETAILS",
          "stateName": "Business Details",
          "stateType": "INPUT",
          "layout": { "x": 335, "y": 105 },
          "fields": [
            { "fieldCode": "businessType", "fieldName": "Entity Classification", "fieldType": "SELECT", "required": true, "options": [
              { "value": "PRIVATE_LIMITED", "label": "Private Limited Company" },
              { "value": "PUBLIC_LIMITED", "label": "Public Limited Company" },
              { "value": "PARTNERSHIP", "label": "Partnership" },
              { "value": "LLP", "label": "Limited Liability Partnership" },
              { "value": "PROPRIETORSHIP", "label": "Sole Proprietorship" }
            ]},
            { "fieldCode": "regNumber", "fieldName": "Company Registration No.", "fieldType": "TEXT", "required": true },
            { "fieldCode": "taxId", "fieldName": "Federal Tax ID / PAN", "fieldType": "TEXT", "required": true },
            { "fieldCode": "websiteUrl", "fieldName": "Official Website", "fieldType": "TEXT", "required": false },
            { "fieldCode": "yearFounded", "fieldName": "Year Founded", "fieldType": "NUMBER", "required": true }
          ],
          "actions": [
            { "actionCode": "SUBMIT_BUSINESS", "actionName": "Verify Partner", "actionType": "PRIMARY" }
          ],
          "transitions": [
            {
              "transitionCode": "T_BUS_1",
              "fromState": "BUSINESS_DETAILS",
              "toState": "VALIDATE_PARTNER",
              "actionCode": "SUBMIT_BUSINESS"
            }
          ]
        },
        {
          "stateCode": "VALIDATE_PARTNER",
          "stateName": "Validate Partner",
          "stateType": "SYSTEM_TASK",
          "description": "Confirms the party record (business_reference_id of this instance) exists in party-service before continuing. Party-service has no dedicated business-rule validation endpoint for partner details today -- this is an existence/reachability check, not a full KYC rules engine.",
          "layout": { "x": 535, "y": 105 },
          "execution": {
            "serviceCode": "PARTY_SERVICE",
            "operationCode": "VALIDATE_PARTNER",
            "handlerType": "REST",
            "httpMethod": "POST",
            "endpoint": "/api/v1/party/detail",
            "payloadTemplate": { "referenceId": "${businessReferenceId}" },
            "timeoutMs": 5000
          },
          "retryPolicy": {
            "enabled": true,
            "maxAttempts": 3,
            "initialIntervalMs": 1000,
            "multiplier": 2.0,
            "maxIntervalMs": 5000
          },
          "failurePolicy": {
            "businessFailure": "CORRECTION_REQUIRED",
            "technicalFailure": "CORRECTION_REQUIRED"
          },
          "transitions": [
            {
              "transitionCode": "T_VP_1",
              "fromState": "VALIDATE_PARTNER",
              "toState": "BANK_DETAILS",
              "actionCode": "*"
            }
          ]
        },
        {
          "stateCode": "BANK_DETAILS",
          "stateName": "Banking Details",
          "stateType": "INPUT",
          "layout": { "x": 735, "y": 105 },
          "fields": [
            { "fieldCode": "accountHolder", "fieldName": "Beneficiary Account Name", "fieldType": "TEXT", "required": true },
            { "fieldCode": "bankName", "fieldName": "Bank Name", "fieldType": "TEXT", "required": true },
            { "fieldCode": "accountNumber", "fieldName": "Bank Account Number", "fieldType": "TEXT", "required": true },
            { "fieldCode": "routingCode", "fieldName": "Routing / IFSC Code", "fieldType": "TEXT", "required": true }
          ],
          "actions": [
            { "actionCode": "SUBMIT_BANK", "actionName": "Proceed to Review", "actionType": "PRIMARY" }
          ],
          "transitions": [
            {
              "transitionCode": "T_BANK_1",
              "fromState": "BANK_DETAILS",
              "toState": "COMPLIANCE_REVIEW",
              "actionCode": "SUBMIT_BANK"
            }
          ]
        },
        {
          "stateCode": "COMPLIANCE_REVIEW",
          "stateName": "Compliance Review",
          "stateType": "INPUT",
          "layout": { "x": 935, "y": 105 },
          "fields": [
            { "fieldCode": "complianceNotes", "fieldName": "Auditor & Compliance Notes", "fieldType": "TEXTAREA", "required": true },
            { "fieldCode": "riskAssessment", "fieldName": "Risk Assessment Rating", "fieldType": "SELECT", "required": true, "options": [
              { "value": "LOW", "label": "Low Risk (Standard)" },
              { "value": "MEDIUM", "label": "Medium Risk (Monitored)" },
              { "value": "HIGH", "label": "High Risk (Enhanced Due Diligence)" }
            ]},
            { "fieldCode": "sanctionsChecked", "fieldName": "Sanctions & PEP Verification", "fieldType": "CHECKBOX", "required": true, "placeholder": "Sanctions & PEP list check completed" }
          ],
          "actions": [
            { "actionCode": "APPROVE", "actionName": "Approve Onboarding", "actionType": "PRIMARY" },
            { "actionCode": "REQUEST_CORRECTION", "actionName": "Request Information Correction", "actionType": "SECONDARY" }
          ],
          "transitions": [
            {
              "transitionCode": "T_REV_1",
              "fromState": "COMPLIANCE_REVIEW",
              "toState": "REFRESH_PARTY",
              "actionCode": "APPROVE"
            },
            {
              "transitionCode": "T_REV_2",
              "fromState": "COMPLIANCE_REVIEW",
              "toState": "CORRECTION_REQUIRED",
              "actionCode": "REQUEST_CORRECTION"
            }
          ]
        },
        {
          "stateCode": "CORRECTION_REQUIRED",
          "stateName": "Correction Required",
          "stateType": "INPUT",
          "layout": { "x": 735, "y": 260 },
          "fields": [
            { "fieldCode": "correctionRemarks", "fieldName": "Partner Explanation & Corrections", "fieldType": "TEXTAREA", "required": true }
          ],
          "actions": [
            { "actionCode": "RESUBMIT", "actionName": "Resubmit for Review", "actionType": "PRIMARY" }
          ],
          "transitions": [
            {
              "transitionCode": "T_CORR_1",
              "fromState": "CORRECTION_REQUIRED",
              "toState": "COMPLIANCE_REVIEW",
              "actionCode": "RESUBMIT"
            }
          ]
        },
        {
          "stateCode": "REFRESH_PARTY",
          "stateName": "Refresh Party Record",
          "stateType": "SYSTEM_TASK",
          "description": "Re-fetches the party record immediately before activation so the version used by ACTIVATE_PARTY''s optimistic-lock check is as fresh as possible.",
          "layout": { "x": 1035, "y": 55 },
          "execution": {
            "serviceCode": "PARTY_SERVICE",
            "operationCode": "VALIDATE_PARTNER",
            "handlerType": "REST",
            "httpMethod": "POST",
            "endpoint": "/api/v1/party/detail",
            "payloadTemplate": { "referenceId": "${businessReferenceId}" },
            "timeoutMs": 5000
          },
          "retryPolicy": {
            "enabled": true,
            "maxAttempts": 3,
            "initialIntervalMs": 1000,
            "multiplier": 2.0,
            "maxIntervalMs": 5000
          },
          "failurePolicy": {
            "businessFailure": "CORRECTION_REQUIRED",
            "technicalFailure": "CORRECTION_REQUIRED"
          },
          "transitions": [
            {
              "transitionCode": "T_REFRESH_1",
              "fromState": "REFRESH_PARTY",
              "toState": "ACTIVATE_PARTY",
              "actionCode": "*"
            }
          ]
        },
        {
          "stateCode": "ACTIVATE_PARTY",
          "stateName": "Activate Party",
          "stateType": "SYSTEM_TASK",
          "description": "Writes the onboarding outcome back into party-service: transitions the party record to ACTIVE using the version captured by REFRESH_PARTY. A concurrent modification (version mismatch) is routed to CORRECTION_REQUIRED for retry rather than failing the instance outright.",
          "layout": { "x": 1135, "y": 105 },
          "execution": {
            "serviceCode": "PARTY_SERVICE",
            "operationCode": "ACTIVATE_PARTY",
            "handlerType": "REST",
            "httpMethod": "POST",
            "endpoint": "/api/v1/party/status",
            "payloadTemplate": {
              "referenceId": "${businessReferenceId}",
              "statusCode": "ACTIVE",
              "reason": "Approved via PARTNER_ONBOARDING workflow compliance review",
              "version": "${version}"
            },
            "timeoutMs": 5000
          },
          "retryPolicy": {
            "enabled": true,
            "maxAttempts": 3,
            "initialIntervalMs": 1000,
            "multiplier": 2.0,
            "maxIntervalMs": 5000
          },
          "failurePolicy": {
            "businessFailure": "CORRECTION_REQUIRED",
            "technicalFailure": "CORRECTION_REQUIRED"
          },
          "transitions": [
            {
              "transitionCode": "T_ACT_1",
              "fromState": "ACTIVATE_PARTY",
              "toState": "END_SUCCESS",
              "actionCode": "*"
            }
          ]
        },
        {
          "stateCode": "END_SUCCESS",
          "stateName": "Onboarding Complete",
          "stateType": "TERMINAL_SUCCESS",
          "layout": { "x": 1335, "y": 105 }
        }
      ]
    }'::jsonb,
    'SYSTEM',
    CURRENT_TIMESTAMP,
    'SYSTEM',
    CURRENT_TIMESTAMP
)
ON CONFLICT (workflow_code, version) DO UPDATE SET
    workflow_name = EXCLUDED.workflow_name,
    description = EXCLUDED.description,
    status_code = 'PUBLISHED',
    active_code = 'ACTV',
    configuration_json = EXCLUDED.configuration_json,
    updated_at = CURRENT_TIMESTAMP;
