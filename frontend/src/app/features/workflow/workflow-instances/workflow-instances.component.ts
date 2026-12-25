import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { WorkflowService } from '../services/workflow.service';
import {
  WorkflowDefinitionSummary,
  WorkflowInstanceDetail,
  WorkflowInstanceSummary
} from '../models/workflow.models';

@Component({
  selector: 'app-workflow-instances',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="instances-page">
      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="breadcrumb">
            <span class="breadcrumb-item" routerLink="/workflows">Workflows</span>
            <span class="breadcrumb-separator">/</span>
            <span class="breadcrumb-current">Runtime Instances</span>
          </div>
          <h1 class="page-title">Workflow Executions & Tasks</h1>
          <p class="page-subtitle">Platform-wide state machine runtime monitoring, task assignments, and audit trace</p>
        </div>

        <div class="header-actions">
          <button class="btn btn-primary" (click)="openStartModal()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
            Start New Workflow Run
          </button>
        </div>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar surface-card">
        <div class="search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="search-icon">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            placeholder="Search by business reference ID (e.g. PTY2026...), code, or type..."
            [(ngModel)]="searchBusinessRef"
            (keyup.enter)="loadInstances()"
            class="search-input"
          />
        </div>

        <div class="filter-controls">
          <select [(ngModel)]="selectedStatus" (change)="loadInstances()" class="filter-select">
            <option value="">All Statuses</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
            <option value="PAUSED">Paused / Awaiting Input</option>
            <option value="FAILED">Failed Task</option>
            <option value="CANCELLED">Cancelled</option>
          </select>

          <button class="btn btn-secondary btn-icon-only" (click)="loadInstances()" title="Refresh">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon" [class.animate-spin]="loading()">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Table View -->
      <div class="table-container surface-card">
        @if (loading()) {
          <div class="loading-state">
            <div class="loading-spinner"></div>
            <span>Fetching runtime instances...</span>
          </div>
        } @else if (instances().length === 0) {
          <div class="empty-state">
            <h4>No Workflow Instances Found</h4>
            <p>Start a new workflow execution for onboarding, KYC, or approvals to begin.</p>
          </div>
        } @else {
          <table class="data-table">
            <thead>
              <tr>
                <th>Instance Reference</th>
                <th>Workflow</th>
                <th>Business Entity</th>
                <th>Current State</th>
                <th>Status</th>
                <th>Last Activity</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              @for (inst of instances(); track inst.referenceId) {
                <tr (click)="selectInstance(inst.referenceId)" class="clickable-row">
                  <td>
                    <span class="ref-pill">{{ inst.referenceId }}</span>
                  </td>
                  <td>
                    <span class="workflow-badge">{{ inst.workflowCode }} (v{{ inst.workflowVersion }})</span>
                  </td>
                  <td>
                    <div class="business-ref-cell">
                      <span class="business-id">{{ inst.businessReferenceId }}</span>
                      <span class="business-type">{{ inst.businessType }}</span>
                    </div>
                  </td>
                  <td>
                    <span class="state-pill">{{ inst.currentState }}</span>
                  </td>
                  <td>
                    <span class="badge" [ngClass]="getStatusBadgeClass(inst.statusCode)">
                      {{ inst.statusCode }}
                    </span>
                  </td>
                  <td>
                    <span class="time-text">{{ inst.lastActivityAt | date:'short' }}</span>
                  </td>
                  <td>
                    <button class="btn btn-secondary btn-xs" (click)="selectInstance(inst.referenceId); $event.stopPropagation()">
                      Inspect
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>

      <!-- Instance Detail Drawer -->
      @if (selectedDetail()) {
        <div class="drawer-overlay" (click)="selectedDetail.set(null)">
          <div class="instance-drawer surface-card" (click)="$event.stopPropagation()">
            <div class="drawer-header">
              <div class="drawer-title-wrap">
                <span class="ref-sub">{{ selectedDetail()?.referenceId }}</span>
                <h3>{{ selectedDetail()?.workflowCode }} Instance</h3>
              </div>
              <button class="close-btn" (click)="selectedDetail.set(null)">&times;</button>
            </div>

            <div class="drawer-body">
              <!-- Summary Pill Box -->
              <div class="summary-pill-box">
                <div class="sum-item">
                  <span class="sum-label">Current State</span>
                  <span class="sum-val text-primary">{{ selectedDetail()?.currentState }}</span>
                </div>
                <div class="sum-item">
                  <span class="sum-label">Execution Status</span>
                  <span class="badge" [ngClass]="getStatusBadgeClass(selectedDetail()?.statusCode || '')">
                    {{ selectedDetail()?.statusCode }}
                  </span>
                </div>
                <div class="sum-item">
                  <span class="sum-label">Business Binding</span>
                  <span class="sum-val">{{ selectedDetail()?.businessReferenceId }} ({{ selectedDetail()?.businessType }})</span>
                </div>
                <div class="sum-item">
                  <span class="sum-label">Started By</span>
                  <span class="sum-val">{{ selectedDetail()?.startedBy }}</span>
                </div>
              </div>

              <!-- Available Actions / Task Controls -->
              @if (selectedDetail()?.statusCode === 'IN_PROGRESS' || selectedDetail()?.statusCode === 'PAUSED') {
                <div class="action-card-box">
                  <h4>Available State Actions</h4>
                  <div class="actions-row">
                    @for (action of selectedDetail()?.availableActions || []; track action.actionCode) {
                      <button
                        class="btn btn-sm"
                        [ngClass]="'btn-' + (action.actionType?.toLowerCase() || 'primary')"
                        (click)="executeInstanceAction(action.actionCode)"
                        [disabled]="actionExecuting()"
                      >
                        {{ action.actionName }}
                      </button>
                    }
                  </div>
                </div>
              }

              <!-- If Paused: Resume Workflow -->
              @if (selectedDetail()?.statusCode === 'PAUSED') {
                <div class="resume-box">
                  <span class="text-warning">Workflow is paused (draft state saved).</span>
                  <button class="btn btn-primary btn-sm" (click)="resumeInstance()" [disabled]="actionExecuting()">
                    Resume Workflow Run
                  </button>
                </div>
              }

              <!-- If Failed: Retry Task -->
              @if (selectedDetail()?.statusCode === 'FAILED') {
                <div class="retry-box">
                  <span class="text-danger">State task encountered an error.</span>
                  <button class="btn btn-warning btn-sm" (click)="retryTask()" [disabled]="actionExecuting()">
                    Retry Failed System Task
                  </button>
                </div>
              }

              <!-- State Form Data -->
              <div class="data-box">
                <h4>Accumulated Process Data</h4>
                <pre class="json-box"><code>{{ selectedDetail()?.accumulatedData | json }}</code></pre>
              </div>

              <!-- Audit Trail -->
              <div class="audit-trail-box">
                <h4>Chronological State Audit Trail</h4>
                <div class="audit-items">
                  @for (a of selectedDetail()?.recentAudit || []; track a.id) {
                    <div class="audit-card">
                      <div class="audit-top">
                        <span class="audit-event">{{ a.eventCode }} ({{ a.stateCode }})</span>
                        <span class="badge badge-xs" [class.badge-success]="a.statusCode === 'SUCCESS'" [class.badge-danger]="a.statusCode !== 'SUCCESS'">
                          {{ a.statusCode }}
                        </span>
                      </div>
                      <div class="audit-meta">
                        <span>Transition: {{ a.fromState || 'START' }} &rarr; {{ a.toState || a.stateCode }}</span>
                        <span>Duration: {{ a.durationMs || 0 }}ms</span>
                        <span>By: {{ a.performedBy }}</span>
                        <span>{{ a.createdAt | date:'mediumTime' }}</span>
                      </div>
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Start Instance Modal -->
      @if (showStartModal()) {
        <div class="modal-overlay" (click)="showStartModal.set(false)">
          <div class="modal-dialog surface-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Start Workflow Execution</h3>
              <button class="close-btn" (click)="showStartModal.set(false)">&times;</button>
            </div>
            <div class="modal-body">
              <div class="form-group">
                <label>Workflow Definition</label>
                <select [(ngModel)]="newInstWorkflowCode" class="form-control">
                  @for (def of definitions(); track def.referenceId) {
                    <option [value]="def.workflowCode">{{ def.workflowName }} ({{ def.workflowCode }})</option>
                  }
                </select>
              </div>

              <div class="form-group">
                <label>Business Reference ID</label>
                <input
                  type="text"
                  placeholder="e.g. PTY20260927000000001, PRD001"
                  [(ngModel)]="newInstBusinessRef"
                  class="form-control"
                />
              </div>

              <div class="form-group">
                <label>Business Type</label>
                <select [(ngModel)]="newInstBusinessType" class="form-control">
                  <option value="PARTY">PARTY (Party / Customer / Seller)</option>
                  <option value="PARTNER">PARTNER (Ecosystem Partner)</option>
                  <option value="CREATOR">CREATOR (Influencer / Creator)</option>
                  <option value="PRODUCT">PRODUCT (Catalog Product)</option>
                  <option value="KYC">KYC (Identity Verification)</option>
                  <option value="PAYMENT">PAYMENT (Disbursement)</option>
                </select>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="showStartModal.set(false)">Cancel</button>
              <button class="btn btn-primary" (click)="submitStartInstance()" [disabled]="!newInstBusinessRef">
                Launch Execution
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .instances-page {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
      min-height: 100%;
    }

    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      flex-wrap: wrap;
      gap: var(--space-4);
    }

    .breadcrumb {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      margin-bottom: var(--space-1);
    }

    .breadcrumb-item { color: var(--color-primary-light, #818cf8); text-decoration: none; cursor: pointer; }
    .breadcrumb-current { color: var(--text-primary); font-weight: 600; }

    .page-title {
      font-size: 1.75rem;
      font-weight: 700;
      color: var(--text-bright);
      margin: 0;
      text-wrap: balance;
    }

    .page-subtitle {
      font-size: var(--font-size-sm);
      color: var(--text-muted);
      margin-top: 4px;
      text-wrap: pretty;
      max-width: 80ch;
    }

    .filter-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: var(--space-3) var(--space-4);
      border-radius: var(--radius-lg);
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .search-box {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex: 1;
      min-width: 280px;
      background: var(--bg-inset);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      padding: 0 var(--space-3);
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);

      &:focus-within {
        border-color: var(--border-focus);
        box-shadow: var(--focus-ring);
      }
    }

    .search-icon { width: 16px; height: 16px; color: var(--text-muted); }

    .search-input {
      background: transparent;
      border: none;
      color: var(--text-primary);
      padding: 8px 0;
      font-size: var(--font-size-sm);
      width: 100%;
      outline: none;

      &::placeholder {
        color: var(--text-muted);
      }
    }

    .filter-controls {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .filter-select {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      color: var(--text-primary);
      padding: 8px 12px;
      border-radius: var(--radius-md);
      font-size: var(--font-size-sm);
      outline: none;
      transition: border-color var(--transition-fast);

      &:focus {
        border-color: var(--border-focus);
      }
    }

    .table-container {
      border-radius: var(--radius-lg);
      overflow: hidden;
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
    }

    .data-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
      font-size: var(--font-size-xs);

      th {
        padding: 12px 16px;
        background: var(--bg-subtle);
        color: var(--text-secondary);
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        border-bottom: 1px solid var(--border-default);
        text-wrap: balance;
      }

      td {
        padding: 12px 16px;
        border-bottom: 1px solid var(--border-subtle);
        color: var(--text-primary);
      }
    }

    .clickable-row {
      cursor: pointer;
      transition: background 160ms cubic-bezier(0.16, 1, 0.3, 1);

      &:hover { background: var(--bg-surface-hover); }
    }

    .ref-pill {
      font-family: var(--font-family-mono);
      font-size: 11px;
      color: var(--color-info);
    }

    .workflow-badge {
      font-weight: 600;
      color: var(--text-primary);
    }

    .business-ref-cell {
      display: flex;
      flex-direction: column;
    }

    .business-id { font-family: var(--font-family-mono); font-size: 11px; color: var(--text-primary); }
    .business-type { font-size: 10px; color: var(--text-muted); text-transform: uppercase; }

    .state-pill {
      background: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      padding: 3px 8px;
      border-radius: 4px;
      font-family: var(--font-family-mono);
      font-size: 11px;
      color: var(--color-info);
    }

    .badge {
      font-size: 10px;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: var(--radius-full);
      text-transform: uppercase;
    }

    .badge-in-progress { background: var(--color-info-bg); color: var(--color-info); border: 1px solid var(--color-info-border); }
    .badge-completed { background: var(--color-success-bg); color: var(--color-success); border: 1px solid var(--color-success-border); }
    .badge-paused { background: var(--color-warning-bg); color: var(--color-warning); border: 1px solid var(--color-warning-border); }
    .badge-failed { background: var(--color-danger-bg); color: var(--color-danger); border: 1px solid var(--color-danger-border); }
    .badge-cancelled { background: var(--status-inactive-bg); color: var(--text-muted); border: 1px solid var(--border-default); }

    .drawer-overlay {
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      z-index: 1000;
      display: flex;
      justify-content: flex-end;
    }

    .instance-drawer {
      width: 100%;
      max-width: 580px;
      height: 100vh;
      background: var(--bg-surface);
      border-left: 1px solid var(--border-default);
      display: flex;
      flex-direction: column;
      box-shadow: var(--shadow-xl);
    }

    .drawer-header {
      padding: var(--space-4) var(--space-5);
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-between;
      align-items: center;

      h3 { margin: 2px 0 0; font-size: 1.15rem; color: var(--text-primary); }
    }

    .ref-sub { font-size: 11px; font-family: var(--font-family-mono); color: var(--color-info); }

    .drawer-body {
      flex: 1;
      overflow-y: auto;
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      background: var(--bg-surface);
    }

    .summary-pill-box {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: var(--space-3);
      background: var(--bg-inset);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      padding: var(--space-4);
    }

    .sum-item { display: flex; flex-direction: column; gap: 2px; }
    .sum-label { font-size: 10px; text-transform: uppercase; color: var(--text-muted); font-weight: 700; }
    .sum-val { font-size: 12px; color: var(--text-primary); font-weight: 600; font-family: var(--font-family-mono); }
    .text-primary { color: var(--color-info); }

    .action-card-box, .data-box, .audit-trail-box {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);

      h4 { margin: 0; font-size: 12px; font-weight: 700; text-transform: uppercase; color: var(--text-secondary); }
    }

    .actions-row {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .resume-box {
      background: var(--color-warning-bg);
      border: 1px solid var(--color-warning-border);
      padding: var(--space-3);
      border-radius: var(--radius-md);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .retry-box {
      background: var(--color-danger-bg);
      border: 1px solid var(--color-danger-border);
      padding: var(--space-3);
      border-radius: var(--radius-md);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .json-box {
      background: var(--bg-inset);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      padding: var(--space-3);
      color: var(--color-info);
      font-family: var(--font-family-mono);
      font-size: 11px;
      max-height: 220px;
      overflow-y: auto;
    }

    .audit-items {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .audit-card {
      background: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      padding: 8px 10px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .audit-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .audit-event { font-size: 11px; font-weight: 700; color: var(--text-primary); }

    .audit-meta {
      display: flex;
      gap: var(--space-3);
      font-size: 10px;
      color: var(--text-muted);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      border-radius: var(--radius-md);
      font-size: var(--font-size-xs);
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 160ms ease;

      &.btn-sm { padding: 6px 12px; }
      &.btn-xs { padding: 4px 8px; font-size: 10px; }
      &.btn-primary {
        background: var(--color-primary-gradient);
        color: #ffffff;
        box-shadow: 0 4px 14px -2px var(--color-primary-glow);

        &:hover {
          opacity: 0.95;
          transform: translateY(-1px);
        }
      }
      &.btn-secondary {
        background: var(--bg-surface);
        color: var(--text-primary);
        border: 1px solid var(--border-default);
        box-shadow: var(--shadow-xs);

        &:hover {
          background: var(--bg-surface-hover);
          color: var(--color-primary);
          border-color: var(--color-primary-border);
        }
      }
      &.btn-warning { background: var(--color-warning); color: #ffffff; }
      &.btn-icon-only { padding: 8px; }
    }

    .btn-icon { width: 14px; height: 14px; }

    .modal-overlay {
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: var(--bg-overlay);
      backdrop-filter: blur(4px);
      z-index: 1000;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: var(--space-4);
    }

    .modal-dialog {
      width: 100%;
      max-width: 480px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-xl);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .modal-header {
      padding: var(--space-4) var(--space-5);
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-between;
      align-items: center;

      h3 { margin: 0; font-size: 1.15rem; color: var(--text-primary); }
    }

    .modal-body {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      background: var(--bg-surface);
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 3px;

      label { font-size: 11px; font-weight: 600; color: var(--text-secondary); }
    }

    .form-control {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      padding: 8px 10px;
      color: var(--text-primary);
      font-size: var(--font-size-xs);
      outline: none;
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);

      &:focus {
        border-color: var(--border-focus);
        box-shadow: var(--focus-ring);
      }
    }

    .modal-footer {
      padding: var(--space-4) var(--space-5);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      justify-content: flex-end;
      gap: var(--space-3);
      background: var(--bg-subtle);
    }

    .close-btn {
      background: transparent;
      border: none;
      color: var(--text-muted);
      font-size: 1.5rem;
      cursor: pointer;
      line-height: 1;

      &:hover { color: var(--text-primary); }
    }
  `]
})
export class WorkflowInstancesComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly workflowService = inject(WorkflowService);

  readonly instances = signal<WorkflowInstanceSummary[]>([]);
  readonly definitions = signal<WorkflowDefinitionSummary[]>([]);
  readonly selectedDetail = signal<WorkflowInstanceDetail | null>(null);
  readonly loading = signal<boolean>(false);
  readonly actionExecuting = signal<boolean>(false);
  readonly showStartModal = signal<boolean>(false);

  searchBusinessRef = '';
  selectedStatus = '';

  newInstWorkflowCode = '';
  newInstBusinessRef = '';
  newInstBusinessType = 'PARTY';

  ngOnInit(): void {
    this.loadDefinitions();
    this.loadInstances();

    const startWf = this.route.snapshot.queryParamMap.get('startWorkflow');
    if (startWf) {
      this.newInstWorkflowCode = startWf;
      this.openStartModal();
    }
  }

  loadDefinitions(): void {
    this.workflowService.searchDefinitions({ page: 0, size: 50 }).subscribe({
      next: res => {
        const defs = res.items || res.content || [];
        this.definitions.set(defs);
        if (!this.newInstWorkflowCode && defs.length > 0) {
          this.newInstWorkflowCode = defs[0].workflowCode;
        }
      },
      error: () => {}
    });
  }

  loadInstances(): void {
    this.loading.set(true);
    this.workflowService
      .searchInstances({
        businessReferenceId: this.searchBusinessRef || undefined,
        statusCode: this.selectedStatus || undefined,
        page: 0,
        size: 50
      })
      .subscribe({
        next: page => {
          this.instances.set(page.items || page.content || []);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
  }

  selectInstance(refId: string): void {
    this.workflowService.getInstance({ referenceId: refId }).subscribe({
      next: detail => this.selectedDetail.set(detail),
      error: () => {}
    });
  }

  executeInstanceAction(actionCode: string): void {
    const detail = this.selectedDetail();
    if (!detail) return;

    this.actionExecuting.set(true);
    this.workflowService
      .executeAction({
        instanceReferenceId: detail.referenceId,
        actionCode,
        actor: 'ADMIN'
      })
      .subscribe({
        next: updated => {
          this.actionExecuting.set(false);
          this.selectedDetail.set(updated);
          this.loadInstances();
        },
        error: () => this.actionExecuting.set(false)
      });
  }

  retryTask(): void {
    const detail = this.selectedDetail();
    if (!detail) return;

    this.actionExecuting.set(true);
    this.workflowService
      .retryTask({ instanceReferenceId: detail.referenceId, actor: 'ADMIN' })
      .subscribe({
        next: updated => {
          this.actionExecuting.set(false);
          this.selectedDetail.set(updated);
          this.loadInstances();
        },
        error: () => this.actionExecuting.set(false)
      });
  }

  resumeInstance(): void {
    const detail = this.selectedDetail();
    if (!detail) return;

    this.actionExecuting.set(true);
    this.workflowService
      .resumeInstance({ instanceReferenceId: detail.referenceId, actor: 'ADMIN' })
      .subscribe({
        next: updated => {
          this.actionExecuting.set(false);
          this.selectedDetail.set(updated);
          this.loadInstances();
        },
        error: () => this.actionExecuting.set(false)
      });
  }

  openStartModal(): void {
    this.newInstBusinessRef = 'PTY' + Date.now();
    this.showStartModal.set(true);
  }

  submitStartInstance(): void {
    if (!this.newInstWorkflowCode || !this.newInstBusinessRef) return;

    this.workflowService
      .startInstance({
        workflowCode: this.newInstWorkflowCode,
        businessReferenceId: this.newInstBusinessRef,
        businessType: this.newInstBusinessType,
        actor: 'ADMIN'
      })
      .subscribe({
        next: created => {
          this.showStartModal.set(false);
          this.loadInstances();
          this.selectInstance(created.referenceId);
        },
        error: () => {}
      });
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'IN_PROGRESS': return 'badge-in-progress';
      case 'COMPLETED': return 'badge-completed';
      case 'PAUSED': return 'badge-paused';
      case 'FAILED': return 'badge-failed';
      case 'CANCELLED': return 'badge-cancelled';
      default: return 'badge-in-progress';
    }
  }
}
