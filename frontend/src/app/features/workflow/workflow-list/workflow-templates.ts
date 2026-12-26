import { WorkflowConfig } from '../models/workflow.models';

export type WorkflowTemplate = 'ONBOARDING_KYC' | 'EMPTY';

/** The starting configuration for a new workflow. */
export function buildTemplateConfig(code: string, name: string, template: WorkflowTemplate): WorkflowConfig {
  if (template === 'ONBOARDING_KYC') {
    return {
      workflowCode: code,
      workflowName: name,
      initialState: 'BASIC_INFO',
      states: [
        {
          stateCode: 'BASIC_INFO',
          stateName: 'Organization Information',
          stateType: 'INPUT' as const,
          category: 'ONBOARDING',
          description: 'Collect identity and organizational profile',
          layout: { x: 100, y: 150 },
          fields: [
            { fieldCode: 'legalName', fieldName: 'Legal Entity Name', fieldType: 'TEXT' as const, required: true },
            { fieldCode: 'taxId', fieldName: 'Tax ID / Registration Number', fieldType: 'TEXT' as const, required: true },
            { fieldCode: 'annualRevenue', fieldName: 'Estimated Annual Revenue ($)', fieldType: 'NUMBER' as const, required: true }
          ],
          actions: [
            { actionCode: 'SUBMIT_INFO', actionName: 'Submit Information', actionType: 'PRIMARY' as const }
          ],
          transitions: [
            { transitionCode: 'T1', fromState: 'BASIC_INFO', toState: 'AUTOMATED_KYC', actionCode: 'SUBMIT_INFO', priority: 1 }
          ]
        },
        {
          stateCode: 'AUTOMATED_KYC',
          stateName: 'Automated KYC & Sanctions',
          stateType: 'SYSTEM_TASK' as const,
          category: 'VERIFICATION',
          description: 'Calls microservice to verify sanctions and compliance registry',
          layout: { x: 380, y: 150 },
          execution: {
            serviceCode: 'PARTY_SERVICE',
            endpoint: '/api/v1/party/detail',
            payloadTemplate: { referenceId: '${businessReferenceId}' },
            handlerType: 'REST' as const,
            httpMethod: 'POST' as const,
            timeoutMs: 5000
          },
          transitions: [
            {
              transitionCode: 'T2',
              fromState: 'AUTOMATED_KYC',
              toState: 'APPROVED',
              actionCode: '*',
              priority: 1,
              condition: { conditionType: 'EXPRESSION' as const, expression: "#data['annualRevenue'] >= 500000" }
            },
            {
              transitionCode: 'T3',
              fromState: 'AUTOMATED_KYC',
              toState: 'COMPLIANCE_REVIEW',
              actionCode: '*',
              priority: 2,
              condition: { conditionType: 'ALWAYS_TRUE' as const }
            }
          ]
        },
        {
          stateCode: 'COMPLIANCE_REVIEW',
          stateName: 'Compliance Officer Review',
          stateType: 'HUMAN_REVIEW' as const,
          category: 'APPROVAL',
          assigneeRole: 'COMPLIANCE_OFFICER',
          description: 'Manual review required for standard tier applications',
          layout: { x: 660, y: 250 },
          fields: [
            { fieldCode: 'complianceNotes', fieldName: 'Review Findings & Notes', fieldType: 'TEXTAREA' as const, required: true },
            { fieldCode: 'riskRating', fieldName: 'Assigned Risk Rating', fieldType: 'SELECT' as const, required: true,
              options: [
                { label: 'Low Risk', value: 'LOW' },
                { label: 'Medium Risk', value: 'MEDIUM' },
                { label: 'High Risk', value: 'HIGH' }
              ]
            }
          ],
          actions: [
            { actionCode: 'APPROVE', actionName: 'Approve Application', actionType: 'PRIMARY' as const },
            { actionCode: 'REJECT', actionName: 'Reject Application', actionType: 'DANGER' as const, requiresConfirmation: true }
          ],
          transitions: [
            { transitionCode: 'T4', fromState: 'COMPLIANCE_REVIEW', toState: 'APPROVED', actionCode: 'APPROVE', priority: 1 },
            { transitionCode: 'T5', fromState: 'COMPLIANCE_REVIEW', toState: 'REJECTED', actionCode: 'REJECT', priority: 1 }
          ]
        },
        {
          stateCode: 'APPROVED',
          stateName: 'Active & Approved',
          stateType: 'TERMINAL_SUCCESS' as const,
          category: 'COMPLETE',
          description: 'Onboarding completed and account activated',
          layout: { x: 940, y: 150 }
        },
        {
          stateCode: 'REJECTED',
          stateName: 'Application Rejected',
          stateType: 'TERMINAL_REJECT' as const,
          category: 'COMPLETE',
          description: 'Application declined by compliance',
          layout: { x: 940, y: 320 }
        }
      ]
    };
  }

  return {
    workflowCode: code,
    workflowName: name,
    initialState: 'DRAFT_STATE',
    states: [
      {
        stateCode: 'DRAFT_STATE',
        stateName: 'Initial State',
        stateType: 'INPUT' as const,
        layout: { x: 200, y: 200 },
        actions: [{ actionCode: 'NEXT', actionName: 'Proceed', actionType: 'PRIMARY' as const }],
        transitions: []
      }
    ]
  };
}
