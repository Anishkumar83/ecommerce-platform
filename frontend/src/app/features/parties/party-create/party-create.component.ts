import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { PartyService } from '../../../core/services/party.service';
import { NotificationService } from '../../../core/services/notification.service';
import { CreatePartyRequest, PartyType } from '../../../core/models/party.models';
import { WorkflowService } from '../../workflow/services/workflow.service';
import { WorkflowInstanceDetail } from '../../workflow/models/workflow.models';
import { WorkflowRuntimeFormComponent } from '../../workflow/workflow-runtime-form/workflow-runtime-form.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';

export interface WorkflowStepItem {
  code: string;
  label: string;
  category: string;
  number: number;
}

@Component({
  selector: 'app-party-create',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    PageHeaderComponent,
    WorkflowRuntimeFormComponent
  ],
  template: `
    <div class="party-create-page animate-fade-in">
      <app-page-header
        title="Register a New Partner"
        subtitle="Complete the partner information and required verification steps to register a new partner on the platform"
        [breadcrumbs]="[
          { label: 'Dashboard', url: '/party/dashboard' },
          { label: 'Parties', url: '/party/people' },
          { label: 'Register Partner' }
        ]"
      >
        <div class="header-actions">
          <button
            type="button"
            class="btn btn-secondary btn-sm"
            (click)="saveAndExit()"
            [disabled]="savingDraft() || startingWorkflow()"
            title="Save current draft and return to pipeline"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-svg">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
              <polyline points="17 21 17 13 7 13 7 21"/>
              <polyline points="7 3 7 8 15 8"/>
            </svg>
            <span>{{ savingDraft() ? 'Saving...' : 'Save & Exit' }}</span>
          </button>

          <a routerLink="/party/onboarding" class="btn btn-secondary btn-sm" title="View Incomplete Drop-offs">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-svg">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
            </svg>
            Drop-Off Pipeline
          </a>

          <a routerLink="/party/people" class="btn btn-secondary btn-sm">Cancel</a>
        </div>
      </app-page-header>

      <!-- ======================================================== -->
      <!-- PRIMARY FLOW: WORKFLOW-DRIVEN PARTNER ONBOARDING -->
      <!-- ======================================================== -->
      @if (activeMode() === 'WORKFLOW') {
        <!-- Onboarding Progress Stepper -->
        <section class="onboarding-stepper-card surface-card" aria-label="Onboarding Progress Stepper">
          <nav class="steps-container" role="list">
            @for (step of workflowSteps; track step.code) {
              <div
                class="step-item"
                role="listitem"
                [class.active]="isCurrentStep(step.code)"
                [class.completed]="isStepCompleted(step.code)"
                [attr.aria-current]="isCurrentStep(step.code) ? 'step' : null"
              >
                <div class="step-indicator">
                  @if (isStepCompleted(step.code)) {
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" class="check-icon">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  } @else {
                    <span class="step-num">{{ step.number }}</span>
                  }
                </div>
                <div class="step-content">
                  <span class="step-stage-name">{{ step.label }}</span>
                  <span class="step-stage-category">{{ step.category }}</span>
                </div>
              </div>
              @if (step.number < workflowSteps.length) {
                <div
                  class="step-progress-divider"
                  [class.filled]="isStepCompleted(step.code)"
                  aria-hidden="true"
                ></div>
              }
            }
          </nav>
        </section>

        <!-- Main Workspace Layout: Form Workspace + Context Desk -->
        <div class="onboarding-workspace-grid">
          <!-- Left Main Area: Runtime Task Form or Completion Screen -->
          <main class="workspace-main-panel">
            @if (startingWorkflow()) {
              <div class="surface-card state-loading-card">
                <div class="spinner"></div>
                <h3>Initializing Partner Registration...</h3>
                <p>Loading application session and verification schemas...</p>
              </div>
            } @else if (completedInstance()) {
              <!-- Completion Screen -->
              <div class="surface-card completion-card animate-scale-in">
                <div class="completion-icon-wrapper">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="completion-icon">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                    <polyline points="22 4 12 14.01 9 11.01"/>
                  </svg>
                </div>
                <div class="completion-copy">
                  <h2 class="completion-heading">Partner Registration Complete!</h2>
                  <p class="completion-subtext">
                    Partner <strong>{{ partnerDisplayName() }}</strong> has passed all automated verification and compliance checks. The partner account is now active and provisioned.
                  </p>
                </div>

                <div class="completion-dossier-summary">
                  <div class="dossier-item">
                    <span class="d-label">Partner Legal Name</span>
                    <span class="d-val font-weight-bold">{{ partnerDisplayName() }}</span>
                  </div>
                  <div class="dossier-item">
                    <span class="d-label">Business Classification</span>
                    <span class="d-val">{{ liveBusinessType() || 'Corporate Entity' }}</span>
                  </div>
                  <div class="dossier-item">
                    <span class="d-label">Partner Reference</span>
                    <span class="d-val font-mono">{{ businessRefId() }}</span>
                  </div>
                  <div class="dossier-item">
                    <span class="d-label">Status</span>
                    <span class="d-val"><span class="badge-active">Active Partner</span></span>
                  </div>
                </div>

                <div class="completion-actions-row">
                  <a [routerLink]="['/party/people', businessRefId()]" class="btn btn-primary">
                    View Partner Dossier
                  </a>
                  <a routerLink="/party/people" class="btn btn-secondary">
                    Partner Directory
                  </a>
                  <button type="button" class="btn btn-secondary" (click)="restartSession()">
                    Register Another Partner
                  </button>
                </div>
              </div>
            } @else if (currentInstance()) {
              <!-- Authoritative Generic State Workflow Runtime Form -->
              <app-workflow-runtime-form
                #runtimeForm
                [instanceReferenceId]="currentInstance()!.referenceId"
                [hideTechnicalBadges]="true"
                [stepPrefix]="currentStepPrefix()"
                (actionCompleted)="onWorkflowActionCompleted($event)"
                (formDataChange)="onFormDataChange($event)"
                (draftSaved)="onDraftSaved($event)"
              ></app-workflow-runtime-form>
            } @else {
              <!-- Fallback Session Initializer Card -->
              <div class="surface-card session-init-card">
                <div class="init-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                    <circle cx="8.5" cy="7" r="4"/>
                    <line x1="20" y1="8" x2="20" y2="14"/>
                    <line x1="23" y1="11" x2="17" y2="11"/>
                  </svg>
                </div>
                <h3 class="init-title">Start Partner Registration</h3>
                <p class="init-desc">
                  Initiate a verified registration session. Your progress is saved automatically across all stages.
                </p>

                <div class="init-form-row">
                  <button
                    type="button"
                    class="btn btn-primary"
                    (click)="startWorkflowSession()"
                    [disabled]="startingWorkflow()"
                  >
                    Start Registration &rarr;
                  </button>
                </div>
              </div>
            }
          </main>

          <!-- Right Sidebar: Context Desk & Help Desk -->
          <aside class="workspace-sidebar" aria-label="Partner Onboarding Context">
            <!-- Card 1: Partner Profile Preview -->
            <div class="surface-card sidebar-card">
              <div class="sidebar-card-header">
                <h4 class="sidebar-card-title">Partner Profile</h4>
                <span class="status-pill-subtle">In Progress</span>
              </div>

              <div class="profile-preview-rows">
                <div class="preview-row">
                  <span class="p-key">Legal Name</span>
                  <span class="p-val font-weight-bold">{{ livePartnerName() || 'New Partner Entity' }}</span>
                </div>
                <div class="preview-row">
                  <span class="p-key">Classification</span>
                  <span class="p-val">{{ liveBusinessType() || 'Not specified' }}</span>
                </div>
                <div class="preview-row">
                  <span class="p-key">Country</span>
                  <span class="p-val">{{ liveCountry() || 'Not specified' }}</span>
                </div>
                <div class="preview-row">
                  <span class="p-key">Current Stage</span>
                  <span class="p-val text-primary font-weight-bold">{{ currentStepName() }}</span>
                </div>
                <div class="preview-row">
                  <span class="p-key">Session ID</span>
                  <span class="p-val font-mono text-muted">{{ businessRefId() }}</span>
                </div>
              </div>
            </div>

            <!-- Card 2: Required Information Checklist -->
            <div class="surface-card sidebar-card">
              <div class="sidebar-card-header">
                <h4 class="sidebar-card-title">Required Documents</h4>
              </div>

              <ul class="checklist-list">
                <li class="checklist-item" [class.done]="hasField('partnerName')">
                  <span class="checklist-bullet"></span>
                  <span>Legal entity name & contact info</span>
                </li>
                <li class="checklist-item" [class.done]="hasField('regNumber')">
                  <span class="checklist-bullet"></span>
                  <span>Company registration & Tax ID</span>
                </li>
                <li class="checklist-item" [class.done]="hasField('accountNumber')">
                  <span class="checklist-bullet"></span>
                  <span>Beneficiary banking & routing details</span>
                </li>
                <li class="checklist-item" [class.done]="isComplianceDone()">
                  <span class="checklist-bullet"></span>
                  <span>Compliance & sanctions check</span>
                </li>
              </ul>
            </div>

            <!-- Card 3: Assistance & Encryption -->
            <div class="surface-card sidebar-card help-card">
              <div class="help-content">
                <div class="help-icon-wrap">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="help-svg">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/>
                    <line x1="12" y1="17" x2="12.01" y2="17"/>
                  </svg>
                </div>
                <div class="help-texts">
                  <h5 class="help-heading">Need Assistance?</h5>
                  <p class="help-subtext">
                    For onboarding assistance or verification queries, contact <a href="mailto:partner-support@platform.com" class="support-link">partner-support&#64;platform.com</a>.
                  </p>
                </div>
              </div>

              <div class="security-badge-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="shield-svg">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                <span>Enterprise 256-bit encrypted data storage</span>
              </div>
            </div>
          </aside>
        </div>

        <!-- Optional subtle toggle for administrative direct provisioning -->
        <div class="admin-override-link-row">
          <span>Need direct administrative entry without workflow stages?</span>
          <button type="button" class="btn-text-link" (click)="activeMode.set('DIRECT')">
            Switch to Direct Admin Form
          </button>
        </div>
      }

      <!-- ======================================================== -->
      <!-- MODE 2: DIRECT ADMINISTRATIVE ENTRY (OVERRIDE) -->
      <!-- ======================================================== -->
      @if (activeMode() === 'DIRECT') {
        <div class="direct-form-wrapper">
          <div class="surface-card direct-form-card">
            <div class="direct-head">
              <div class="direct-head-top">
                <span class="direct-badge">Administrative Override</span>
                <button type="button" class="btn btn-secondary btn-sm" (click)="activeMode.set('WORKFLOW')">
                  &larr; Return to Guided Onboarding
                </button>
              </div>
              <h3 class="direct-title">Direct Party Creation</h3>
              <p class="direct-desc">
                Bypasses multi-step workflow verification. Recommended only for system administrators and pre-verified institutional partners.
              </p>
            </div>

            <form [formGroup]="directForm" (ngSubmit)="onDirectSubmit()" class="direct-form-body">
              <div class="form-grid">
                <div class="form-group">
                  <label for="directType" class="form-label">Party Type <span class="required">*</span></label>
                  <select id="directType" formControlName="typeCode" class="form-control">
                    <option value="ENTITY">Organization / Entity</option>
                    <option value="PERSON">Individual / Person</option>
                  </select>
                </div>

                <div class="form-group">
                  <label for="directDisplayName" class="form-label">Display Name <span class="required">*</span></label>
                  <input
                    id="directDisplayName"
                    type="text"
                    formControlName="displayName"
                    placeholder="e.g. Acme Corporation"
                    class="form-control"
                  />
                </div>

                <div class="form-group">
                  <label for="directLegalName" class="form-label">Legal Name</label>
                  <input
                    id="directLegalName"
                    type="text"
                    formControlName="legalName"
                    placeholder="e.g. Acme Corporation Pvt. Ltd."
                    class="form-control"
                  />
                </div>

                <div class="form-group">
                  <label for="directEmail" class="form-label">Primary Email</label>
                  <input
                    id="directEmail"
                    type="email"
                    formControlName="primaryEmail"
                    placeholder="contact@example.com"
                    class="form-control"
                  />
                </div>

                <div class="form-group">
                  <label for="directPhone" class="form-label">Primary Phone</label>
                  <input
                    id="directPhone"
                    type="tel"
                    formControlName="primaryPhone"
                    placeholder="+1 (555) 000-0000"
                    class="form-control"
                  />
                </div>

                <div class="form-group">
                  <label for="directRole" class="form-label">Initial Role <span class="required">*</span></label>
                  <select id="directRole" formControlName="initialRole" class="form-control">
                    <option value="PARTNER">Partner</option>
                    <option value="SELLER">Seller</option>
                    <option value="VENDOR">Vendor</option>
                    <option value="CUSTOMER">Customer</option>
                  </select>
                </div>
              </div>

              <div class="form-footer">
                <button type="button" class="btn btn-secondary" (click)="activeMode.set('WORKFLOW')">
                  Cancel
                </button>
                <button
                  type="submit"
                  class="btn btn-primary"
                  [disabled]="directForm.invalid || directSubmitting()"
                >
                  @if (directSubmitting()) {
                    <span class="spinner-sm"></span> Creating...
                  } @else {
                    Create Party Record
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .party-create-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
      max-width: 1320px;
      margin: 0 auto;
      padding: var(--space-6) var(--space-4) var(--space-12);
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    .btn-svg {
      width: 15px;
      height: 15px;
    }

    /* ======================================================== */
    /* Onboarding Progress Stepper Ribbon */
    /* ======================================================== */
    .onboarding-stepper-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      padding: var(--space-5) var(--space-6);
      box-shadow: var(--shadow-sm);
    }

    .steps-container {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
      width: 100%;
      overflow-x: auto;
      padding-bottom: 2px;
    }

    .step-item {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-shrink: 0;
      position: relative;
    }

    .step-indicator {
      width: 32px;
      height: 32px;
      border-radius: var(--radius-full);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 13px;
      font-weight: 700;
      background: var(--bg-inset);
      color: var(--text-muted);
      border: 1.5px solid var(--border-default);
      transition: all 200ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .step-item.active .step-indicator {
      background: var(--color-primary);
      color: #ffffff;
      border-color: var(--color-primary);
      box-shadow: 0 0 0 4px rgba(14, 165, 233, 0.18);
    }

    .step-item.completed .step-indicator {
      background: var(--color-success);
      color: #ffffff;
      border-color: var(--color-success);
    }

    .check-icon {
      width: 16px;
      height: 16px;
      stroke-width: 3;
    }

    .step-content {
      display: flex;
      flex-direction: column;
      gap: 1px;
    }

    .step-stage-name {
      font-size: var(--font-size-xs);
      font-weight: 600;
      color: var(--text-secondary);
      white-space: nowrap;
    }

    .step-item.active .step-stage-name {
      color: var(--text-primary);
      font-weight: 700;
    }

    .step-item.completed .step-stage-name {
      color: var(--text-primary);
    }

    .step-stage-category {
      font-size: 10px;
      font-weight: 500;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .step-progress-divider {
      flex: 1;
      min-width: 24px;
      height: 2px;
      background: var(--border-subtle);
      border-radius: 1px;
      transition: background 250ms ease;

      &.filled {
        background: var(--color-success);
      }
    }

    /* ======================================================== */
    /* Main Workspace Grid */
    /* ======================================================== */
    .onboarding-workspace-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 360px;
      gap: var(--space-6);
      align-items: start;

      @media (max-width: 1024px) {
        grid-template-columns: 1fr;
      }
    }

    .workspace-main-panel {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    /* State Loading Card */
    .state-loading-card {
      padding: var(--space-12);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--space-4);
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      text-align: center;

      h3 {
        font-size: var(--font-size-base);
        font-weight: 700;
        color: var(--text-primary);
        margin: 0;
      }

      p {
        font-size: var(--font-size-xs);
        color: var(--text-secondary);
        margin: 0;
      }
    }

    /* Completion Screen */
    .completion-card {
      padding: var(--space-10);
      background: var(--bg-surface);
      border: 1px solid var(--color-success-border, var(--border-default));
      border-radius: var(--radius-xl);
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: var(--space-6);
      box-shadow: var(--shadow-md);
    }

    .completion-icon-wrapper {
      width: 64px;
      height: 64px;
      border-radius: var(--radius-full);
      background: var(--color-success-bg, rgba(16, 185, 129, 0.12));
      color: var(--color-success);
      display: flex;
      align-items: center;
      justify-content: center;

      .completion-icon {
        width: 34px;
        height: 34px;
      }
    }

    .completion-copy {
      max-width: 580px;

      .completion-heading {
        font-size: var(--font-size-xl);
        font-weight: 800;
        color: var(--text-primary);
        margin: 0 0 var(--space-2);
      }

      .completion-subtext {
        font-size: var(--font-size-sm);
        color: var(--text-secondary);
        line-height: 1.5;
        margin: 0;
      }
    }

    .completion-dossier-summary {
      width: 100%;
      max-width: 560px;
      background: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      padding: var(--space-4) var(--space-6);
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: var(--space-3) var(--space-6);
      text-align: left;
    }

    .dossier-item {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .d-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .d-val {
      font-size: var(--font-size-sm);
      color: var(--text-primary);
    }

    .badge-active {
      display: inline-block;
      padding: 2px 8px;
      border-radius: var(--radius-full);
      font-size: 11px;
      font-weight: 700;
      background: var(--color-success-bg, rgba(16, 185, 129, 0.15));
      color: var(--color-success);
      border: 1px solid var(--color-success-border, rgba(16, 185, 129, 0.3));
    }

    .completion-actions-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }

    /* Fallback Init Card */
    .session-init-card {
      padding: var(--space-10);
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-4);

      .init-icon-box {
        width: 52px;
        height: 52px;
        border-radius: var(--radius-full);
        background: var(--color-primary-bg, rgba(14, 165, 233, 0.1));
        color: var(--color-primary);
        display: flex;
        align-items: center;
        justify-content: center;

        svg {
          width: 26px;
          height: 26px;
        }
      }

      .init-title {
        font-size: var(--font-size-lg);
        font-weight: 700;
        color: var(--text-primary);
        margin: 0;
      }

      .init-desc {
        font-size: var(--font-size-xs);
        color: var(--text-secondary);
        max-width: 440px;
        margin: 0;
      }
    }

    /* ======================================================== */
    /* Sidebar Cards */
    /* ======================================================== */
    .workspace-sidebar {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .sidebar-card {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      padding: var(--space-5);
      box-shadow: var(--shadow-sm);
    }

    .sidebar-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: var(--space-3);
      margin-bottom: var(--space-4);
    }

    .sidebar-card-title {
      font-size: var(--font-size-sm);
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
    }

    .status-pill-subtle {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 2px 7px;
      border-radius: var(--radius-full);
      background: var(--color-info-bg, rgba(14, 165, 233, 0.1));
      color: var(--color-info);
      border: 1px solid var(--color-info-border, rgba(14, 165, 233, 0.25));
    }

    .profile-preview-rows {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .preview-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: var(--space-2);
      font-size: var(--font-size-xs);

      .p-key {
        color: var(--text-secondary);
        font-weight: 500;
      }

      .p-val {
        color: var(--text-primary);
        text-align: right;
        max-width: 200px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }

    /* Checklist */
    .checklist-list {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .checklist-item {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      transition: color 180ms ease;

      .checklist-bullet {
        width: 8px;
        height: 8px;
        border-radius: var(--radius-full);
        background: var(--border-default);
        flex-shrink: 0;
        transition: background 180ms ease;
      }

      &.done {
        color: var(--text-primary);
        font-weight: 600;

        .checklist-bullet {
          background: var(--color-success);
          box-shadow: 0 0 6px rgba(16, 185, 129, 0.4);
        }
      }
    }

    /* Help & Guarantee */
    .help-card {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .help-content {
      display: flex;
      gap: var(--space-3);
      align-items: flex-start;
    }

    .help-icon-wrap {
      color: var(--color-primary);
      flex-shrink: 0;
      margin-top: 2px;

      .help-svg {
        width: 20px;
        height: 20px;
      }
    }

    .help-texts {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .help-heading {
      font-size: var(--font-size-xs);
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
    }

    .help-subtext {
      font-size: 11px;
      color: var(--text-secondary);
      margin: 0;
      line-height: 1.45;
    }

    .support-link {
      color: var(--color-primary);
      text-decoration: none;
      font-weight: 600;

      &:hover {
        text-decoration: underline;
      }
    }

    .security-badge-row {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: 11px;
      color: var(--text-muted);
      border-top: 1px solid var(--border-subtle);
      padding-top: var(--space-3);

      .shield-svg {
        width: 14px;
        height: 14px;
        color: var(--color-success);
        flex-shrink: 0;
      }
    }

    .admin-override-link-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      padding: var(--space-4) 0;
    }

    .btn-text-link {
      background: none;
      border: none;
      color: var(--color-primary);
      font-weight: 600;
      font-size: var(--font-size-xs);
      cursor: pointer;
      padding: 0;

      &:hover {
        text-decoration: underline;
      }
    }

    /* ======================================================== */
    /* Direct Admin Form Mode */
    /* ======================================================== */
    .direct-form-wrapper {
      max-width: 900px;
      margin: 0 auto;
      width: 100%;
    }

    .direct-form-card {
      padding: var(--space-6);
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .direct-head {
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
    }

    .direct-head-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .direct-badge {
      font-size: 10px;
      font-weight: 700;
      color: var(--color-warning);
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .direct-title {
      font-size: var(--font-size-lg);
      font-weight: 700;
      color: var(--text-primary);
      margin: 0;
    }

    .direct-desc {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 0;
    }

    .direct-form-body {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: var(--space-4);
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-label {
      font-size: 11px;
      font-weight: 600;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.04em;

      .required {
        color: var(--color-danger);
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
      transition: border-color 180ms ease, box-shadow 180ms ease;

      &:focus {
        border-color: var(--border-focus);
        box-shadow: var(--focus-ring);
      }
    }

    /* Modern Web Guidance: validate-input-after-interaction */
    .form-control:user-invalid {
      border-color: var(--color-danger);
      background-color: var(--color-danger-bg);
    }

    .form-control:user-valid:not([readonly]) {
      border-color: var(--color-success);
    }

    .form-footer {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: var(--space-3);
      padding-top: var(--space-4);
      border-top: 1px solid var(--border-subtle);
    }

    .spinner {
      width: 32px;
      height: 32px;
      border: 3px solid var(--border-subtle);
      border-top-color: var(--color-primary);
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    .spinner-sm {
      width: 14px;
      height: 14px;
      border: 2px solid currentColor;
      border-right-color: transparent;
      border-radius: 50%;
      display: inline-block;
      animation: spin 0.8s linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `]
})
export class PartyCreateComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly partyService = inject(PartyService);
  private readonly workflowService = inject(WorkflowService);
  private readonly notification = inject(NotificationService);

  readonly activeMode = signal<'WORKFLOW' | 'DIRECT'>('WORKFLOW');
  readonly businessRefId = signal<string>('');
  readonly startingWorkflow = signal<boolean>(false);
  readonly savingDraft = signal<boolean>(false);
  readonly currentInstance = signal<WorkflowInstanceDetail | null>(null);
  readonly completedInstance = signal<WorkflowInstanceDetail | null>(null);
  readonly directSubmitting = signal<boolean>(false);

  // Live form state accumulated from runtime form
  readonly liveFormData = signal<Record<string, any>>({});

  directForm!: FormGroup;

  readonly workflowSteps: WorkflowStepItem[] = [
    { code: 'BASIC_DETAILS', label: 'Basic Information', category: 'IDENTIFICATION', number: 1 },
    { code: 'BUSINESS_DETAILS', label: 'Business Details', category: 'LEGAL ENTITY', number: 2 },
    { code: 'VALIDATE_PARTNER', label: 'Verification', category: 'AUTOMATED REVIEW', number: 3 },
    { code: 'BANK_DETAILS', label: 'Banking Details', category: 'SETTLEMENT', number: 4 },
    { code: 'COMPLIANCE_REVIEW', label: 'Compliance Review', category: 'DUE DILIGENCE', number: 5 },
    { code: 'END_SUCCESS', label: 'Confirmation', category: 'COMPLETED', number: 6 }
  ];

  readonly livePartnerName = computed(() => {
    const data = this.liveFormData();
    return data['partnerName'] || data['displayName'] || '';
  });

  readonly liveBusinessType = computed(() => {
    const data = this.liveFormData();
    const type = data['businessType'];
    if (!type) return '';
    switch (type) {
      case 'PRIVATE_LIMITED': return 'Private Limited Company';
      case 'PUBLIC_LIMITED': return 'Public Limited Company';
      case 'PARTNERSHIP': return 'Partnership';
      case 'LLP': return 'Limited Liability Partnership';
      case 'PROPRIETORSHIP': return 'Sole Proprietorship';
      default: return String(type);
    }
  });

  readonly liveCountry = computed(() => {
    const data = this.liveFormData();
    const c = data['country'];
    if (!c) return '';
    switch (c) {
      case 'IN': return 'India';
      case 'US': return 'United States';
      case 'GB': return 'United Kingdom';
      case 'SG': return 'Singapore';
      case 'AE': return 'United Arab Emirates';
      default: return String(c);
    }
  });

  readonly currentStepName = computed(() => {
    const cur = this.currentInstance()?.currentState;
    if (!cur) return 'Basic Information';
    const match = this.workflowSteps.find(s => s.code.toUpperCase() === cur.toUpperCase());
    return match ? match.label : cur.replace(/_/g, ' ');
  });

  readonly currentStepPrefix = computed(() => {
    const cur = this.currentInstance()?.currentState;
    if (!cur) return 'Step 1 of 5';
    const match = this.workflowSteps.find(s => s.code.toUpperCase() === cur.toUpperCase());
    if (match && match.number <= 5) {
      return `Step ${match.number} of 5`;
    }
    return '';
  });

  readonly partnerDisplayName = computed(() => {
    return this.livePartnerName() || this.businessRefId();
  });

  ngOnInit(): void {
    this.initDirectForm();

    // Check if resuming an existing instance via query params
    const qParams = this.route.snapshot.queryParams;
    if (qParams['instanceRef']) {
      this.resumeExistingInstance(qParams['instanceRef']);
    } else if (qParams['sessionRef']) {
      this.businessRefId.set(qParams['sessionRef']);
      this.findAndResumeSession(qParams['sessionRef']);
    } else {
      this.generateProvisionalRef();
      this.startWorkflowSession();
    }
  }

  generateProvisionalRef(): void {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    this.businessRefId.set(`PTY-ONB-${randomSuffix}`);
  }

  initDirectForm(): void {
    this.directForm = this.fb.group({
      typeCode: ['ENTITY', [Validators.required]],
      displayName: ['', [Validators.required, Validators.minLength(2)]],
      legalName: [''],
      primaryEmail: ['', [Validators.email]],
      primaryPhone: [''],
      initialRole: ['PARTNER']
    });
  }

  startWorkflowSession(): void {
    const ref = this.businessRefId();
    if (!ref) return;

    this.startingWorkflow.set(true);
    this.workflowService.startInstance({
      workflowCode: 'PARTNER_ONBOARDING',
      businessReferenceId: ref,
      businessType: 'PARTY',
      initialData: {
        sessionRef: ref,
        startedAt: new Date().toISOString()
      }
    }).subscribe({
      next: (instance) => {
        this.startingWorkflow.set(false);
        this.currentInstance.set(instance);
        if (instance.currentStateData) {
          this.liveFormData.set({ ...instance.currentStateData });
        }
      },
      error: (err) => {
        this.startingWorkflow.set(false);
        this.notification.warning(
          err.error?.message || 'Connecting to Partner Onboarding workflow...',
          'Notice'
        );
      }
    });
  }

  resumeExistingInstance(refId: string): void {
    this.startingWorkflow.set(true);
    this.workflowService.getInstance({ referenceId: refId }).subscribe({
      next: (instance) => {
        this.startingWorkflow.set(false);
        this.currentInstance.set(instance);
        this.businessRefId.set(instance.businessReferenceId);
        if (instance.currentStateData) {
          this.liveFormData.set({ ...instance.currentStateData });
        }
        if (instance.statusCode === 'COMPLETED' || instance.currentState === 'END_SUCCESS') {
          this.completedInstance.set(instance);
        }
      },
      error: () => {
        this.startingWorkflow.set(false);
        this.generateProvisionalRef();
        this.startWorkflowSession();
      }
    });
  }

  findAndResumeSession(businessRefId: string): void {
    this.startingWorkflow.set(true);
    this.workflowService.findActiveInstance({
      workflowCode: 'PARTNER_ONBOARDING',
      businessReferenceId: businessRefId
    }).subscribe({
      next: (instance) => {
        this.startingWorkflow.set(false);
        this.currentInstance.set(instance);
        if (instance.currentStateData) {
          this.liveFormData.set({ ...instance.currentStateData });
        }
        if (instance.statusCode === 'COMPLETED' || instance.currentState === 'END_SUCCESS') {
          this.completedInstance.set(instance);
        }
      },
      error: () => {
        this.startingWorkflow.set(false);
        this.startWorkflowSession();
      }
    });
  }

  onFormDataChange(data: Record<string, any>): void {
    this.liveFormData.update(existing => ({ ...existing, ...data }));
  }

  onDraftSaved(updatedInstance: WorkflowInstanceDetail): void {
    this.currentInstance.set(updatedInstance);
    this.notification.success('Draft saved successfully', 'Progress Checkpointed');
  }

  saveAndExit(): void {
    const inst = this.currentInstance();
    if (!inst) {
      this.router.navigate(['/party/onboarding']);
      return;
    }

    this.savingDraft.set(true);
    this.workflowService.saveDraft({
      instanceReferenceId: inst.referenceId,
      data: this.liveFormData(),
      actor: 'USER'
    }).subscribe({
      next: () => {
        this.savingDraft.set(false);
        this.notification.success(
          'Your progress has been checkpointed. You can resume registration from the pipeline anytime.',
          'Draft Saved'
        );
        this.router.navigate(['/party/onboarding']);
      },
      error: () => {
        this.savingDraft.set(false);
        // Navigate anyway to avoid trapping user
        this.router.navigate(['/party/onboarding']);
      }
    });
  }

  onWorkflowActionCompleted(updatedInstance: WorkflowInstanceDetail): void {
    this.currentInstance.set(updatedInstance);
    if (updatedInstance.currentStateData) {
      this.liveFormData.update(prev => ({ ...prev, ...updatedInstance.currentStateData }));
    }

    // Check for terminal completion
    if (
      updatedInstance.currentState === 'APPROVED' ||
      updatedInstance.currentState === 'END_SUCCESS' ||
      updatedInstance.statusCode === 'COMPLETED'
    ) {
      this.completedInstance.set(updatedInstance);
      this.notification.success(
        `Partner registration completed successfully!`,
        'Registration Approved'
      );
    }

    // Sync party record in PartyService
    const stateData = this.liveFormData();
    const partnerName = stateData['partnerName'] || stateData['displayName'];
    if (partnerName) {
      this.partyService.createParty({
        displayName: partnerName,
        legalName: stateData['partnerName'] || undefined,
        typeCode: (stateData['businessType'] ? 'ENTITY' : 'PERSON') as PartyType,
        initialRoles: ['PARTNER'],
        primaryEmail: stateData['contactEmail'] || undefined,
        primaryPhone: stateData['phoneNumber'] || undefined
      }).subscribe({
        next: () => {},
        error: () => {} // Idempotent
      });
    }
  }

  isCurrentStep(stepCode: string): boolean {
    const cur = this.currentInstance()?.currentState;
    if (!cur) return stepCode === 'BASIC_DETAILS';
    return cur.toUpperCase() === stepCode.toUpperCase();
  }

  isStepCompleted(stepCode: string): boolean {
    const cur = this.currentInstance()?.currentState;
    if (!cur) return false;
    if (this.completedInstance() || cur === 'END_SUCCESS') return true;

    const curIndex = this.workflowSteps.findIndex(s => s.code.toUpperCase() === cur.toUpperCase());
    const stepIndex = this.workflowSteps.findIndex(s => s.code.toUpperCase() === stepCode.toUpperCase());
    if (curIndex === -1) return false;
    return stepIndex < curIndex;
  }

  hasField(fieldCode: string): boolean {
    const data = this.liveFormData();
    return !!(data[fieldCode] && String(data[fieldCode]).trim().length > 0);
  }

  isComplianceDone(): boolean {
    const cur = this.currentInstance()?.currentState;
    return cur === 'END_SUCCESS' || !!this.completedInstance();
  }

  restartSession(): void {
    this.currentInstance.set(null);
    this.completedInstance.set(null);
    this.liveFormData.set({});
    this.generateProvisionalRef();
    this.startWorkflowSession();
  }

  onDirectSubmit(): void {
    if (this.directForm.invalid) return;

    this.directSubmitting.set(true);
    const val = this.directForm.value;

    const req: CreatePartyRequest = {
      typeCode: val.typeCode,
      displayName: val.displayName,
      legalName: val.legalName || undefined,
      initialRoles: [val.initialRole || 'PARTNER'],
      primaryEmail: val.primaryEmail || undefined,
      primaryPhone: val.primaryPhone || undefined
    };

    this.partyService.createParty(req).subscribe({
      next: (res) => {
        this.directSubmitting.set(false);
        this.notification.success(`Party ${res.data.displayName} provisioned successfully!`, 'Party Created');
        this.router.navigate(['/party/people', res.data.referenceId]);
      },
      error: (err) => {
        this.directSubmitting.set(false);
        this.notification.error(err.error?.message || 'Failed to create party', 'Error');
      }
    });
  }
}
