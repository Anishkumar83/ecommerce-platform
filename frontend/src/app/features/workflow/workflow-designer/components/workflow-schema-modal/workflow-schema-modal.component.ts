import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkflowConfig } from '../../../models/workflow.models';

@Component({
  selector: 'app-workflow-schema-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="modal-backdrop animate-fade-in" (click)="close.emit()">
      <div class="schema-modal-container animate-scale-up" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="modal-header">
          <div class="header-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="modal-icon">
              <line x1="6" y1="3" x2="6" y2="15"/>
              <circle cx="18" cy="6" r="3"/>
              <circle cx="6" cy="18" r="3"/>
              <path d="M18 9a9 9 0 0 1-9 9"/>
            </svg>
            <div>
              <h3>Workflow Logical Schema</h3>
              <span class="sub-desc">Hierarchical structure and component relationships</span>
            </div>
          </div>
          <button class="btn-close-modal" (click)="close.emit()" title="Close">&times;</button>
        </div>

        <!-- Schema Tree View -->
        <div class="modal-body-tree">
          <div class="tree-root">
            <!-- Root Workflow Node -->
            <div class="tree-node root-node">
              <span class="tree-bullet">📁</span>
              <span class="tree-label bold">Workflow: {{ workflowConfig?.workflowName || 'Workflow' }}</span>
              <span class="tree-pill pill-pri">{{ workflowConfig?.workflowCode }}</span>
            </div>

            <!-- Branch: Metadata -->
            <div class="tree-branch">
              <div class="tree-node">
                <span class="tree-connector">├─</span>
                <span class="tree-bullet">ℹ️</span>
                <span class="tree-label">Metadata</span>
              </div>
              <div class="tree-sub-branch">
                <div class="tree-node sub-node">
                  <span class="tree-connector">│  ├─</span>
                  <span class="tree-prop">Workflow Code:</span>
                  <span class="code-val">{{ workflowConfig?.workflowCode }}</span>
                </div>
                <div class="tree-node sub-node">
                  <span class="tree-connector">│  ├─</span>
                  <span class="tree-prop">Workflow Name:</span>
                  <span>{{ workflowConfig?.workflowName }}</span>
                </div>
                <div class="tree-node sub-node">
                  <span class="tree-connector">│  ├─</span>
                  <span class="tree-prop">Version:</span>
                  <span>v{{ workflowConfig?.version || '1.0' }}</span>
                </div>
                <div class="tree-node sub-node">
                  <span class="tree-connector">│  └─</span>
                  <span class="tree-prop">Initial State:</span>
                  <span class="code-val start-val">{{ workflowConfig?.initialState }}</span>
                </div>
              </div>

              <!-- Branch: States -->
              <div class="tree-node">
                <span class="tree-connector">├─</span>
                <span class="tree-bullet">📦</span>
                <span class="tree-label">States ({{ workflowConfig?.states?.length || 0 }})</span>
              </div>
              <div class="tree-sub-branch">
                @for (st of workflowConfig?.states || []; track st.stateCode; let last = $last) {
                  <div class="state-schema-block">
                    <div class="tree-node sub-node">
                      <span class="tree-connector">{{ last ? '│  └─' : '│  ├─' }}</span>
                      <span class="state-kind-badge" [ngClass]="getBadgeClass(st.stateType)">{{ st.stateType }}</span>
                      <strong class="code-val">{{ st.stateCode }}</strong>
                      <span class="st-name-hint">&mdash; {{ st.stateName }}</span>
                    </div>

                    <!-- Inner State Properties -->
                    <div class="tree-inner-branch">
                      @if (st.fields && st.fields.length > 0) {
                        <div class="tree-node inner-node">
                          <span class="tree-connector">│     ├─</span>
                          <span class="tree-bullet">📝</span>
                          <span class="tree-prop">Fields ({{ st.fields.length }}):</span>
                          <span class="code-val-muted">
                            {{ getFieldsSummary(st) }}
                          </span>
                        </div>
                      }

                      @if (st.execution) {
                        <div class="tree-node inner-node">
                          <span class="tree-connector">│     ├─</span>
                          <span class="tree-bullet">⚡</span>
                          <span class="tree-prop">Service Call:</span>
                          <span class="code-val highlight">{{ st.execution.serviceCode }} &rarr; {{ st.execution.endpoint }}</span>
                        </div>
                      }

                      @if (st.actions && st.actions.length > 0) {
                        <div class="tree-node inner-node">
                          <span class="tree-connector">│     ├─</span>
                          <span class="tree-bullet">🔘</span>
                          <span class="tree-prop">Actions:</span>
                          @for (act of st.actions; track act.actionCode) {
                            <span class="action-pill">{{ act.actionCode }}</span>
                          }
                        </div>
                      }

                      @if (st.transitions && st.transitions.length > 0) {
                        <div class="tree-node inner-node">
                          <span class="tree-connector">│     └─</span>
                          <span class="tree-bullet">➔</span>
                          <span class="tree-prop">Transitions ({{ st.transitions.length }}):</span>
                          @for (t of st.transitions; track t.transitionCode) {
                            <span class="trans-pill">{{ t.actionCode || '*' }} &rarr; {{ t.toState }}</span>
                          }
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>

              <!-- Branch: Global Validations -->
              <div class="tree-node">
                <span class="tree-connector">└─</span>
                <span class="tree-bullet">🛡️</span>
                <span class="tree-label">Global Validations ({{ workflowConfig?.globalValidations?.length || 0 }})</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="modal-footer">
          <span class="footer-hint">Reflects authoritative WorkflowConfig hierarchical state tree.</span>
          <button class="btn-pri" (click)="close.emit()">Close</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1050;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
    }

    .schema-modal-container {
      width: 100%;
      max-width: 820px;
      max-height: 88vh;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: 12px;
      box-shadow: var(--shadow-xl);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px 20px;
      background: var(--bg-subtle);
      border-bottom: 1px solid var(--border-subtle);
    }

    .header-title {
      display: flex;
      align-items: center;
      gap: 12px;

      h3 {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
        color: var(--text-primary);
      }
    }

    .modal-icon {
      width: 20px;
      height: 20px;
      color: var(--color-primary);
    }

    .sub-desc {
      font-size: 11.5px;
      color: var(--text-muted);
    }

    .btn-close-modal {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      border: none;
      background: transparent;
      color: var(--text-muted);
      font-size: 20px;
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

    .modal-body-tree {
      flex: 1;
      padding: 20px 24px;
      overflow-y: auto;
      background: var(--bg-surface);
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace);
      font-size: 12px;
      line-height: 1.8;
      color: var(--text-secondary);
    }

    .tree-root {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .tree-node {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .tree-connector {
      color: var(--text-muted);
      font-weight: 600;
      white-space: pre;
    }

    .tree-bullet {
      font-size: 13px;
    }

    .tree-label {
      font-size: 12.5px;
      color: var(--text-primary);

      &.bold {
        font-weight: 700;
      }
    }

    .tree-prop {
      font-weight: 600;
      color: var(--text-secondary);
    }

    .code-val {
      color: var(--text-primary);
      background: var(--bg-subtle);
      border: 1px solid var(--border-subtle);
      padding: 1px 5px;
      border-radius: 4px;
      font-size: 11px;

      &.start-val {
        color: #16a34a;
        background: rgba(22, 163, 74, 0.12);
        border-color: rgba(22, 163, 74, 0.25);
      }

      &.highlight {
        color: #a855f7;
        background: rgba(168, 85, 247, 0.12);
        border-color: rgba(168, 85, 247, 0.25);
      }
    }

    .code-val-muted {
      color: var(--text-muted);
      font-size: 11px;
    }

    .tree-pill {
      font-size: 10px;
      font-weight: 700;
      padding: 1.5px 6px;
      border-radius: 4px;

      &.pill-pri {
        background: var(--color-primary-light);
        color: var(--color-primary);
        border: 1px solid var(--color-primary-border);
      }
    }

    .state-kind-badge {
      font-size: 9.5px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 4px;
      text-transform: uppercase;

      &.badge-user { background: var(--color-primary-light); color: var(--color-primary); }
      &.badge-system { background: rgba(168, 85, 247, 0.12); color: #a855f7; }
      &.badge-decision { background: rgba(245, 158, 11, 0.12); color: #f59e0b; }
      &.badge-fork { background: rgba(139, 92, 246, 0.12); color: #8b5cf6; }
      &.badge-join { background: rgba(139, 92, 246, 0.12); color: #8b5cf6; }
      &.badge-start { background: rgba(16, 185, 129, 0.12); color: #10b981; }
      &.badge-end { background: rgba(239, 68, 68, 0.12); color: #ef4444; }
    }

    .st-name-hint {
      color: var(--text-muted);
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 11.5px;
    }

    .action-pill {
      font-size: 9.5px;
      padding: 1px 5px;
      background: var(--bg-subtle);
      border: 1px solid var(--border-default);
      border-radius: 3px;
      color: var(--text-secondary);
    }

    .trans-pill {
      font-size: 10px;
      padding: 1px 6px;
      background: var(--color-primary-light);
      border-radius: 4px;
      color: var(--color-primary);
      font-weight: 600;
    }

    .state-schema-block {
      display: flex;
      flex-direction: column;
      gap: 3px;
      margin: 3px 0;
    }

    .modal-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 20px;
      background: var(--bg-subtle);
      border-top: 1px solid var(--border-subtle);
    }

    .footer-hint {
      font-size: 11px;
      color: var(--text-muted);
    }

    .btn-pri {
      padding: 6px 16px;
      background: var(--color-primary, #4f46e5);
      border: none;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 600;
      color: #ffffff;
      cursor: pointer;

      &:hover {
        background: var(--color-primary-dark, #4338ca);
      }
    }

    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes scaleUp { from { transform: scale(0.96); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    .animate-fade-in { animation: fadeIn 180ms ease forwards; }
    .animate-scale-up { animation: scaleUp 180ms cubic-bezier(0.16, 1, 0.3, 1) forwards; }
  `]
})
export class WorkflowSchemaModalComponent {
  @Input() workflowConfig: WorkflowConfig | null = null;
  @Output() close = new EventEmitter<void>();

  getBadgeClass(type: string): string {
    switch (type) {
      case 'INPUT': return 'badge-user';
      case 'SYSTEM_TASK': return 'badge-system';
      case 'DECISION': return 'badge-decision';
      case 'FORK': return 'badge-fork';
      case 'JOIN': return 'badge-join';
      case 'INITIAL': return 'badge-start';
      case 'TERMINAL_SUCCESS': return 'badge-end';
      case 'TERMINAL_REJECT': return 'badge-end';
      default: return 'badge-user';
    }
  }

  getFieldsSummary(st: any): string {
    return (st.fields || []).map((f: any) => `${f.fieldCode} (${f.fieldType})`).join(', ');
  }
}
