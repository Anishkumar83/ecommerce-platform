import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StateConfig, TransitionConfig, WorkflowConfig } from '../../../models/workflow.models';

@Component({
  selector: 'app-transition-configuration',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <aside class="trans-config-panel">
      <!-- Header -->
      <div class="trans-header">
        <div class="header-left">
          <span class="trans-badge">Transition Edge</span>
          <h3 class="trans-title">{{ transition.fromState }} &rarr; {{ transition.toState }}</h3>
          <span class="trans-code-badge">{{ transition.transitionCode }}</span>
        </div>
        <button class="btn-close-config" (click)="closePanel.emit()" title="Close Configuration">&times;</button>
      </div>

      <!-- Content -->
      <div class="trans-body-scroll">
        <div class="trans-flow-pill">
          <div class="flow-state">
            <span class="flow-role">Source State</span>
            <strong class="flow-name">{{ getSourceStateName() }}</strong>
            <span class="code-font flow-code">{{ transition.fromState }}</span>
          </div>
          <div class="flow-arrow-box">
            <span class="flow-action-pill">{{ transition.actionCode || '*' }}</span>
            <span class="flow-arrow">&rarr;</span>
          </div>
          <div class="flow-state">
            <span class="flow-role">Target State</span>
            <strong class="flow-name">{{ getTargetStateName() }}</strong>
            <span class="code-font flow-code">{{ transition.toState }}</span>
          </div>
        </div>

        <div class="cfg-form">
          <div class="form-group">
            <label>Transition Code <span class="req">*</span></label>
            <input
              type="text"
              class="form-control code-font"
              [(ngModel)]="transition.transitionCode"
              (change)="onModified()"
              placeholder="TRANSITION_CODE"
            />
          </div>

          <div class="form-group">
            <label>Triggering Action Code <span class="req">*</span></label>
            <input
              type="text"
              class="form-control code-font"
              [(ngModel)]="transition.actionCode"
              (change)="onModified()"
              placeholder="e.g. NEXT, Yes, No, SUBMIT, or * (automatic)"
            />
            <span class="form-hint">Use '*' for automatic progression on task completion.</span>
          </div>

          <div class="form-group">
            <label>Target State <span class="req">*</span></label>
            <select
              class="form-control"
              [(ngModel)]="transition.toState"
              (change)="onModified()"
            >
              <option value="">-- Select Destination State --</option>
              @for (st of workflowConfig?.states || []; track st.stateCode) {
                <option [value]="st.stateCode">
                  {{ st.stateName }} ({{ st.stateCode }})
                </option>
              }
            </select>
          </div>

          <div class="form-group">
            <label>Condition Type</label>
            <select
              class="form-control"
              [ngModel]="transition.condition?.conditionType || 'ALWAYS_TRUE'"
              (ngModelChange)="updateConditionType($event)"
            >
              <option value="ALWAYS_TRUE">Always True (Unconditional)</option>
              <option value="EXPRESSION">SpEL Expression Evaluator</option>
              <option value="EQUALS">Field Equals Value</option>
              <option value="NOT_EQUALS">Field Not Equals</option>
              <option value="GREATER_THAN">Number Greater Than</option>
            </select>
          </div>

          @if (transition.condition?.conditionType === 'EXPRESSION') {
            <div class="form-group">
              <label>SpEL Condition Expression</label>
              <input
                type="text"
                class="form-control code-font"
                [ngModel]="transition.condition?.expression || ''"
                (ngModelChange)="updateConditionExpression($event)"
                placeholder="#data['isApproved'] == true"
              />
              <span class="form-hint">Evaluated against the workflow instance context map.</span>
            </div>
          }

          <div class="form-row-2">
            <div class="form-group">
              <label>Priority</label>
              <input
                type="number"
                class="form-control"
                [(ngModel)]="transition.priority"
                (change)="onModified()"
                placeholder="1"
              />
            </div>
            <div class="form-group">
              <label>Description</label>
              <input
                type="text"
                class="form-control"
                [(ngModel)]="transition.description"
                (change)="onModified()"
                placeholder="Optional notes"
              />
            </div>
          </div>

          <!-- Danger Action -->
          <div class="danger-zone mt-4">
            <button
              class="btn-delete-trans"
              (click)="deleteTransition.emit(transition)"
              title="Delete this transition connection"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="del-icon">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
              </svg>
              <span>Delete Transition Connection</span>
            </button>
          </div>
        </div>
      </div>
    </aside>
  `,
  styles: [`
    .trans-config-panel {
      display: flex;
      flex-direction: column;
      width: 330px;
      min-width: 330px;
      height: 100%;
      background: var(--side-bg, #ffffff);
      border-left: 1px solid var(--side-border, #e2e8f0);
      overflow: hidden;
      user-select: none;
    }

    .trans-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 10px;
      padding: 14px 16px 12px;
      border-bottom: 1px solid var(--side-border, #e2e8f0);
      background: var(--side-bg, #ffffff);
    }

    .header-left {
      display: flex;
      flex-direction: column;
      gap: 4px;
      min-width: 0;
    }

    .trans-badge {
      align-self: flex-start;
      font-size: 10px;
      font-weight: 700;
      padding: 1.5px 6px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      background: rgba(99, 102, 241, 0.12);
      color: var(--color-primary, #4f46e5);
    }

    .trans-title {
      margin: 0;
      font-size: 13.5px;
      font-weight: 700;
      color: var(--side-text-primary, #0f172a);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-wrap: balance;
    }

    .trans-code-badge {
      font-size: 11px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      color: var(--side-text-secondary, #64748b);
    }

    .btn-close-config {
      width: 26px;
      height: 26px;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      font-size: 18px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: all 140ms ease;

      &:hover {
        background: var(--bg-surface-hover);
        color: var(--text-primary);
      }
    }

    .trans-body-scroll {
      flex: 1;
      padding: 14px 16px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .trans-flow-pill {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 12px;
      background: var(--side-card-bg, #f8fafc);
      border: 1px solid var(--side-card-border, #e2e8f0);
      border-radius: 8px;
      box-shadow: var(--shadow-xs);
    }

    .flow-state {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }

    .flow-role {
      font-size: 9.5px;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--text-muted);
    }

    .flow-name {
      font-size: 11.5px;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 95px;
    }

    .flow-code {
      font-size: 9.5px;
      color: var(--text-muted);
    }

    .flow-arrow-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }

    .flow-action-pill {
      font-size: 9px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 4px;
      background: var(--color-success);
      color: #ffffff;
      white-space: nowrap;
    }

    .flow-arrow {
      font-size: 16px;
      color: var(--text-muted);
      line-height: 1;
    }

    .cfg-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 4px;

      label {
        font-size: 11px;
        font-weight: 600;
        color: var(--side-text-secondary, #475569);
      }
    }

    .form-row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .req {
      color: var(--color-danger);
    }

    .form-control {
      width: 100%;
      height: 32px;
      padding: 0 8px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: 6px;
      font-size: 12px;
      color: var(--text-primary);
      transition: all 160ms cubic-bezier(0.16, 1, 0.3, 1);

      &:focus {
        outline: none;
        border-color: var(--color-primary);
        box-shadow: var(--focus-ring);
      }
    }

    .code-font {
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
    }

    .form-hint {
      font-size: 10.5px;
      color: var(--text-muted);
      text-wrap: pretty;
      max-width: 80ch;
    }

    .danger-zone {
      padding-top: 10px;
      border-top: 1px solid var(--border-subtle);
    }

    .btn-delete-trans {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      width: 100%;
      padding: 8px 12px;
      background: var(--color-danger-bg);
      border: 1px solid var(--color-danger-border);
      border-radius: 6px;
      font-size: 11.5px;
      font-weight: 600;
      color: var(--color-danger);
      cursor: pointer;
      transition: all 140ms ease;

      &:hover {
        background: rgba(239, 68, 68, 0.16);
        border-color: var(--color-danger);
      }
    }

    .del-icon {
      width: 14px;
      height: 14px;
    }
  `]
})
export class TransitionConfigurationComponent {
  @Input({ required: true }) transition!: TransitionConfig;
  @Input() workflowConfig: WorkflowConfig | null = null;

  @Output() transitionModified = new EventEmitter<void>();
  @Output() deleteTransition = new EventEmitter<TransitionConfig>();
  @Output() closePanel = new EventEmitter<void>();

  onModified(): void {
    this.transitionModified.emit();
  }

  updateConditionType(type: any): void {
    if (!this.transition.condition) {
      this.transition.condition = { conditionType: type };
    } else {
      this.transition.condition.conditionType = type;
    }
    this.onModified();
  }

  updateConditionExpression(expr: string): void {
    if (!this.transition.condition) {
      this.transition.condition = { conditionType: 'EXPRESSION', expression: expr };
    } else {
      this.transition.condition.expression = expr;
    }
    this.onModified();
  }

  getSourceStateName(): string {
    const s = this.workflowConfig?.states?.find((st: StateConfig) => st.stateCode === this.transition.fromState);
    return s?.stateName || this.transition.fromState;
  }

  getTargetStateName(): string {
    const s = this.workflowConfig?.states?.find((st: StateConfig) => st.stateCode === this.transition.toState);
    return s?.stateName || this.transition.toState;
  }
}
