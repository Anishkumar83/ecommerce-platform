import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  ApiResponse,
  PageDto,
  WorkflowConfig,
  WorkflowDefinitionDetail,
  WorkflowDefinitionSummary,
  WorkflowInstanceDetail,
  WorkflowInstanceSummary,
  WorkflowInstanceAudit,
  WorkflowSimulationResult,
  WorkflowStats,
  WorkflowValidationResult,
  SaveWorkflowDefinitionRequest,
  CreateWorkflowVersionRequest,
  RetireWorkflowDefinitionRequest,
  ResumeWorkflowInstanceRequest,
  FindActiveWorkflowInstanceRequest
} from '../models/workflow.models';

@Injectable({
  providedIn: 'root'
})
export class WorkflowService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/workflow';

  // ========================================================
  // WORKFLOW DEFINITIONS
  // ========================================================

  createDefinition(payload: {
    workflowCode: string;
    workflowName: string;
    description?: string;
    configuration: WorkflowConfig;
    actor?: string;
  }): Observable<WorkflowDefinitionDetail> {
    return this.http
      .post<ApiResponse<WorkflowDefinitionDetail>>(`${this.baseUrl}/definitions/create`, payload)
      .pipe(map(res => res.data));
  }

  updateDefinition(payload: {
    referenceId: string;
    workflowName?: string;
    description?: string;
    configuration: WorkflowConfig;
    actor?: string;
  }): Observable<WorkflowDefinitionDetail> {
    return this.http
      .post<ApiResponse<WorkflowDefinitionDetail>>(`${this.baseUrl}/definitions/update`, payload)
      .pipe(map(res => res.data));
  }

  saveDefinition(payload: SaveWorkflowDefinitionRequest): Observable<WorkflowDefinitionDetail> {
    return this.http
      .post<ApiResponse<WorkflowDefinitionDetail>>(`${this.baseUrl}/definition/save`, payload)
      .pipe(map(res => res.data));
  }

  createVersion(payload: CreateWorkflowVersionRequest): Observable<WorkflowDefinitionDetail> {
    return this.http
      .post<ApiResponse<WorkflowDefinitionDetail>>(`${this.baseUrl}/definition/create-version`, payload)
      .pipe(map(res => res.data));
  }

  getVersions(payload: { workflowCode: string }): Observable<WorkflowDefinitionSummary[]> {
    return this.http
      .post<ApiResponse<WorkflowDefinitionSummary[]>>(`${this.baseUrl}/definition/versions`, payload)
      .pipe(map(res => res.data));
  }

  retireDefinition(payload: RetireWorkflowDefinitionRequest): Observable<WorkflowDefinitionDetail> {
    return this.http
      .post<ApiResponse<WorkflowDefinitionDetail>>(`${this.baseUrl}/definition/retire`, payload)
      .pipe(map(res => res.data));
  }

  deleteDefinition(payload: RetireWorkflowDefinitionRequest): Observable<WorkflowDefinitionDetail> {
    return this.http
      .post<ApiResponse<WorkflowDefinitionDetail>>(`${this.baseUrl}/definition/delete`, payload)
      .pipe(map(res => res.data));
  }

  publishDefinition(payload: { referenceId: string; actor?: string }): Observable<WorkflowDefinitionDetail> {
    return this.http
      .post<ApiResponse<WorkflowDefinitionDetail>>(`${this.baseUrl}/definitions/publish`, payload)
      .pipe(map(res => res.data));
  }

  validateDefinition(payload: { referenceId?: string; configuration?: WorkflowConfig }): Observable<WorkflowValidationResult> {
    return this.http
      .post<ApiResponse<WorkflowValidationResult>>(`${this.baseUrl}/definitions/validate`, payload)
      .pipe(map(res => res.data));
  }

  getDefinition(payload: { referenceId?: string; workflowCode?: string; version?: number; id?: number }): Observable<WorkflowDefinitionDetail> {
    return this.http
      .post<ApiResponse<WorkflowDefinitionDetail>>(`${this.baseUrl}/definitions/get`, payload)
      .pipe(map(res => res.data));
  }

  searchDefinitions(payload: {
    query?: string;
    workflowCode?: string;
    statusCode?: string;
    activeCode?: string;
    page?: number;
    size?: number;
  }): Observable<PageDto<WorkflowDefinitionSummary>> {
    return this.http
      .post<ApiResponse<PageDto<WorkflowDefinitionSummary>>>(`${this.baseUrl}/definitions/search`, payload)
      .pipe(map(res => res.data));
  }

  getDefinitionStats(): Observable<Record<string, number>> {
    return this.http
      .post<ApiResponse<Record<string, number>>>(`${this.baseUrl}/definitions/stats`, {})
      .pipe(map(res => res.data));
  }

  // ========================================================
  // WORKFLOW INSTANCES
  // ========================================================

  startInstance(payload: {
    workflowCode: string;
    workflowVersion?: number;
    businessReferenceId: string;
    businessType: string;
    initialData?: Record<string, any>;
    actor?: string;
    forceRestart?: boolean;
  }): Observable<WorkflowInstanceDetail> {
    return this.http
      .post<ApiResponse<WorkflowInstanceDetail>>(`${this.baseUrl}/instances/start`, payload)
      .pipe(map(res => res.data));
  }

  resumeInstance(payload: ResumeWorkflowInstanceRequest): Observable<WorkflowInstanceDetail> {
    return this.http
      .post<ApiResponse<WorkflowInstanceDetail>>(`${this.baseUrl}/instances/resume`, payload)
      .pipe(map(res => res.data));
  }

  findActiveInstance(payload: FindActiveWorkflowInstanceRequest): Observable<WorkflowInstanceDetail> {
    return this.http
      .post<ApiResponse<WorkflowInstanceDetail>>(`${this.baseUrl}/instances/find-active`, payload)
      .pipe(map(res => res.data));
  }

  executeAction(payload: {
    instanceReferenceId: string;
    actionCode: string;
    data?: Record<string, any>;
    actor?: string;
  }): Observable<WorkflowInstanceDetail> {
    return this.http
      .post<ApiResponse<WorkflowInstanceDetail>>(`${this.baseUrl}/instances/execute-action`, payload)
      .pipe(map(res => res.data));
  }

  saveDraft(payload: {
    instanceReferenceId: string;
    data?: Record<string, any>;
    actor?: string;
  }): Observable<WorkflowInstanceDetail> {
    return this.http
      .post<ApiResponse<WorkflowInstanceDetail>>(`${this.baseUrl}/instances/save-draft`, payload)
      .pipe(map(res => res.data));
  }

  getInstance(payload: {
    referenceId?: string;
    businessReferenceId?: string;
    workflowCode?: string;
    id?: number;
  }): Observable<WorkflowInstanceDetail> {
    return this.http
      .post<ApiResponse<WorkflowInstanceDetail>>(`${this.baseUrl}/instances/get`, payload)
      .pipe(map(res => res.data));
  }

  searchInstances(payload: {
    workflowCode?: string;
    businessReferenceId?: string;
    businessType?: string;
    currentState?: string;
    statusCode?: string;
    page?: number;
    size?: number;
  }): Observable<PageDto<WorkflowInstanceSummary>> {
    return this.http
      .post<ApiResponse<PageDto<WorkflowInstanceSummary>>>(`${this.baseUrl}/instances/search`, payload)
      .pipe(map(res => res.data));
  }

  retryTask(payload: { instanceReferenceId: string; actor?: string }): Observable<WorkflowInstanceDetail> {
    return this.http
      .post<ApiResponse<WorkflowInstanceDetail>>(`${this.baseUrl}/instances/retry`, payload)
      .pipe(map(res => res.data));
  }

  cancelInstance(payload: { instanceReferenceId: string; reason?: string; actor?: string }): Observable<WorkflowInstanceDetail> {
    return this.http
      .post<ApiResponse<WorkflowInstanceDetail>>(`${this.baseUrl}/instances/cancel`, payload)
      .pipe(map(res => res.data));
  }

  getInstanceStats(): Observable<WorkflowStats> {
    return this.http
      .post<ApiResponse<WorkflowStats>>(`${this.baseUrl}/instances/stats`, {})
      .pipe(map(res => res.data));
  }

  // ========================================================
  // WORKFLOW SIMULATOR
  // ========================================================

  simulateWorkflow(payload: {
    workflowDefinitionReferenceId?: string;
    workflowCode?: string;
    configuration?: WorkflowConfig;
    initialData?: Record<string, any>;
    actionSequence?: Array<{ actionCode: string; stepData?: Record<string, any> }>;
    autoRunSystemTasks?: boolean;
  }): Observable<WorkflowSimulationResult> {
    return this.http
      .post<ApiResponse<WorkflowSimulationResult>>(`${this.baseUrl}/simulator/run`, payload)
      .pipe(map(res => res.data));
  }

  // ========================================================
  // WORKFLOW AUDIT
  // ========================================================

  searchAudits(payload: {
    workflowInstanceId?: number;
    stateCode?: string;
    eventCode?: string;
    statusCode?: string;
    page?: number;
    size?: number;
  }): Observable<PageDto<WorkflowInstanceAudit>> {
    return this.http
      .post<ApiResponse<PageDto<WorkflowInstanceAudit>>>(`${this.baseUrl}/audits/search`, payload)
      .pipe(map(res => res.data));
  }
}
