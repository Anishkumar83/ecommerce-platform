import { Component, EventEmitter, Input, OnInit, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { WorkflowService } from '../services/workflow.service';
import { ActionConfig, FieldConfig, WorkflowInstanceDetail } from '../models/workflow.models';

@Component({
  selector: 'app-workflow-runtime-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="runtime-form-container surface-card">
      @if (loading()) {
        <div class="form-loading">
          <div class="loading-spinner"></div>
          <span>Loading task form...</span>
        </div>
      } @else if (instance()) {
        <!-- State Header -->
        <div class="form-header">
          <div class="header-main">
            @if (stepPrefix) {
              <span class="step-indicator-tag">{{ stepPrefix }}</span>
            } @else if (!hideTechnicalBadges) {
              <span class="state-category">{{ instance()?.currentStateConfig?.category || 'TASK' }}</span>
            }
            <h3 class="state-title">{{ instance()?.currentStateConfig?.stateName || getFriendlyStateName(instance()?.currentState) }}</h3>
            <p class="state-desc">{{ instance()?.currentStateConfig?.description || 'Complete the following step to advance.' }}</p>
          </div>
          @if (!hideTechnicalBadges) {
            <div class="header-badges">
              @if (instance()?.resumed) {
                <span class="badge badge-resumed">Resumed</span>
              }
              <span class="badge badge-state">{{ instance()?.currentState }}</span>
              <span class="badge badge-status" [class.in-progress]="instance()?.statusCode === 'IN_PROGRESS'" [class.paused]="instance()?.statusCode === 'PAUSED'">
                {{ instance()?.statusCode }}
              </span>
            </div>
          } @else if (instance()?.resumed) {
            <div class="header-badges">
              <span class="badge badge-resumed">Resumed Session</span>
            </div>
          }
        </div>

        <!-- Form Fields Grid -->
        <form (ngSubmit)="$event.preventDefault()" class="form-body">
          @if (instance()?.currentStateConfig?.fields?.length) {
            <div class="fields-grid">
              @for (field of instance()?.currentStateConfig?.fields || []; track field.fieldCode) {
                <div class="form-group" [class.full-width]="field.fieldType === 'TEXTAREA' || field.fieldType === 'JSON'">
                  <label [for]="field.fieldCode">
                    {{ field.fieldName }}
                    @if (field.required) { <span class="required-star">*</span> }
                  </label>

                  @if (field.fieldType === 'TEXT' || field.fieldType === 'EMAIL' || field.fieldType === 'PHONE') {
                    <input
                      [type]="field.fieldType === 'EMAIL' ? 'email' : (field.fieldType === 'PHONE' ? 'tel' : 'text')"
                      [id]="field.fieldCode"
                      [(ngModel)]="formData[field.fieldCode]"
                      (ngModelChange)="onFieldChange()"
                      [name]="field.fieldCode"
                      [placeholder]="field.placeholder || ''"
                      [readonly]="field.readOnly"
                      [required]="!!field.required"
                      class="form-control"
                    />
                  } @else if (field.fieldType === 'NUMBER') {
                    <input
                      type="number"
                      [id]="field.fieldCode"
                      [(ngModel)]="formData[field.fieldCode]"
                      (ngModelChange)="onFieldChange()"
                      [name]="field.fieldCode"
                      [placeholder]="field.placeholder || ''"
                      [readonly]="field.readOnly"
                      [required]="!!field.required"
                      class="form-control"
                    />
                  } @else if (field.fieldType === 'SELECT') {
                    <select
                      [id]="field.fieldCode"
                      [(ngModel)]="formData[field.fieldCode]"
                      (ngModelChange)="onFieldChange()"
                      [name]="field.fieldCode"
                      [disabled]="!!field.readOnly"
                      [required]="!!field.required"
                      class="form-control"
                    >
                      <option value="">Select option</option>
                      @for (opt of field.options || []; track opt.value) {
                        <option [value]="opt.value">{{ opt.label }}</option>
                      }
                    </select>
                  } @else if (field.fieldType === 'TEXTAREA') {
                    <textarea
                      [id]="field.fieldCode"
                      rows="3"
                      [(ngModel)]="formData[field.fieldCode]"
                      (ngModelChange)="onFieldChange()"
                      [name]="field.fieldCode"
                      [placeholder]="field.placeholder || ''"
                      [readonly]="field.readOnly"
                      [required]="!!field.required"
                      class="form-control"
                    ></textarea>
                  } @else if (field.fieldType === 'CHECKBOX') {
                    <label class="checkbox-label">
                      <input
                        type="checkbox"
                        [id]="field.fieldCode"
                        [(ngModel)]="formData[field.fieldCode]"
                        (ngModelChange)="onFieldChange()"
                        [name]="field.fieldCode"
                        [disabled]="!!field.readOnly"
                      />
                      <span>{{ field.placeholder || 'Confirmed' }}</span>
                    </label>
                  }
                </div>
              }
            </div>
          } @else if (instance()?.currentState === 'START') {
            <div class="state-advancing-notice">
              <div class="spinner-sm"></div>
              <span>Transitioning to initial step...</span>
            </div>
          } @else {
            <div class="no-fields-notice">
              <p>No interactive input fields required for <strong>{{ getFriendlyStateName(instance()?.currentState) }}</strong>. Select an action below to proceed.</p>
            </div>
          }

          <!-- Feedback / Errors -->
          @if (errorMessage()) {
            <div class="error-banner">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="error-icon">
                <circle cx="12" cy="12" r="10"/>
                <line x1="12" y1="8" x2="12" y2="12"/>
                <line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <!-- Form Actions Footer -->
          <div class="form-footer">
            <div class="footer-left">
              <button
                type="button"
                class="btn btn-secondary btn-sm"
                (click)="saveDraft()"
                [disabled]="submitting()"
                title="Save intermediate data without advancing state"
              >
                Save Progress
              </button>
              @if (instance()?.statusCode === 'PAUSED') {
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  (click)="resumeWorkflow()"
                  [disabled]="submitting()"
                  title="Resume workflow execution"
                >
                  Resume Execution
                </button>
              }
            </div>

            <div class="footer-right">
              @for (action of instance()?.availableActions || []; track action.actionCode) {
                <button
                  type="button"
                  class="btn"
                  [ngClass]="'btn-' + (action.actionType?.toLowerCase() || 'primary')"
                  (click)="submitAction(action)"
                  [disabled]="submitting()"
                >
                  @if (submitting() && activeAction() === action.actionCode) {
                    <span class="spinner-sm"></span> Processing...
                  } @else {
                    {{ action.actionName }}
                  }
                </button>
              }
            </div>
          </div>
        </form>
      }
    </div>
  `,
  styles: [`
    .runtime-form-container {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
      box-shadow: var(--shadow-md);
    }

    .form-loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-8);
      color: var(--text-muted);
    }

    .form-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: var(--space-4);
    }

    .state-category {
      font-size: 10px;
      font-weight: 700;
      color: var(--color-info);
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }

    .state-title {
      font-size: 1.35rem;
      font-weight: 700;
      color: var(--text-primary);
      margin: 2px 0;
      text-wrap: balance;
    }

    .state-desc {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 0;
      text-wrap: pretty;
      max-width: 80ch;
    }

    .header-badges {
      display: flex;
      gap: var(--space-2);
    }

    .badge {
      font-size: 10px;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: var(--radius-full);
      text-transform: uppercase;
    }

    .badge-state {
      background: var(--bg-inset);
      color: var(--color-info);
      border: 1px solid var(--border-subtle);
      font-family: var(--font-family-mono);
    }

    .badge-resumed {
      background: var(--color-success-bg);
      color: var(--color-success);
      border: 1px solid var(--color-success-border);
      box-shadow: 0 0 8px rgba(16, 185, 129, 0.2);
    }

    .badge-status {
      background: var(--status-inactive-bg);
      color: var(--text-muted);
      border: 1px solid var(--border-default);

      &.in-progress {
        background: var(--color-info-bg);
        color: var(--color-info);
        border-color: var(--color-info-border);
      }

      &.paused {
        background: var(--color-warning-bg);
        color: var(--color-warning);
        border-color: var(--color-warning-border);
      }
    }

    .fields-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: var(--space-4);
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 4px;

      &.full-width {
        grid-column: 1 / -1;
      }

      label {
        font-size: 11px;
        font-weight: 600;
        color: var(--text-secondary);
      }
    }

    .required-star {
      color: var(--color-danger);
    }

    .form-control {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      padding: 10px 12px;
      color: var(--text-primary);
      font-size: var(--font-size-sm);
      outline: none;
      transition: border-color 180ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 180ms cubic-bezier(0.16, 1, 0.3, 1);

      &:focus {
        border-color: var(--border-focus);
        box-shadow: var(--focus-ring);
      }
      &[readonly] {
        background-color: var(--bg-inset);
        color: var(--text-muted);
      }
    }

    .checkbox-label {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--font-size-xs);
      color: var(--text-primary);
      cursor: pointer;
    }

    .no-fields-notice {
      padding: var(--space-4);
      background: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      color: var(--text-secondary);
      font-size: var(--font-size-xs);
    }

    .error-banner {
      background: var(--color-danger-bg);
      border: 1px solid var(--color-danger-border);
      color: var(--color-danger);
      padding: 10px 12px;
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--font-size-xs);
      margin-top: var(--space-3);
    }

    .error-icon { width: 16px; height: 16px; flex-shrink: 0; }

    .form-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1px solid var(--border-subtle);
      padding-top: var(--space-4);
      margin-top: var(--space-4);
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    .footer-left {
      display: flex;
      gap: var(--space-2);
    }

    .footer-right {
      display: flex;
      gap: var(--space-2);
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
      transition: all 180ms cubic-bezier(0.16, 1, 0.3, 1);

      &:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: var(--shadow-sm);
      }

      &:active:not(:disabled) {
        transform: translateY(0);
      }

      &.btn-sm { padding: 6px 12px; }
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
      &.btn-danger {
        background: var(--color-danger);
        color: #ffffff;
        border: 1px solid var(--color-danger-hover);

        &:hover {
          background: var(--color-danger-hover);
        }
      }
    }

    .step-indicator-tag {
      display: inline-block;
      font-size: 11px;
      font-weight: 700;
      color: var(--color-primary);
      text-transform: uppercase;
      letter-spacing: 0.08em;
      margin-bottom: 2px;
    }

    .state-advancing-notice {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-6);
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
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

    /* Modern Web Guidance: validate-input-after-interaction */
    .form-control:user-invalid {
      border-color: var(--color-danger);
      background-color: var(--color-danger-bg);
    }
    .form-control:user-valid:not([readonly]) {
      border-color: var(--color-success);
    }
  `]
})
export class WorkflowRuntimeFormComponent implements OnInit {
  private readonly workflowService = inject(WorkflowService);

  @Input() instanceReferenceId = '';
  @Input() workflowCode = '';
  @Input() businessReferenceId = '';
  @Input() hideTechnicalBadges = false;
  @Input() stepPrefix = '';
  @Output() actionCompleted = new EventEmitter<WorkflowInstanceDetail>();
  @Output() formDataChange = new EventEmitter<Record<string, any>>();
  @Output() draftSaved = new EventEmitter<WorkflowInstanceDetail>();

  readonly instance = signal<WorkflowInstanceDetail | null>(null);
  readonly loading = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly activeAction = signal<string>('');
  readonly errorMessage = signal<string>('');

  formData: Record<string, any> = {};

  ngOnInit(): void {
    if (this.instanceReferenceId) {
      this.loadInstance();
    } else if (this.workflowCode && this.businessReferenceId) {
      this.findAndResume();
    }
  }

  onFieldChange(): void {
    this.formDataChange.emit({ ...this.formData });
  }

  getFriendlyStateName(stateCode?: string): string {
    if (!stateCode) return 'Step Form';
    switch (stateCode.toUpperCase()) {
      case 'START': return 'Partner Registration Start';
      case 'BASIC_DETAILS': return 'Basic Information';
      case 'BUSINESS_DETAILS': return 'Business Details';
      case 'VALIDATE_PARTNER': return 'Automated Verification';
      case 'BANK_DETAILS': return 'Banking Details';
      case 'COMPLIANCE_REVIEW': return 'Compliance Review';
      case 'CORRECTION_REQUIRED': return 'Correction Required';
      case 'END_SUCCESS': return 'Onboarding Complete';
      default: return stateCode.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
    }
  }

  findAndResume(): void {
    this.loading.set(true);
    this.workflowService.findActiveInstance({
      workflowCode: this.workflowCode,
      businessReferenceId: this.businessReferenceId
    }).subscribe({
      next: detail => {
        this.loading.set(false);
        if (detail.currentState === 'START') {
          this.autoAdvanceStart(detail.referenceId);
          return;
        }
        this.instance.set(detail);
        this.instanceReferenceId = detail.referenceId;
        this.formData = { ...(detail.currentStateData || {}) };
        this.formDataChange.emit({ ...this.formData });
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  resumeWorkflow(): void {
    if (!this.instanceReferenceId && (!this.workflowCode || !this.businessReferenceId)) return;

    this.submitting.set(true);
    this.errorMessage.set('');

    this.workflowService
      .resumeInstance({
        instanceReferenceId: this.instanceReferenceId || undefined,
        workflowCode: this.workflowCode || undefined,
        businessReferenceId: this.businessReferenceId || undefined,
        data: this.formData,
        actor: 'USER'
      })
      .subscribe({
        next: updated => {
          this.submitting.set(false);
          this.instance.set(updated);
          this.instanceReferenceId = updated.referenceId;
          this.formData = { ...(updated.currentStateData || {}) };
          this.formDataChange.emit({ ...this.formData });
        },
        error: err => {
          this.submitting.set(false);
          this.errorMessage.set(err.error?.message || err.message || 'Failed to resume workflow');
        }
      });
  }

  loadInstance(): void {
    this.loading.set(true);
    this.workflowService.getInstance({ referenceId: this.instanceReferenceId }).subscribe({
      next: detail => {
        this.loading.set(false);
        if (detail.currentState === 'START') {
          this.autoAdvanceStart(detail.referenceId);
          return;
        }
        this.instance.set(detail);
        this.formData = { ...(detail.currentStateData || {}) };
        this.formDataChange.emit({ ...this.formData });
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err.message || 'Failed to load workflow task form');
      }
    });
  }

  private autoAdvanceStart(refId: string): void {
    this.loading.set(true);
    this.workflowService.executeAction({
      instanceReferenceId: refId,
      actionCode: '*',
      data: {},
      actor: 'SYSTEM'
    }).subscribe({
      next: updated => {
        this.loading.set(false);
        this.instance.set(updated);
        this.formData = { ...(updated.currentStateData || {}) };
        this.formDataChange.emit({ ...this.formData });
        this.actionCompleted.emit(updated);
      },
      error: () => {
        this.loading.set(false);
        this.workflowService.getInstance({ referenceId: refId }).subscribe(d => {
          this.instance.set(d);
          this.formData = { ...(d.currentStateData || {}) };
          this.formDataChange.emit({ ...this.formData });
        });
      }
    });
  }

  saveDraft(): void {
    if (!this.instanceReferenceId) return;

    this.submitting.set(true);
    this.workflowService
      .saveDraft({
        instanceReferenceId: this.instanceReferenceId,
        data: this.formData,
        actor: 'USER'
      })
      .subscribe({
        next: updated => {
          this.submitting.set(false);
          this.instance.set(updated);
          this.draftSaved.emit(updated);
        },
        error: err => {
          this.submitting.set(false);
          this.errorMessage.set(err.message || 'Failed to save draft');
        }
      });
  }

  submitAction(action: ActionConfig): void {
    if (!this.instanceReferenceId) return;

    if (action.requiresConfirmation) {
      const confirmed = confirm(action.confirmationMessage || 'Are you sure you want to proceed with this action?');
      if (!confirmed) return;
    }

    this.activeAction.set(action.actionCode);
    this.submitting.set(true);
    this.errorMessage.set('');

    this.workflowService
      .executeAction({
        instanceReferenceId: this.instanceReferenceId,
        actionCode: action.actionCode,
        data: this.formData,
        actor: 'USER'
      })
      .subscribe({
        next: updated => {
          this.submitting.set(false);
          this.activeAction.set('');
          this.instance.set(updated);
          this.actionCompleted.emit(updated);
        },
        error: err => {
          this.submitting.set(false);
          this.activeAction.set('');
          this.errorMessage.set(err.error?.message || err.message || 'Action execution failed');
        }
      });
  }
}

