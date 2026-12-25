import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { WorkflowService } from '../services/workflow.service';
import { WorkflowDefinitionSummary, WorkflowStats } from '../models/workflow.models';

@Component({
  selector: 'app-workflow-list',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="workflow-page-container">
      <!-- Header Banner -->
      <div class="page-header">
        <div class="header-left">
          <div class="breadcrumb">
            <span class="breadcrumb-item">Platform</span>
            <span class="breadcrumb-separator">/</span>
            <span class="breadcrumb-current">Workflows</span>
          </div>
          <h1 class="page-title">Workflows</h1>
          <p class="page-subtitle">Centralized, reusable, configuration-driven business process automation</p>
        </div>
        <div class="header-actions">
          <button class="btn btn-secondary" routerLink="/workflows/simulator">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
            Interactive Simulator
          </button>
          <button class="btn btn-secondary" routerLink="/workflows/instances">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
            </svg>
            Runtime Executions
          </button>
          <button class="btn btn-primary" (click)="openCreateModal()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Create New Workflow
          </button>
        </div>
      </div>

      <!-- Telemetry Metric Cards -->
      <div class="stats-grid">
        <div class="metric-card">
          <div class="metric-icon-wrap bg-primary-soft">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
              <polyline points="14 2 14 8 20 8"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Total Workflows</span>
            <span class="metric-value">{{ stats()?.totalDefinitions || definitions().length }}</span>
            <span class="metric-trend text-neutral">Platform Process Catalog</span>
          </div>
        </div>

        <div class="metric-card">
          <div class="metric-icon-wrap bg-success-soft">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Published & Active</span>
            <span class="metric-value text-success">{{ stats()?.publishedDefinitions || 0 }}</span>
            <span class="metric-trend text-success">Ready for runtime binding</span>
          </div>
        </div>

        <div class="metric-card">
          <div class="metric-icon-wrap bg-warning-soft">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"/>
              <polyline points="12 6 12 12 16 14"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">In-Flight Instances</span>
            <span class="metric-value text-warning">{{ stats()?.inProgressInstances || 0 }}</span>
            <span class="metric-trend text-warning">Executing state machines</span>
          </div>
        </div>

        <div class="metric-card">
          <div class="metric-icon-wrap bg-purple-soft">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
          </div>
          <div class="metric-content">
            <span class="metric-label">Completed Runs</span>
            <span class="metric-value text-purple">{{ stats()?.completedInstances || 0 }}</span>
            <span class="metric-trend text-purple">100% Audit trace intact</span>
          </div>
        </div>
      </div>

      <!-- Search & Filters Toolbar -->
      <div class="filter-bar surface-card">
        <div class="search-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="search-icon">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            placeholder="Search workflows by code, name, or description..."
            [(ngModel)]="searchQuery"
            (keyup.enter)="loadDefinitions()"
            class="search-input"
          />
        </div>

        <div class="filter-actions">
          <select [(ngModel)]="selectedStatus" (change)="loadDefinitions()" class="filter-select">
            <option value="">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ACTIVE">Active</option>
          </select>

          <button class="btn btn-secondary btn-icon-only" (click)="loadDefinitions()" title="Refresh definitions">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon" [class.animate-spin]="loading()">
              <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
            </svg>
          </button>
        </div>
      </div>

      <!-- Workflow Definitions Grid -->
      @if (loading()) {
        <div class="loading-state">
          <div class="loading-spinner"></div>
          <span>Loading workflow definitions...</span>
        </div>
      } @else if (definitions().length === 0) {
        <div class="empty-state surface-card">
          <div class="empty-icon-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <path d="M7 7h10M7 12h10M7 17h6"/>
            </svg>
          </div>
          <h3>No Workflow Definitions Found</h3>
          <p>Create your first configuration-driven workflow process for onboarding, KYC, or approvals.</p>
          <div class="empty-actions">
            <button class="btn btn-primary" (click)="createStarterWorkflows()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
              </svg>
              Bootstrap Recommended Workflow Templates
            </button>
            <button class="btn btn-secondary" (click)="openCreateModal()">Custom Workflow</button>
          </div>
        </div>
      } @else {
        <div class="definitions-grid">
          @for (def of definitions(); track def.referenceId) {
            <div class="definition-card surface-card">
              <div class="card-header">
                <div class="card-badge-row">
                  <span class="badge badge-code">{{ def.workflowCode }}</span>
                  <span class="badge" [ngClass]="getStatusBadgeClass(def.statusCode)">{{ def.statusCode }}</span>
                  <span class="version-pill">v{{ def.version }}</span>
                </div>
                <h3 class="card-title">{{ def.workflowName }}</h3>
                <p class="card-desc">{{ def.description || 'No description provided.' }}</p>
              </div>

              <div class="card-meta">
                <div class="meta-item">
                  <span class="meta-label">Total States</span>
                  <span class="meta-value">{{ def.totalStates }} States</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">Initial State</span>
                  <span class="meta-value badge-state">{{ def.initialState || 'DRAFT' }}</span>
                </div>
                <div class="meta-item">
                  <span class="meta-label">Created By</span>
                  <span class="meta-value">{{ def.createdBy }}</span>
                </div>
              </div>

              <div class="card-actions">
                <button class="btn btn-secondary btn-sm" [routerLink]="['/workflows/designer', def.referenceId]">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-sm">
                    <path d="M12 20h9"/>
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                  </svg>
                  Visual Designer
                </button>
                <button class="btn btn-secondary btn-sm" (click)="simulateDefinition(def)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-sm">
                    <polygon points="5 3 19 12 5 21 5 3"/>
                  </svg>
                  Simulate
                </button>
                <button
                  class="btn btn-primary btn-sm"
                  (click)="startInstanceModal(def)"
                  [disabled]="def.statusCode === 'RETIRED' || def.activeCode === 'INACTV'"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-sm">
                    <circle cx="12" cy="12" r="10"/>
                    <polygon points="10 8 16 12 10 16 10 8"/>
                  </svg>
                  Run Instance
                </button>
                @if (def.statusCode !== 'RETIRED' && def.activeCode !== 'INACTV') {
                  <button
                    class="btn btn-danger-outline btn-sm"
                    (click)="openInactivateModal(def)"
                    title="Inactivate / Delete workflow definition (soft delete, preserves data)"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-sm">
                      <polyline points="3 6 5 6 21 6"/>
                      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                    </svg>
                    Inactivate
                  </button>
                } @else {
                  <span class="retired-pill-badge" title="Workflow definition is retired and inactive. Data preserved.">
                    Inactivated
                  </span>
                }
              </div>
            </div>
          }
        </div>
      }

      <!-- Create Workflow Modal -->
      @if (showCreateModal()) {
        <div class="modal-overlay" (click)="closeCreateModal()">
          <div class="modal-dialog surface-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Create Workflow Definition</h3>
              <button class="close-btn" (click)="closeCreateModal()">&times;</button>
            </div>
            <div class="modal-body">
              <div class="form-group">
                <label>Workflow Code (Unique Identifier)</label>
                <input
                  type="text"
                  placeholder="e.g. PARTY_ONBOARDING, SELLER_KYC, PRODUCT_APPROVAL"
                  [(ngModel)]="newWorkflowCode"
                  class="form-control"
                />
                <span class="field-hint">Uppercase letters and underscores only</span>
              </div>

              <div class="form-group">
                <label>Workflow Display Name</label>
                <input
                  type="text"
                  placeholder="e.g. Party Onboarding & KYC Flow"
                  [(ngModel)]="newWorkflowName"
                  class="form-control"
                />
              </div>

              <div class="form-group">
                <label>Description</label>
                <textarea
                  rows="3"
                  placeholder="Explain the business purpose and triggers for this workflow..."
                  [(ngModel)]="newWorkflowDescription"
                  class="form-control"
                ></textarea>
              </div>

              <div class="form-group">
                <label>Starter Template</label>
                <select [(ngModel)]="selectedTemplate" class="form-control">
                  <option value="ONBOARDING_KYC">Onboarding & KYC Approval (Input -> System Task -> Human Review -> Terminal)</option>
                  <option value="APPROVAL_DECISION">Multi-Level Decision Flow (Input -> Rule Engine -> Fast Track / Manual)</option>
                  <option value="EMPTY">Blank Workflow (Design from scratch)</option>
                </select>
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="closeCreateModal()">Cancel</button>
              <button class="btn btn-primary" (click)="submitCreateWorkflow()" [disabled]="creating() || !newWorkflowCode || !newWorkflowName">
                @if (creating()) {
                  <span class="loading-spinner-sm"></span> Creating...
                } @else {
                  Create & Launch Designer
                }
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Inactivate / Delete Workflow Confirmation Modal -->
      @if (showInactivateModal() && targetDefForInactivation()) {
        <div class="modal-overlay" (click)="closeInactivateModal()">
          <div class="modal-dialog surface-card inactivate-modal-dialog" (click)="$event.stopPropagation()">
            <div class="modal-header inactivate-modal-header">
              <div class="header-with-icon">
                <div class="warning-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="icon-warning">
                    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                    <line x1="12" y1="9" x2="12" y2="13"/>
                    <line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                </div>
                <div>
                  <h3 class="inactivate-modal-title">Inactivate Workflow Definition</h3>
                  <p class="modal-subtitle">Soft delete: marks inactive without truncating or losing data</p>
                </div>
              </div>
              <button class="close-btn" (click)="closeInactivateModal()">&times;</button>
            </div>
            <div class="modal-body">
              <div class="inactivate-summary-banner">
                <div class="summary-row">
                  <span class="lbl">Workflow:</span>
                  <strong class="val">{{ targetDefForInactivation()?.workflowName }}</strong>
                </div>
                <div class="summary-row">
                  <span class="lbl">Code & Version:</span>
                  <span class="code-badge">{{ targetDefForInactivation()?.workflowCode }} v{{ targetDefForInactivation()?.version }}</span>
                </div>
                <div class="summary-row">
                  <span class="lbl">Current Status:</span>
                  <span class="badge" [ngClass]="getStatusBadgeClass(targetDefForInactivation()?.statusCode || '')">{{ targetDefForInactivation()?.statusCode }}</span>
                </div>
              </div>

              <div class="info-alert-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="info-alert-icon">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="12" y1="16" x2="12" y2="12"/>
                  <line x1="12" y1="8" x2="12.01" y2="8"/>
                </svg>
                <div class="info-alert-text">
                  <strong>Data Preservation Guarantee:</strong>
                  This action marks the workflow status as <code>RETIRED</code> and active status as <code>INACTV</code>. It will <strong>NOT</strong> truncate or delete database records. All existing workflow instances, runtime execution data, and audit logs remain preserved.
                </div>
              </div>

              <div class="form-group">
                <label>Reason for Inactivation (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Decommissioned, superseded by newer onboarding process"
                  [(ngModel)]="inactivateReason"
                  class="form-control"
                />
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn btn-secondary" (click)="closeInactivateModal()" [disabled]="inactivating()">Cancel</button>
              <button class="btn btn-danger" (click)="confirmInactivateWorkflow()" [disabled]="inactivating()">
                @if (inactivating()) {
                  <span class="loading-spinner-sm"></span> Inactivating...
                } @else {
                  Confirm Inactivate
                }
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Toast Feedback -->
      @if (toastMessage()) {
        <div class="toast-notification animate-fade-in">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="toast-svg">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
            <polyline points="22 4 12 14.01 9 11.01"/>
          </svg>
          <span>{{ toastMessage() }}</span>
        </div>
      }
    </div>
  `,
  styles: [`
    .workflow-page-container {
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

    .breadcrumb-current {
      color: var(--color-primary);
      font-weight: var(--font-weight-medium);
    }

    .page-title {
      font-size: 1.75rem;
      font-weight: 700;
      color: var(--text-bright);
      margin: 0;
      letter-spacing: -0.02em;
      text-wrap: balance;
    }

    .page-subtitle {
      font-size: var(--font-size-sm);
      color: var(--text-muted);
      margin-top: 4px;
      text-wrap: pretty;
      max-width: 80ch;
    }

    .header-actions {
      display: flex;
      gap: var(--space-3);
      align-items: center;
      flex-wrap: wrap;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: var(--space-4);
    }

    .metric-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-lg);
      padding: var(--space-4);
      display: flex;
      align-items: center;
      gap: var(--space-4);
      box-shadow: var(--shadow-sm);
      transition: all 200ms cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow-md);
        border-color: var(--color-primary-border);
      }
    }

    .metric-icon-wrap {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      svg {
        width: 24px;
        height: 24px;
      }
    }

    .bg-primary-soft { background: var(--color-info-bg); color: var(--color-info); }
    .bg-success-soft { background: var(--color-success-bg); color: var(--color-success); }
    .bg-warning-soft { background: var(--color-warning-bg); color: var(--color-warning); }
    .bg-purple-soft  { background: rgba(168, 85, 247, 0.12); color: #7c3aed; }
    [data-theme="dark"] .bg-purple-soft { color: #c084fc; }

    .text-success { color: var(--color-success); }
    .text-warning { color: var(--color-warning); }
    .text-purple  { color: #7c3aed; }
    [data-theme="dark"] .text-purple { color: #c084fc; }
    .text-neutral { color: var(--text-muted); }

    .metric-content {
      display: flex;
      flex-direction: column;
    }

    .metric-label {
      font-size: var(--font-size-xs);
      font-weight: 500;
      color: var(--text-secondary);
    }

    .metric-value {
      font-size: 1.5rem;
      font-weight: 700;
      color: var(--text-primary);
      line-height: 1.2;
      margin: 2px 0;
    }

    .metric-trend {
      font-size: 11px;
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

    .search-icon {
      width: 16px;
      height: 16px;
      color: var(--text-muted);
    }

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

    .filter-actions {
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

    .definitions-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: var(--space-4);
    }

    .definition-card {
      border-radius: var(--radius-lg);
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: var(--space-4);
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      box-shadow: var(--shadow-sm);
      transition: all 220ms cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        border-color: var(--color-primary-border);
        transform: translateY(-3px);
        box-shadow: var(--shadow-md);
      }
    }

    .card-header {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .card-badge-row {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .badge {
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: var(--radius-full);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .badge-code {
      background: var(--color-info-bg);
      color: var(--color-info);
      font-family: var(--font-family-mono);
      border: 1px solid var(--color-info-border);
    }

    .badge-published { background: var(--color-success-bg); color: var(--color-success); border: 1px solid var(--color-success-border); }
    .badge-draft { background: var(--color-warning-bg); color: var(--color-warning); border: 1px solid var(--color-warning-border); }
    .badge-active { background: var(--color-info-bg); color: var(--color-info); border: 1px solid var(--color-info-border); }
    .badge-retired, .badge-inactive { background: var(--status-inactive-bg); color: var(--text-muted); border: 1px solid var(--border-default); }

    .version-pill {
      font-size: 11px;
      color: var(--text-secondary);
      background: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      padding: 2px 6px;
      border-radius: var(--radius-sm);
    }

    .card-title {
      font-size: 1.15rem;
      font-weight: 600;
      color: var(--text-primary);
      margin: 0;
      text-wrap: balance;
    }

    .card-desc {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      line-height: 1.5;
      margin: 0;
      text-wrap: pretty;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .card-meta {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: var(--space-2);
      padding: var(--space-3) 0;
      border-top: 1px solid var(--border-subtle);
      border-bottom: 1px solid var(--border-subtle);
    }

    .meta-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .meta-label {
      font-size: 10px;
      color: var(--text-muted);
      text-transform: uppercase;
      font-weight: 600;
    }

    .meta-value {
      font-size: 12px;
      color: var(--text-primary);
      font-weight: 500;
    }

    .badge-state {
      color: var(--color-info);
      font-family: var(--font-family-mono);
      font-size: 11px;
    }

    .card-actions {
      display: flex;
      gap: var(--space-2);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      padding: 8px 16px;
      border-radius: var(--radius-md);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      cursor: pointer;
      border: none;
      transition: all 180ms ease;
      text-decoration: none;

      &.btn-sm {
        padding: 6px 12px;
        font-size: var(--font-size-xs);
        flex: 1;
      }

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

      &.btn-icon-only {
        padding: 8px;
      }

      &.btn-danger-outline {
        background: var(--color-danger-bg);
        color: var(--color-danger);
        border: 1px solid var(--color-danger-border);

        &:hover {
          background: rgba(239, 68, 68, 0.16);
          border-color: var(--color-danger);
          color: var(--color-danger);
        }
      }

      &.btn-danger {
        background: var(--color-danger);
        color: #ffffff;
        border: 1px solid var(--color-danger-hover);

        &:hover {
          background: var(--color-danger-hover);
        }
      }
    }

    .retired-pill-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 6px 12px;
      font-size: var(--font-size-xs);
      font-weight: 600;
      color: var(--text-muted);
      background: var(--status-inactive-bg);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      flex: 1;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .inactivate-modal-dialog {
      max-width: 560px;
    }

    .inactivate-modal-header {
      background: var(--color-danger-bg);
    }

    .header-with-icon {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .warning-icon-box {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: var(--color-warning-bg);
      border: 1px solid var(--color-warning-border);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .icon-warning {
      width: 22px;
      height: 22px;
      color: var(--color-warning);
    }

    .inactivate-modal-title {
      margin: 0;
      font-size: 1.15rem;
      font-weight: 700;
      color: var(--text-primary);
    }

    .modal-subtitle {
      margin: 3px 0 0;
      font-size: 12px;
      color: var(--text-muted);
    }

    .inactivate-summary-banner {
      background: var(--bg-inset);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .summary-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 13px;

      .lbl { color: var(--text-secondary); }
      .val { color: var(--text-primary); font-weight: 600; }
    }

    .code-badge {
      font-family: var(--font-family-mono);
      color: var(--color-info);
      font-size: 12px;
      background: var(--color-info-bg);
      border: 1px solid var(--color-info-border);
      padding: 2px 6px;
      border-radius: 4px;
    }

    .info-alert-box {
      background: var(--color-info-bg);
      border: 1px solid var(--color-info-border);
      border-radius: var(--radius-md);
      padding: 12px 14px;
      display: flex;
      align-items: flex-start;
      gap: 10px;
    }

    .info-alert-icon {
      width: 18px;
      height: 18px;
      color: var(--color-info);
      flex-shrink: 0;
      margin-top: 2px;
    }

    .info-alert-text {
      font-size: 12px;
      color: var(--text-secondary);
      line-height: 1.5;

      code {
        color: var(--color-info);
        background: var(--bg-surface);
        border: 1px solid var(--border-subtle);
        padding: 1px 4px;
        border-radius: 3px;
        font-family: var(--font-family-mono);
      }
    }

    .toast-notification {
      position: fixed;
      bottom: 24px;
      right: 24px;
      background: var(--bg-surface);
      border: 1px solid var(--color-success-border);
      color: var(--color-success);
      padding: 12px 20px;
      border-radius: 8px;
      box-shadow: var(--shadow-lg);
      z-index: 2000;
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 13px;
      font-weight: 500;
    }

    .toast-svg {
      width: 18px;
      height: 18px;
      flex-shrink: 0;
    }

    .btn-icon { width: 16px; height: 16px; }
    .btn-icon-sm { width: 14px; height: 14px; }

    .empty-state {
      padding: var(--space-8);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      gap: var(--space-3);
      border-radius: var(--radius-lg);

      h3 { font-size: 1.25rem; color: var(--text-primary); margin: 0; }
      p { font-size: var(--font-size-sm); color: var(--text-secondary); max-width: 480px; margin: 0; }
    }

    .empty-icon-wrap {
      width: 64px;
      height: 64px;
      border-radius: var(--radius-full);
      background: var(--color-info-bg);
      color: var(--color-info);
      display: flex;
      align-items: center;
      justify-content: center;

      svg { width: 32px; height: 32px; }
    }

    .empty-actions {
      display: flex;
      gap: var(--space-3);
      margin-top: var(--space-3);
    }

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
      max-width: 520px;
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
      align-items: center;
      justify-content: space-between;

      h3 { margin: 0; font-size: 1.15rem; color: var(--text-primary); }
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
      gap: var(--space-1);

      label {
        font-size: var(--font-size-xs);
        font-weight: 600;
        color: var(--text-secondary);
      }
    }

    .form-control {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      padding: 10px 12px;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      outline: none;
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);

      &:focus {
        border-color: var(--border-focus);
        box-shadow: var(--focus-ring);
      }
    }

    .field-hint {
      font-size: 11px;
      color: var(--text-muted);
    }

    .modal-footer {
      padding: var(--space-4) var(--space-5);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      justify-content: flex-end;
      gap: var(--space-3);
      background: var(--bg-subtle);
    }

    .animate-spin {
      animation: spin 1s linear infinite;
    }

    @keyframes spin {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
  `]
})
export class WorkflowListComponent implements OnInit {
  private readonly workflowService = inject(WorkflowService);
  private readonly router = inject(Router);

  readonly definitions = signal<WorkflowDefinitionSummary[]>([]);
  readonly stats = signal<WorkflowStats | null>(null);
  readonly loading = signal<boolean>(false);
  readonly showCreateModal = signal<boolean>(false);
  readonly creating = signal<boolean>(false);

  readonly showInactivateModal = signal<boolean>(false);
  readonly targetDefForInactivation = signal<WorkflowDefinitionSummary | null>(null);
  readonly inactivating = signal<boolean>(false);
  readonly toastMessage = signal<string>('');
  inactivateReason = '';

  searchQuery = '';
  selectedStatus = '';

  newWorkflowCode = '';
  newWorkflowName = '';
  newWorkflowDescription = '';
  selectedTemplate = 'ONBOARDING_KYC';

  ngOnInit(): void {
    this.loadDefinitions();
    this.loadStats();
  }

  loadDefinitions(): void {
    this.loading.set(true);
    this.workflowService
      .searchDefinitions({
        query: this.searchQuery || undefined,
        statusCode: this.selectedStatus || undefined,
        page: 0,
        size: 50
      })
      .subscribe({
        next: page => {
          this.definitions.set(page.items || page.content || []);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
  }

  loadStats(): void {
    this.workflowService.getInstanceStats().subscribe({
      next: s => this.stats.set(s),
      error: () => {}
    });
  }

  openCreateModal(): void {
    this.newWorkflowCode = '';
    this.newWorkflowName = '';
    this.newWorkflowDescription = '';
    this.selectedTemplate = 'ONBOARDING_KYC';
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  submitCreateWorkflow(): void {
    if (!this.newWorkflowCode || !this.newWorkflowName) return;

    this.creating.set(true);
    const code = this.newWorkflowCode.trim().toUpperCase().replace(/\s+/g, '_');
    const name = this.newWorkflowName.trim();
    const config = this.buildTemplateConfig(code, name, this.selectedTemplate);

    this.workflowService
      .createDefinition({
        workflowCode: code,
        workflowName: name,
        description: this.newWorkflowDescription,
        configuration: config,
        actor: 'ADMIN'
      })
      .subscribe({
        next: created => {
          this.creating.set(false);
          this.closeCreateModal();
          this.router.navigate(['/workflows/designer', created.referenceId]);
        },
        error: () => this.creating.set(false)
      });
  }

  simulateDefinition(def: WorkflowDefinitionSummary): void {
    this.router.navigate(['/workflows/simulator'], { queryParams: { workflowCode: def.workflowCode } });
  }

  startInstanceModal(def: WorkflowDefinitionSummary): void {
    this.router.navigate(['/workflows/instances'], { queryParams: { startWorkflow: def.workflowCode } });
  }

  createStarterWorkflows(): void {
    this.newWorkflowCode = 'PARTY_ONBOARDING';
    this.newWorkflowName = 'Party & Partner Onboarding';
    this.newWorkflowDescription = 'End-to-end multi-step onboarding with KYC verification, risk scoring, and auto-activation';
    this.selectedTemplate = 'ONBOARDING_KYC';
    this.submitCreateWorkflow();
  }

  openInactivateModal(def: WorkflowDefinitionSummary): void {
    this.targetDefForInactivation.set(def);
    this.inactivateReason = '';
    this.showInactivateModal.set(true);
  }

  closeInactivateModal(): void {
    this.showInactivateModal.set(false);
    this.targetDefForInactivation.set(null);
  }

  confirmInactivateWorkflow(): void {
    const target = this.targetDefForInactivation();
    if (!target) return;

    this.inactivating.set(true);
    this.workflowService
      .deleteDefinition({
        referenceId: target.referenceId,
        workflowCode: target.workflowCode,
        version: target.version,
        actor: 'ADMIN',
        reason: this.inactivateReason.trim() || 'User requested inactivation'
      })
      .subscribe({
        next: () => {
          this.inactivating.set(false);
          this.closeInactivateModal();
          this.showToast(`Workflow ${target.workflowCode} v${target.version} inactivated. Historical data preserved.`);
          this.loadDefinitions();
          this.loadStats();
        },
        error: err => {
          this.inactivating.set(false);
          console.error('Failed to inactivate workflow', err);
        }
      });
  }

  private showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => this.toastMessage.set(''), 4000);
  }

  getStatusBadgeClass(status: string): string {
    switch (status?.toUpperCase()) {
      case 'PUBLISHED': return 'badge-published';
      case 'ACTIVE': return 'badge-active';
      case 'RETIRED':
      case 'INACTIVE': return 'badge-retired';
      default: return 'badge-draft';
    }
  }

  private buildTemplateConfig(code: string, name: string, template: string) {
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
              endpoint: '/api/v1/parties/verify',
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
}
