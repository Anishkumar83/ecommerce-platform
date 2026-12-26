import { WorkflowConfig } from '../models/workflow.models';

/** Starting points offered in the designer. Positions are worked out by the canvas layout. */
export function partnerOnboardingTemplate(): WorkflowConfig {
  return {
    workflowCode: 'PARTNER_ONBOARDING',
    workflowName: 'Partner Onboarding',
    description: 'End-to-end multi-step partner verification, automated KYC, and document approval.',
    initialState: 'START',
    states: [
      {
        stateCode: 'START',
        stateName: 'Start',
        stateType: 'INITIAL',
        transitions: [{ transitionCode: 'T_START_1', fromState: 'START', toState: 'BASIC_DETAILS', actionCode: '*' }]
      },
      {
        stateCode: 'BASIC_DETAILS',
        stateName: 'Basic Details',
        stateType: 'INPUT',
        fields: [
          { fieldCode: 'partnerName', fieldName: 'Partner Legal Name', fieldType: 'TEXT', required: true },
          { fieldCode: 'contactEmail', fieldName: 'Primary Contact Email', fieldType: 'EMAIL', required: true },
          { fieldCode: 'phoneNumber', fieldName: 'Phone Number', fieldType: 'PHONE', required: true },
          { fieldCode: 'country', fieldName: 'Country of Incorporation', fieldType: 'SELECT', required: true }
        ],
        actions: [{ actionCode: 'NEXT', actionName: 'Next', actionType: 'PRIMARY' }],
        transitions: [{ transitionCode: 'T_BASIC_1', fromState: 'BASIC_DETAILS', toState: 'BUSINESS_DETAILS', actionCode: 'NEXT' }]
      },
      {
        stateCode: 'BUSINESS_DETAILS',
        stateName: 'Business Details',
        stateType: 'INPUT',
        fields: [
          { fieldCode: 'businessType', fieldName: 'Entity Type', fieldType: 'SELECT', required: true },
          { fieldCode: 'regNumber', fieldName: 'Company Registration No.', fieldType: 'TEXT', required: true },
          { fieldCode: 'taxId', fieldName: 'Federal Tax ID', fieldType: 'TEXT', required: true },
          { fieldCode: 'websiteUrl', fieldName: 'Official Website', fieldType: 'TEXT', required: false },
          { fieldCode: 'yearFounded', fieldName: 'Year Founded', fieldType: 'NUMBER', required: true }
        ],
        actions: [{ actionCode: 'NEXT', actionName: 'Next', actionType: 'PRIMARY' }],
        transitions: [{ transitionCode: 'T_BUS_1', fromState: 'BUSINESS_DETAILS', toState: 'CREATE_PARTNER', actionCode: 'NEXT' }]
      },
      {
        stateCode: 'CREATE_PARTNER',
        stateName: 'Create Partner',
        stateType: 'SYSTEM_TASK',
        execution: {
          serviceCode: 'PARTNER_SERVICE',
          endpoint: '/api/v1/partners/create',
          handlerType: 'REST',
          httpMethod: 'POST',
          timeoutMs: 5000
        },
        transitions: [{ transitionCode: 'T_CP_1', fromState: 'CREATE_PARTNER', toState: 'KYC_DETAILS', actionCode: '*' }]
      },
      {
        stateCode: 'KYC_DETAILS',
        stateName: 'KYC Details',
        stateType: 'INPUT',
        fields: [
          { fieldCode: 'panNumber', fieldName: 'PAN / Tax Identifier', fieldType: 'TEXT', required: true },
          { fieldCode: 'gstNumber', fieldName: 'GST Identification No.', fieldType: 'TEXT', required: true },
          { fieldCode: 'aadhaarNumber', fieldName: 'Signatory ID (Aadhaar)', fieldType: 'TEXT', required: true }
        ],
        actions: [{ actionCode: 'NEXT', actionName: 'Next', actionType: 'PRIMARY' }],
        transitions: [{ transitionCode: 'T_KYC_1', fromState: 'KYC_DETAILS', toState: 'KYC_REQUIRED', actionCode: 'NEXT' }]
      },
      {
        stateCode: 'KYC_REQUIRED',
        stateName: 'KYC Required?',
        stateType: 'DECISION',
        transitions: [
          {
            transitionCode: 'T_DEC_YES',
            fromState: 'KYC_REQUIRED',
            toState: 'FORK_KYC',
            actionCode: 'Yes',
            condition: { conditionType: 'ALWAYS_TRUE' }
          },
          {
            transitionCode: 'T_DEC_NO',
            fromState: 'KYC_REQUIRED',
            toState: 'DOCUMENT_UPLOAD',
            actionCode: 'No',
            condition: { conditionType: 'EXPRESSION', expression: "#data['exemptKyc'] == true" }
          }
        ]
      },
      {
        stateCode: 'FORK_KYC',
        stateName: 'Fork (KYC)',
        stateType: 'FORK',
        transitions: [
          { transitionCode: 'T_FORK_1', fromState: 'FORK_KYC', toState: 'VERIFY_PAN', actionCode: '*' },
          { transitionCode: 'T_FORK_2', fromState: 'FORK_KYC', toState: 'VERIFY_GST', actionCode: '*' },
          { transitionCode: 'T_FORK_3', fromState: 'FORK_KYC', toState: 'VERIFY_AADHAAR', actionCode: '*' }
        ]
      },
      {
        stateCode: 'VERIFY_PAN',
        stateName: 'Verify PAN',
        stateType: 'SYSTEM_TASK',
        execution: {
          serviceCode: 'KYC_SERVICE',
          endpoint: '/api/v1/kyc/pan/verify',
          handlerType: 'REST',
          httpMethod: 'POST',
          timeoutMs: 30000
        },
        transitions: [{ transitionCode: 'T_VPAN_1', fromState: 'VERIFY_PAN', toState: 'JOIN_KYC', actionCode: '*' }]
      },
      {
        stateCode: 'VERIFY_GST',
        stateName: 'Verify GST',
        stateType: 'SYSTEM_TASK',
        execution: {
          serviceCode: 'KYC_SERVICE',
          endpoint: '/api/v1/kyc/gst/verify',
          handlerType: 'REST',
          httpMethod: 'POST',
          timeoutMs: 30000
        },
        transitions: [{ transitionCode: 'T_VGST_1', fromState: 'VERIFY_GST', toState: 'JOIN_KYC', actionCode: '*' }]
      },
      {
        stateCode: 'VERIFY_AADHAAR',
        stateName: 'Verify Aadhaar',
        stateType: 'SYSTEM_TASK',
        execution: {
          serviceCode: 'KYC_SERVICE',
          endpoint: '/api/v1/kyc/aadhaar/verify',
          handlerType: 'REST',
          httpMethod: 'POST',
          timeoutMs: 30000
        },
        transitions: [{ transitionCode: 'T_VAAD_1', fromState: 'VERIFY_AADHAAR', toState: 'JOIN_KYC', actionCode: '*' }]
      },
      {
        stateCode: 'JOIN_KYC',
        stateName: 'Join (KYC)',
        stateType: 'JOIN',
        transitions: [{ transitionCode: 'T_JOIN_1', fromState: 'JOIN_KYC', toState: 'BANK_DETAILS', actionCode: '*' }]
      },
      {
        stateCode: 'BANK_DETAILS',
        stateName: 'Bank Details',
        stateType: 'INPUT',
        fields: [
          { fieldCode: 'accountHolder', fieldName: 'Beneficiary Name', fieldType: 'TEXT', required: true },
          { fieldCode: 'bankName', fieldName: 'Bank Name', fieldType: 'TEXT', required: true },
          { fieldCode: 'accountNumber', fieldName: 'Account Number', fieldType: 'TEXT', required: true },
          { fieldCode: 'routingCode', fieldName: 'IFSC / Routing Code', fieldType: 'TEXT', required: true }
        ],
        actions: [{ actionCode: 'NEXT', actionName: 'Next', actionType: 'PRIMARY' }],
        transitions: [{ transitionCode: 'T_BANK_1', fromState: 'BANK_DETAILS', toState: 'DOCUMENT_UPLOAD', actionCode: 'NEXT' }]
      },
      {
        stateCode: 'DOCUMENT_UPLOAD',
        stateName: 'Upload Documents',
        stateType: 'INPUT',
        fields: [
          { fieldCode: 'regCertificate', fieldName: 'Company Registration Certificate', fieldType: 'FILE_UPLOAD', required: true },
          { fieldCode: 'taxCertificate', fieldName: 'Tax Exemption / GST Certificate', fieldType: 'FILE_UPLOAD', required: true }
        ],
        actions: [{ actionCode: 'SUBMIT', actionName: 'Submit for Approval', actionType: 'PRIMARY' }],
        transitions: [{ transitionCode: 'T_DOC_1', fromState: 'DOCUMENT_UPLOAD', toState: 'FINAL_APPROVAL', actionCode: 'SUBMIT' }]
      },
      {
        stateCode: 'FINAL_APPROVAL',
        stateName: 'Final Approval',
        stateType: 'SYSTEM_TASK',
        execution: {
          serviceCode: 'PARTNER_SERVICE',
          endpoint: '/api/v1/partners/approve',
          handlerType: 'REST',
          httpMethod: 'POST',
          timeoutMs: 5000
        },
        transitions: [{ transitionCode: 'T_APP_1', fromState: 'FINAL_APPROVAL', toState: 'END', actionCode: '*' }]
      },
      {
        stateCode: 'END',
        stateName: 'End',
        stateType: 'TERMINAL_SUCCESS',
        transitions: []
      }
    ]
  };
}

export function simpleApprovalTemplate(): WorkflowConfig {
  return {
    workflowCode: 'SIMPLE_APPROVAL',
    workflowName: 'Simple approval',
    description: 'Streamlined input submission, review, and auto-completion.',
    initialState: 'START',
    states: [
      {
        stateCode: 'START',
        stateName: 'Start',
        stateType: 'INITIAL',
        transitions: [{ transitionCode: 'T_S1', fromState: 'START', toState: 'SUBMIT_DETAILS', actionCode: '*' }]
      },
      {
        stateCode: 'SUBMIT_DETAILS',
        stateName: 'Submit Details',
        stateType: 'INPUT',
        fields: [
          { fieldCode: 'fullName', fieldName: 'Full Name', fieldType: 'TEXT', required: true },
          { fieldCode: 'notes', fieldName: 'Notes / Reason', fieldType: 'TEXTAREA', required: true }
        ],
        actions: [{ actionCode: 'SUBMIT', actionName: 'Submit', actionType: 'PRIMARY' }],
        transitions: [{ transitionCode: 'T_S2', fromState: 'SUBMIT_DETAILS', toState: 'MANAGER_APPROVAL', actionCode: 'SUBMIT' }]
      },
      {
        stateCode: 'MANAGER_APPROVAL',
        stateName: 'Manager Review',
        stateType: 'HUMAN_REVIEW',
        actions: [
          { actionCode: 'APPROVE', actionName: 'Approve', actionType: 'PRIMARY' },
          { actionCode: 'REJECT', actionName: 'Reject', actionType: 'DANGER' }
        ],
        transitions: [
          { transitionCode: 'T_S3', fromState: 'MANAGER_APPROVAL', toState: 'END', actionCode: 'APPROVE' }
        ]
      },
      {
        stateCode: 'END',
        stateName: 'End',
        stateType: 'TERMINAL_SUCCESS',
        transitions: []
      }
    ]
  };
}

export function merchantVerificationTemplate(): WorkflowConfig {
  return {
    workflowCode: 'PAYMENT_VERIFICATION',
    workflowName: 'Merchant and payment verification',
    description: 'Bank account validation and micro-deposit checking flow.',
    initialState: 'START',
    states: [
      {
        stateCode: 'START',
        stateName: 'Start',
        stateType: 'INITIAL',
        transitions: [{ transitionCode: 'T_P1', fromState: 'START', toState: 'BANK_FORM', actionCode: '*' }]
      },
      {
        stateCode: 'BANK_FORM',
        stateName: 'Bank Details',
        stateType: 'INPUT',
        fields: [
          { fieldCode: 'accNum', fieldName: 'Account Number', fieldType: 'TEXT', required: true },
          { fieldCode: 'bankCode', fieldName: 'Routing Code', fieldType: 'TEXT', required: true }
        ],
        actions: [{ actionCode: 'VERIFY', actionName: 'Verify Account', actionType: 'PRIMARY' }],
        transitions: [{ transitionCode: 'T_P2', fromState: 'BANK_FORM', toState: 'DEPOSIT_CHECK', actionCode: 'VERIFY' }]
      },
      {
        stateCode: 'DEPOSIT_CHECK',
        stateName: 'Micro-Deposit Check',
        stateType: 'SYSTEM_TASK',
        execution: {
          serviceCode: 'PAYMENT_SERVICE',
          endpoint: '/api/v1/payment/verify-deposit',
          handlerType: 'REST',
          httpMethod: 'POST',
          timeoutMs: 10000
        },
        transitions: [{ transitionCode: 'T_P3', fromState: 'DEPOSIT_CHECK', toState: 'END', actionCode: '*' }]
      },
      {
        stateCode: 'END',
        stateName: 'Active Merchant',
        stateType: 'TERMINAL_SUCCESS',
        transitions: []
      }
    ]
  };
}
