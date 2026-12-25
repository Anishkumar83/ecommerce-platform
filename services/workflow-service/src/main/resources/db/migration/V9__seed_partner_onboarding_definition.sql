-- ============================================================================
-- V9: Seed Default Partner Onboarding Workflow Definition
-- Purpose: Provides authoritative canonical workflow definition for generic
--          State Workflow Engine-driven Partner Onboarding.
-- ============================================================================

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
    'WDEF-PARTNER-ONBOARDING-V1',
    'PARTNER_ONBOARDING',
    'Partner Onboarding',
    'End-to-end partner verification, identity validation, banking setup, and compliance review.',
    1,
    'PUBLISHED',
    'ACTV',
    '{
      "workflowCode": "PARTNER_ONBOARDING",
      "workflowName": "Partner Onboarding",
      "version": 1,
      "initialState": "START",
      "description": "End-to-end partner verification, identity validation, banking setup, and compliance review.",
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
          "layout": { "x": 535, "y": 105 },
          "execution": {
            "serviceCode": "PARTNER_SERVICE",
            "operationCode": "VALIDATE_PARTNER",
            "handlerType": "REST",
            "httpMethod": "POST",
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
            "businessFailureDestination": "CORRECTION_REQUIRED",
            "technicalFailureDestination": "CORRECTION_REQUIRED"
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
              "toState": "END_SUCCESS",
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
          "stateCode": "END_SUCCESS",
          "stateName": "Onboarding Complete",
          "stateType": "TERMINAL_SUCCESS",
          "layout": { "x": 1135, "y": 105 }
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
