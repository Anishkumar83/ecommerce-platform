import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { WorkflowService } from '../services/workflow.service';
import {
  ActionConfig,
  FieldConfig,
  SimulationStep,
  StateConfig,
  WorkflowConfig,
  WorkflowDefinitionSummary,
  WorkflowSimulationResult
} from '../models/workflow.models';

@Component({
  selector: 'app-workflow-simulator',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="simulator-page">
      <!-- Header -->
      <div class="simulator-header surface-card">
        <div class="header-left">
          <button class="btn btn-ghost btn-sm" routerLink="/workflows">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <line x1="19" y1="12" x2="5" y2="12"/>
              <polyline points="12 19 5 12 12 5"/>
            </svg>
            Workflow Catalog
          </button>
          <div class="title-wrap">
            <h2>Interactive Workflow Simulator</h2>
            <p>Dry-run state machines with mock payloads, evaluate conditions, and trace transitions without side effects</p>
          </div>
        </div>

        <div class="header-right">
          <div class="workflow-picker">
            <label>Select Workflow:</label>
            <select [(ngModel)]="selectedWorkflowCode" (change)="onWorkflowSelected()" class="picker-select">
              <option value="">-- Choose Workflow --</option>
              @for (def of definitions(); track def.referenceId) {
                <option [value]="def.workflowCode">{{ def.workflowName }} ({{ def.workflowCode }})</option>
              }
            </select>
          </div>
          <button class="btn btn-secondary btn-sm" (click)="resetSimulation()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
              <polyline points="1 4 1 10 7 10"/>
              <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
            </svg>
            Reset Test Run
          </button>
        </div>
      </div>

      <!-- Simulator Workspace -->
      <div class="simulator-body">
        <!-- Left Column: Interactive State Execution Bench -->
        <div class="interactive-bench surface-card">
          <div class="bench-header">
            <div class="state-indicator">
              <span class="sub-label">Current Execution State</span>
              <div class="current-state-pill" [class.completed]="isCompleted()">
                <span class="pulse-dot" [class.dot-green]="isCompleted()"></span>
                <span class="state-code-text">{{ currentStateCode() }}</span>
                <span class="state-type-badge">{{ currentState()?.stateType || 'INITIAL' }}</span>
              </div>
            </div>

            @if (isCompleted()) {
              <div class="completion-banner" [class.success]="finalStatus() === 'COMPLETED'" [class.failed]="finalStatus() === 'FAILED'">
                {{ finalStatus() === 'COMPLETED' ? 'WORKFLOW SUCCESSFULLY COMPLETED' : 'WORKFLOW TERMINATED / REJECTED' }}
              </div>
            }
          </div>

          <!-- Step Form Data Input (if current state has fields) -->
          @if (!isCompleted() && currentState()?.fields?.length) {
            <div class="fields-section">
              <h4>State Form Inputs</h4>
              <p class="section-desc">Provide payload inputs for this state to evaluate transition conditions.</p>

              <div class="fields-grid">
                @for (field of currentState()?.fields || []; track field.fieldCode) {
                  <div class="form-group">
                    <label>
                      {{ field.fieldName }}
                      @if (field.required) { <span class="text-danger">*</span> }
                    </label>

                    @if (field.fieldType === 'TEXT' || field.fieldType === 'EMAIL' || field.fieldType === 'PHONE') {
                      <input
                        type="text"
                        [(ngModel)]="stepFormData[field.fieldCode]"
                        [placeholder]="field.placeholder || ''"
                        class="form-control"
                      />
                    } @else if (field.fieldType === 'NUMBER') {
                      <input
                        type="number"
                        [(ngModel)]="stepFormData[field.fieldCode]"
                        [placeholder]="field.placeholder || ''"
                        class="form-control"
                      />
                    } @else if (field.fieldType === 'SELECT') {
                      <select [(ngModel)]="stepFormData[field.fieldCode]" class="form-control">
                        <option value="">Select option</option>
                        @for (opt of field.options || []; track opt.value) {
                          <option [value]="opt.value">{{ opt.label }}</option>
                        }
                      </select>
                    } @else if (field.fieldType === 'TEXTAREA') {
                      <textarea rows="2" [(ngModel)]="stepFormData[field.fieldCode]" class="form-control"></textarea>
                    }
                  </div>
                }
              </div>
            </div>
          }

          <!-- Available Actions in Current State -->
          @if (!isCompleted()) {
            <div class="actions-section">
              <h4>Trigger State Action</h4>
              <p class="section-desc">Select an action to trigger transition condition evaluation and state progression.</p>

              <div class="action-buttons-row">
                @for (action of currentState()?.actions || []; track action.actionCode) {
                  <button
                    class="btn"
                    [ngClass]="'btn-' + (action.actionType?.toLowerCase() || 'primary')"
                    (click)="triggerAction(action.actionCode)"
                    [disabled]="simulating()"
                  >
                    {{ action.actionName }} ({{ action.actionCode }})
                  </button>
                }
                @if (!currentState()?.actions?.length) {
                  <!-- Auto transition button for system/wait states -->
                  <button class="btn btn-primary" (click)="triggerAction('*')" [disabled]="simulating()">
                    Auto Advance Next State (*)
                  </button>
                }
              </div>
            </div>
          }

          <!-- Auto-Run Full Scenario -->
          <div class="auto-run-section">
            <div class="auto-run-header">
              <h4>Quick Scenario Auto-Runner</h4>
              <button class="btn btn-secondary btn-sm" (click)="runAutoSimulation()" [disabled]="simulating() || !selectedWorkflowCode">
                @if (simulating()) {
                  <span class="spinner-sm"></span> Simulating...
                } @else {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon">
                    <polygon points="5 3 19 12 5 21 5 3"/>
                  </svg>
                  Auto Run Default Path
                }
              </button>
            </div>
            <p class="section-desc">Simulates the happy path automatically with realistic mock test data.</p>
          </div>

          <!-- Trace History Timeline -->
          <div class="timeline-section">
            <h4>Execution Path Trace</h4>
            <div class="path-chips">
              @for (st of pathHistory(); track $index; let last = $last) {
                <span class="path-chip" [class.chip-current]="last">{{ st }}</span>
                @if (!last) { <span class="path-arrow">&rarr;</span> }
              }
            </div>

            <div class="steps-history">
              @for (step of executedSteps(); track step.stepNumber) {
                <div class="step-card">
                  <div class="step-badge">Step {{ step.stepNumber }}</div>
                  <div class="step-details">
                    <span class="step-transition">
                      <strong>{{ step.fromState }}</strong>
                      &nbsp;[&nbsp;<em>{{ step.actionCode }}</em>&nbsp;]&nbsp;&rarr;&nbsp;
                      <strong>{{ step.toState }}</strong>
                    </span>
                    <span class="step-condition">Rule: {{ step.matchedCondition || 'Condition Passed' }}</span>
                    @if (step.logMessage) {
                      <span class="step-log">{{ step.logMessage }}</span>
                    }
                  </div>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Right Column: State Data & Payload Inspector -->
        <div class="payload-inspector surface-card">
          <div class="inspector-header">
            <h4>Accumulated State Data</h4>
            <span class="badge badge-code">{{ getAccumulatedKeyCount() }} Attributes</span>
          </div>
          <p class="inspector-desc">Complete persisted payload data accumulated across all executed states.</p>

          <pre class="json-viewer"><code>{{ accumulatedData() | json }}</code></pre>

          @if (simulationErrors().length > 0) {
            <div class="simulation-errors">
              <h5>Simulation Diagnostics</h5>
              @for (err of simulationErrors(); track err) {
                <div class="error-row">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="error-icon">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="8" x2="12" y2="12"/>
                    <line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                  <span>{{ err }}</span>
                </div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .simulator-page {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
      min-height: 100%;
    }

    .simulator-header {
      padding: var(--space-4) var(--space-5);
      border-radius: var(--radius-lg);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: var(--space-4);
    }

    .title-wrap {
      h2 { margin: 0; font-size: 1.35rem; color: var(--text-primary); }
      p { margin: 2px 0 0; font-size: var(--font-size-xs); color: var(--text-muted); }
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .workflow-picker {
      display: flex;
      align-items: center;
      gap: var(--space-2);

      label { font-size: var(--font-size-xs); color: var(--text-secondary); font-weight: 600; }
    }

    .picker-select {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      color: var(--text-primary);
      padding: 6px 12px;
      font-size: var(--font-size-xs);
      outline: none;
      transition: border-color var(--transition-fast);

      &:focus {
        border-color: var(--border-focus);
      }
    }

    .simulator-body {
      display: grid;
      grid-template-columns: 1fr 400px;
      gap: var(--space-5);
      align-items: flex-start;
    }

    .interactive-bench {
      padding: var(--space-5);
      border-radius: var(--radius-lg);
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .bench-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-bottom: var(--space-4);
      border-bottom: 1px solid var(--border-subtle);
    }

    .state-indicator {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .sub-label {
      font-size: 10px;
      text-transform: uppercase;
      font-weight: 700;
      color: var(--text-muted);
      letter-spacing: 0.05em;
    }

    .current-state-pill {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      background: var(--color-info-bg);
      border: 1px solid var(--color-info-border);
      padding: 6px 14px;
      border-radius: var(--radius-full);
      width: fit-content;

      &.completed {
        background: var(--color-success-bg);
        border-color: var(--color-success-border);
      }
    }

    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--color-info);
      box-shadow: 0 0 8px var(--color-info);
      animation: pulseSky 2s infinite;

      &.dot-green {
        background: var(--color-success);
        box-shadow: 0 0 8px var(--color-success);
        animation: pulseRadar 2s infinite;
      }
    }

    .state-code-text {
      font-size: 14px;
      font-weight: 700;
      color: var(--text-primary);
      font-family: var(--font-family-mono);
    }

    .state-type-badge {
      font-size: 9px;
      font-weight: 700;
      background: var(--bg-surface);
      color: var(--text-secondary);
      border: 1px solid var(--border-subtle);
      padding: 1px 6px;
      border-radius: 4px;
      text-transform: uppercase;
    }

    .completion-banner {
      font-size: 11px;
      font-weight: 700;
      padding: 4px 10px;
      border-radius: var(--radius-md);

      &.success { background: var(--color-success-bg); color: var(--color-success); border: 1px solid var(--color-success-border); }
      &.failed { background: var(--color-danger-bg); color: var(--color-danger); border: 1px solid var(--color-danger-border); }
    }

    .fields-section, .actions-section, .auto-run-section, .timeline-section {
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: var(--space-4);

      h4 {
        margin: 0;
        font-size: 13px;
        font-weight: 700;
        color: var(--text-primary);
        text-wrap: balance;
      }
    }

    .section-desc {
      font-size: 11px;
      color: var(--text-muted);
      margin: 0;
      text-wrap: pretty;
      max-width: 80ch;
    }

    .fields-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: var(--space-3);
      margin-top: var(--space-2);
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
      border-radius: var(--radius-sm);
      padding: 8px 10px;
      color: var(--text-primary);
      font-size: var(--font-size-xs);
      outline: none;
      transition: border-color 160ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 160ms cubic-bezier(0.16, 1, 0.3, 1);

      &:focus {
        border-color: var(--border-focus);
        box-shadow: var(--focus-ring);
      }
    }

    .text-danger { color: var(--color-danger); }

    .action-buttons-row {
      display: flex;
      gap: var(--space-2);
      flex-wrap: wrap;
      margin-top: var(--space-2);
    }

    .auto-run-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .path-chips {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
      margin: var(--space-2) 0;
    }

    .path-chip {
      background: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      color: var(--text-secondary);
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-family: var(--font-family-mono);

      &.chip-current {
        background: var(--color-info-bg);
        border-color: var(--color-info-border);
        color: var(--color-info);
        font-weight: 700;
      }
    }

    .path-arrow {
      color: var(--text-muted);
      font-size: 12px;
    }

    .steps-history {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .step-card {
      background: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      padding: 8px 12px;
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .step-badge {
      background: var(--color-info-bg);
      color: var(--color-info);
      border: 1px solid var(--color-info-border);
      font-size: 10px;
      font-weight: 700;
      padding: 2px 6px;
      border-radius: 4px;
      white-space: nowrap;
    }

    .step-details {
      display: flex;
      flex-direction: column;
      gap: 2px;
      font-size: 11px;
    }

    .step-transition {
      color: var(--text-primary);
      font-family: var(--font-family-mono);
    }

    .step-condition {
      color: var(--text-muted);
      font-size: 10px;
    }

    .step-log {
      color: var(--text-secondary);
      font-size: 10px;
    }

    .payload-inspector {
      padding: var(--space-5);
      border-radius: var(--radius-lg);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      position: sticky;
      top: var(--space-6);
    }

    .inspector-header {
      display: flex;
      justify-content: space-between;
      align-items: center;

      h4 { margin: 0; font-size: 13px; font-weight: 700; color: var(--text-primary); }
    }

    .inspector-desc {
      font-size: 11px;
      color: var(--text-muted);
      margin: 0;
    }

    .json-viewer {
      background: var(--bg-inset);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      padding: var(--space-3);
      font-family: var(--font-family-mono);
      font-size: 11px;
      color: var(--color-info);
      max-height: 420px;
      overflow-y: auto;
      white-space: pre-wrap;
      word-break: break-all;
    }

    .simulation-errors {
      background: var(--color-danger-bg);
      border: 1px solid var(--color-danger-border);
      border-radius: var(--radius-md);
      padding: var(--space-3);

      h5 { margin: 0 0 6px; font-size: 11px; color: var(--color-danger); text-transform: uppercase; }
    }

    .error-row {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      color: var(--color-danger);
    }

    .error-icon { width: 12px; height: 12px; color: var(--color-danger); flex-shrink: 0; }

    .btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border-radius: var(--radius-md);
      font-size: var(--font-size-xs);
      font-weight: 600;
      cursor: pointer;
      border: none;
      transition: all 160ms ease;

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
        background: var(--color-danger-bg);
        color: var(--color-danger);
        border: 1px solid var(--color-danger-border);

        &:hover {
          background: rgba(239, 68, 68, 0.16);
          border-color: var(--color-danger);
        }
      }
      &.btn-ghost {
        background: transparent;
        color: var(--text-secondary);

        &:hover {
          color: var(--color-primary);
          background: var(--bg-surface-hover);
        }
      }
    }

    .btn-icon { width: 14px; height: 14px; }
  `]
})
export class WorkflowSimulatorComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly workflowService = inject(WorkflowService);

  readonly definitions = signal<WorkflowDefinitionSummary[]>([]);
  readonly currentConfig = signal<WorkflowConfig | null>(null);

  selectedWorkflowCode = '';

  readonly currentStateCode = signal<string>('START');
  readonly currentState = signal<StateConfig | null>(null);
  readonly pathHistory = signal<string[]>([]);
  readonly executedSteps = signal<SimulationStep[]>([]);
  readonly accumulatedData = signal<Record<string, any>>({});
  readonly simulationErrors = signal<string[]>([]);
  readonly finalStatus = signal<string>('IN_PROGRESS');
  readonly isCompleted = signal<boolean>(false);
  readonly simulating = signal<boolean>(false);

  stepFormData: Record<string, any> = {};

  ngOnInit(): void {
    this.loadCatalog();
    const queryCode = this.route.snapshot.queryParamMap.get('workflowCode');
    if (queryCode) {
      this.selectedWorkflowCode = queryCode;
      this.onWorkflowSelected();
    }
  }

  loadCatalog(): void {
    this.workflowService.searchDefinitions({ page: 0, size: 50 }).subscribe({
      next: res => this.definitions.set(res.items || res.content || []),
      error: () => {}
    });
  }

  onWorkflowSelected(): void {
    if (!this.selectedWorkflowCode) return;

    this.workflowService.getDefinition({ workflowCode: this.selectedWorkflowCode }).subscribe({
      next: def => {
        this.currentConfig.set(def.configuration);
        this.resetSimulation();
      },
      error: () => {}
    });
  }

  resetSimulation(): void {
    const config = this.currentConfig();
    if (!config) return;

    const initial = config.initialState || (config.states.length > 0 ? config.states[0].stateCode : '');
    this.currentStateCode.set(initial);
    this.currentState.set(this.findState(initial));
    this.pathHistory.set([initial]);
    this.executedSteps.set([]);
    this.accumulatedData.set({ simulationStartedAt: new Date().toISOString() });
    this.simulationErrors.set([]);
    this.finalStatus.set('IN_PROGRESS');
    this.isCompleted.set(false);
    this.stepFormData = {};
  }

  triggerAction(actionCode: string): void {
    const state = this.currentState();
    const config = this.currentConfig();
    if (!state || !config) return;

    // Merge step inputs
    const currentAccumulated = { ...this.accumulatedData(), ...this.stepFormData };
    this.accumulatedData.set(currentAccumulated);

    // Call simulator service for a single step
    this.simulating.set(true);
    this.workflowService
      .simulateWorkflow({
        configuration: config,
        initialData: currentAccumulated,
        actionSequence: [{ actionCode, stepData: this.stepFormData }],
        autoRunSystemTasks: true
      })
      .subscribe({
        next: result => {
          this.simulating.set(false);
          this.accumulatedData.set(result.accumulatedData);
          this.currentStateCode.set(result.finalState);
          this.currentState.set(this.findState(result.finalState));
          this.finalStatus.set(result.finalStatus);
          this.isCompleted.set(result.completed);
          this.pathHistory.set(result.path);
          this.executedSteps.set(result.steps);
          this.simulationErrors.set(result.errors);
          this.stepFormData = {};
        },
        error: () => this.simulating.set(false)
      });
  }

  runAutoSimulation(): void {
    const config = this.currentConfig();
    if (!config) return;

    this.simulating.set(true);
    this.workflowService
      .simulateWorkflow({
        configuration: config,
        initialData: { testExecution: true, revenue: 1000000, companyName: 'Global Corp' },
        autoRunSystemTasks: true
      })
      .subscribe({
        next: result => {
          this.simulating.set(false);
          this.accumulatedData.set(result.accumulatedData);
          this.currentStateCode.set(result.finalState);
          this.currentState.set(this.findState(result.finalState));
          this.finalStatus.set(result.finalStatus);
          this.isCompleted.set(result.completed);
          this.pathHistory.set(result.path);
          this.executedSteps.set(result.steps);
          this.simulationErrors.set(result.errors);
        },
        error: () => this.simulating.set(false)
      });
  }

  getAccumulatedKeyCount(): number {
    return Object.keys(this.accumulatedData()).length;
  }

  private findState(stateCode: string): StateConfig | null {
    const config = this.currentConfig();
    if (!config || !config.states) return null;
    return config.states.find(s => s.stateCode.toLowerCase() === stateCode.toLowerCase()) || null;
  }
}
