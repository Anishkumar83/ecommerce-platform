export type StateType =
  | 'INITIAL'
  | 'INPUT'
  | 'SYSTEM_TASK'
  | 'DECISION'
  | 'HUMAN_REVIEW'
  | 'WAIT'
  | 'FORK'
  | 'JOIN'
  | 'TERMINAL_SUCCESS'
  | 'TERMINAL_REJECT';

export type ActionType = 'PRIMARY' | 'SECONDARY' | 'DANGER' | 'DEFAULT';

export type FieldType =
  | 'TEXT'
  | 'NUMBER'
  | 'EMAIL'
  | 'PHONE'
  | 'SELECT'
  | 'RADIO'
  | 'CHECKBOX'
  | 'TEXTAREA'
  | 'DATE'
  | 'FILE_UPLOAD'
  | 'JSON';

export interface FieldOptionConfig {
  label: string;
  value: string;
  description?: string;
}

export interface FieldValidationConfig {
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  customErrorMessage?: string;
}

export interface FieldConfig {
  fieldCode: string;
  fieldName: string;
  fieldType: FieldType;
  required: boolean;
  readOnly?: boolean;
  defaultValue?: any;
  placeholder?: string;
  tooltip?: string;
  options?: FieldOptionConfig[];
  validation?: FieldValidationConfig;
  visibleCondition?: string;
  order?: number;
}

export interface ActionConfig {
  actionCode: string;
  actionName: string;
  actionType?: ActionType;
  targetState?: string;
  requiresConfirmation?: boolean;
  confirmationMessage?: string;
  permissionRequired?: string;
  icon?: string;
}

export interface ConditionConfig {
  conditionType: 'EXPRESSION' | 'EQUALS' | 'NOT_EQUALS' | 'GREATER_THAN' | 'LESS_THAN' | 'CONTAINS' | 'ALWAYS_TRUE';
  field?: string;
  operator?: string;
  value?: any;
  expression?: string;
}

export interface TransitionConfig {
  transitionCode: string;
  fromState: string;
  toState: string;
  actionCode: string; // Action triggering transition, or '*' for automatic
  condition?: ConditionConfig;
  priority?: number;
  description?: string;
}

export interface FailurePolicyConfig {
  businessFailure?: string;
  technicalFailure?: string;
  retryExhausted?: string;
}

export interface ExecutionConfig {
  serviceCode?: string; // e.g. PARTY_SERVICE, IDENTITY_SERVICE
  operationCode?: string; // e.g. VALIDATE_KYC, CREATE_PARTY
  endpoint?: string;
  httpMethod?: 'POST' | 'GET' | 'PUT';
  headers?: Record<string, string>;
  payloadTemplate?: Record<string, any>;
  handlerType?: 'REST' | 'KAFKA' | 'NOTIFICATION';
  timeoutMs?: number;
}

export interface RetryPolicyConfig {
  enabled?: boolean;
  maxAttempts: number;
  initialIntervalMs: number;
  multiplier: number;
  maxIntervalMs: number;
  strategy?: string;
  retryableErrorCodes?: string[];
  nonRetryableErrorCodes?: string[];
  jitter?: boolean;
}

export interface StateLayoutConfig {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

export interface StateConfig {
  stateCode: string;
  stateName: string;
  stateType: StateType;
  description?: string;
  category?: string;
  assigneeRole?: string;
  layout?: StateLayoutConfig;
  fields?: FieldConfig[];
  actions?: ActionConfig[];
  transitions?: TransitionConfig[];
  execution?: ExecutionConfig;
  retryPolicy?: RetryPolicyConfig;
  failurePolicy?: FailurePolicyConfig;
  joinStrategy?: 'ALL' | 'ANY' | 'N_OF_M';
  joinThreshold?: number;
  forkBranches?: string[];
  validationRules?: Array<{ ruleCode: string; expression: string; errorMessage: string }>;
}

export interface WorkflowConfig {
  workflowCode: string;
  workflowName: string;
  version?: number;
  initialState: string;
  description?: string;
  states: StateConfig[];
  globalValidations?: Array<{ ruleCode: string; expression: string; errorMessage: string }>;
  variables?: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface SaveWorkflowDefinitionRequest {
  referenceId?: string;
  workflowCode: string;
  workflowName: string;
  description?: string;
  configuration: WorkflowConfig;
  actor?: string;
}

export interface CreateWorkflowVersionRequest {
  referenceId?: string;
  workflowCode: string;
  description?: string;
  actor?: string;
}

export interface RetireWorkflowDefinitionRequest {
  referenceId?: string;
  workflowCode?: string;
  version?: number;
  actor?: string;
  reason?: string;
}

export interface WorkflowDefinitionVersionsRequest {
  workflowCode: string;
}

export interface WorkflowDefinitionSummary {
  id: number;
  referenceId: string;
  workflowCode: string;
  workflowName: string;
  description?: string;
  version: number;
  statusCode: string;
  activeCode: string;
  totalStates: number;
  initialState?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowDefinitionDetail extends WorkflowDefinitionSummary {
  configuration: WorkflowConfig;
  totalTransitions: number;
  updatedBy?: string;
}

export interface WorkflowInstanceSummary {
  id: number;
  referenceId: string;
  workflowCode: string;
  workflowVersion: number;
  businessReferenceId: string;
  businessType: string;
  currentState: string;
  statusCode: string;
  activeCode: string;
  startedBy: string;
  startedAt: string;
  lastActivityAt: string;
  completedAt?: string;
  correlationId?: string;
}

export interface WorkflowInstanceAudit {
  id: number;
  referenceId: string;
  workflowInstanceId: number;
  stateCode: string;
  eventCode: string;
  actionCode?: string;
  fromState?: string;
  toState?: string;
  statusCode: string;
  taskReferenceId?: string;
  serviceCode?: string;
  operationCode?: string;
  handlerType?: string;
  attemptNumber: number;
  startedAt: string;
  completedAt?: string;
  durationMs?: number;
  errorCode?: string;
  errorMessage?: string;
  retryable?: boolean;
  requestMetadata?: Record<string, any>;
  responseMetadata?: Record<string, any>;
  auditData?: Record<string, any>;
  performedBy: string;
  correlationId?: string;
  executionId?: string;
  createdAt: string;
}

export interface WorkflowInstanceDetail extends WorkflowInstanceSummary {
  version: number;
  createdAt: string;
  updatedAt: string;
  currentStateConfig?: StateConfig;
  availableActions?: ActionConfig[];
  currentStateData?: Record<string, any>;
  accumulatedData?: Record<string, any>;
  recentAudit?: WorkflowInstanceAudit[];
  created?: boolean;
  resumed?: boolean;
}

export interface ResumeWorkflowInstanceRequest {
  instanceReferenceId?: string;
  workflowCode?: string;
  businessReferenceId?: string;
  data?: Record<string, any>;
  correlationId?: string;
  actor?: string;
}

export interface FindActiveWorkflowInstanceRequest {
  workflowCode: string;
  businessReferenceId: string;
}

export interface WorkflowValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface SimulationStep {
  stepNumber: number;
  fromState: string;
  actionCode: string;
  toState: string;
  stateType: StateType;
  transitionMatched: boolean;
  matchedCondition?: string;
  inputData?: Record<string, any>;
  outputData?: Record<string, any>;
  logMessage?: string;
}

export interface WorkflowSimulationResult {
  completed: boolean;
  finalState: string;
  finalStatus: string;
  path: string[];
  steps: SimulationStep[];
  accumulatedData: Record<string, any>;
  executionLogs: string[];
  errors: string[];
}

export interface WorkflowStats {
  totalDefinitions: number;
  activeDefinitions: number;
  draftDefinitions: number;
  publishedDefinitions: number;
  totalInstances: number;
  inProgressInstances: number;
  completedInstances: number;
  failedInstances: number;
  pausedInstances: number;
  statusDistribution?: Record<string, number>;
  workflowDistribution?: Record<string, number>;
  /** The last 30 days, oldest first. */
  dailyRuns?: { day: string; started: number; completed: number }[];
}

export interface ApiResponse<T> {
  success: boolean;
  code: string;
  message: string;
  data: T;
  executionId?: string;
  correlationId?: string;
  timestamp: string;
}

export interface PageDto<T> {
  items: T[];
  content?: T[];
  pageNumber: number;
  pageSize: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
  hasPrevious: boolean;
}
