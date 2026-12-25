import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ActionConfig,
  FieldConfig,
  FieldValidationConfig,
  StateConfig,
  WorkflowConfig
} from '../../../models/workflow.models';

export type ConfigTab =
  | 'GENERAL'
  | 'FIELDS'
  | 'VALIDATION'
  | 'ACTIONS'
  | 'SERVICE_CALL'
  | 'NAVIGATION'
  | 'RETRY'
  | 'FAILURE'
  | 'ASSIGNMENT';

@Component({
  selector: 'app-state-configuration',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <aside class="state-config-panel">
      <!-- Header with State summary & Close -->
      <div class="config-header">
        <div class="header-left">
          <span class="state-type-pill" [ngClass]="getTypeBadgeClass(state.stateType)">
            {{ getStateTypeLabel(state.stateType) }}
          </span>
          <h3 class="state-heading">{{ state.stateName || state.stateCode }}</h3>
          <span class="state-code-badge">{{ state.stateCode }}</span>
        </div>
        <button class="btn-close-config" (click)="closePanel.emit()" title="Close Configuration">&times;</button>
      </div>

      <!-- Navigation Tabs tailored to State Type -->
      <nav class="config-tabs-nav">
        @for (tab of availableTabs; track tab.key) {
          <button
            class="cfg-tab-btn"
            [class.active]="activeTab === tab.key"
            (click)="activeTab = tab.key"
          >
            <span>{{ tab.label }}</span>
            @if (tab.count !== undefined) {
              <span class="tab-count-pill">{{ tab.count }}</span>
            }
          </button>
        }
      </nav>

      <!-- Scrollable Configuration Body -->
      <div class="config-body-scroll">
        <!-- 1. GENERAL TAB -->
        @if (activeTab === 'GENERAL') {
          <div class="cfg-section animate-fade-in">
            <div class="form-group">
              <label>State Code <span class="req">*</span></label>
              <input
                type="text"
                class="form-control code-font"
                [(ngModel)]="state.stateCode"
                (change)="onModified()"
                placeholder="STATE_CODE"
              />
              <span class="form-hint">Unique identifier used for transitions & orchestration</span>
            </div>

            <div class="form-group">
              <label>State Name <span class="req">*</span></label>
              <input
                type="text"
                class="form-control"
                [(ngModel)]="state.stateName"
                (change)="onModified()"
                placeholder="User-friendly state label"
              />
            </div>

            <div class="form-group">
              <label>State Type</label>
              <select
                class="form-control"
                [(ngModel)]="state.stateType"
                (change)="onTypeChanged()"
              >
                <option value="INITIAL">Start State (Entry)</option>
                <option value="INPUT">User Task (Form submission)</option>
                <option value="SYSTEM_TASK">System Task (Microservice / API)</option>
                <option value="DECISION">Decision State (Conditional)</option>
                <option value="FORK">Fork State (Parallel branches)</option>
                <option value="JOIN">Join State (Wait and join)</option>
                <option value="HUMAN_REVIEW">Human Review (Compliance)</option>
                <option value="WAIT">Timer / Wait (Event delay)</option>
                <option value="TERMINAL_SUCCESS">End State (Success)</option>
                <option value="TERMINAL_REJECT">End State (Reject)</option>
              </select>
            </div>

            <div class="form-group">
              <label>Description</label>
              <textarea
                rows="3"
                class="form-control"
                [(ngModel)]="state.description"
                (change)="onModified()"
                placeholder="Detailed functional description for operators and documentation"
              ></textarea>
            </div>

            <div class="form-row-2">
              <div class="form-group">
                <label>Category</label>
                <input
                  type="text"
                  class="form-control"
                  [(ngModel)]="state.category"
                  (change)="onModified()"
                  placeholder="e.g. KYC, ONBOARDING"
                />
              </div>
              <div class="form-group">
                <label>Assignee Role</label>
                <input
                  type="text"
                  class="form-control"
                  [(ngModel)]="state.assigneeRole"
                  (change)="onModified()"
                  placeholder="e.g. ROLE_COMPLIANCE"
                />
              </div>
            </div>
          </div>
        }

        <!-- 2. FIELDS TAB (For INPUT / HUMAN_REVIEW) -->
        @if (activeTab === 'FIELDS') {
          <div class="cfg-section animate-fade-in">
            <div class="section-top-bar">
              <div>
                <h4>Form Fields ({{ state.fields?.length || 0 }})</h4>
                <p class="section-desc">Interactive inputs rendered for users at this state.</p>
              </div>
              <button class="btn-primary-sm" (click)="addField()">+ Add Field</button>
            </div>

            <div class="items-cards-list">
              @for (field of state.fields || []; track field.fieldCode; let fIdx = $index) {
                <div class="card-item-box">
                  <div class="card-item-header">
                    <div class="field-title-group">
                      <span class="field-index">#{{ fIdx + 1 }}</span>
                      <input
                        type="text"
                        class="form-control-sm code-font"
                        [(ngModel)]="field.fieldCode"
                        placeholder="fieldCode"
                        (change)="onModified()"
                      />
                    </div>
                    <select
                      class="form-control-sm type-select"
                      [(ngModel)]="field.fieldType"
                      (change)="onModified()"
                    >
                      <option value="TEXT">Text</option>
                      <option value="NUMBER">Number</option>
                      <option value="EMAIL">Email</option>
                      <option value="PHONE">Phone</option>
                      <option value="SELECT">Select</option>
                      <option value="RADIO">Radio</option>
                      <option value="CHECKBOX">Checkbox</option>
                      <option value="DATE">Date</option>
                      <option value="TEXTAREA">Textarea</option>
                      <option value="FILE_UPLOAD">File Upload</option>
                      <option value="JSON">JSON</option>
                    </select>
                    <button class="btn-remove-card" (click)="removeField(fIdx)" title="Remove Field">&times;</button>
                  </div>

                  <div class="card-item-body">
                    <div class="form-group mb-2">
                      <input
                        type="text"
                        class="form-control-sm"
                        [(ngModel)]="field.fieldName"
                        placeholder="Display Label (e.g. Partner Legal Name)"
                        (change)="onModified()"
                      />
                    </div>

                    <div class="field-options-row">
                      <label class="checkbox-inline">
                        <input type="checkbox" [(ngModel)]="field.required" (change)="onModified()" />
                        <span>Required</span>
                      </label>
                      <label class="checkbox-inline">
                        <input type="checkbox" [(ngModel)]="field.readOnly" (change)="onModified()" />
                        <span>Read Only</span>
                      </label>
                      <button
                        class="btn-toggle-subrules"
                        [class.active]="isFieldExpanded(fIdx)"
                        (click)="toggleFieldExpanded(fIdx)"
                      >
                        <span>🛡️ Constraints</span>
                        <span>{{ isFieldExpanded(fIdx) ? '▲' : '▼' }}</span>
                      </button>
                    </div>

                    @if (isFieldExpanded(fIdx)) {
                      <div class="subrules-box animate-fade-in">
                        <div class="form-group mb-2">
                          <label>Validation Regex Pattern</label>
                          <input
                            type="text"
                            class="form-control-sm code-font"
                            placeholder="e.g. ^[A-Z]{5}[0-9]{4}[A-Z]{1}$"
                            [(ngModel)]="ensureValidation(field).pattern"
                            (change)="onModified()"
                          />
                        </div>
                        <div class="form-row-2 mb-2">
                          <div class="form-group">
                            <label>Min Length</label>
                            <input
                              type="number"
                              class="form-control-sm"
                              placeholder="0"
                              [(ngModel)]="ensureValidation(field).minLength"
                              (change)="onModified()"
                            />
                          </div>
                          <div class="form-group">
                            <label>Max Length</label>
                            <input
                              type="number"
                              class="form-control-sm"
                              placeholder="100"
                              [(ngModel)]="ensureValidation(field).maxLength"
                              (change)="onModified()"
                            />
                          </div>
                        </div>
                        <div class="form-group">
                          <label>Custom Error Message</label>
                          <input
                            type="text"
                            class="form-control-sm"
                            placeholder="e.g. Please enter a valid 10-character PAN identifier"
                            [(ngModel)]="ensureValidation(field).customErrorMessage"
                            (change)="onModified()"
                          />
                        </div>
                      </div>
                    }
                  </div>
                </div>
              }

              @if (!state.fields || state.fields.length === 0) {
                <div class="empty-items-placeholder">
                  <p>No form fields defined for this state.</p>
                  <button class="btn-secondary-sm" (click)="addField()">+ Add First Field</button>
                </div>
              }
            </div>
          </div>
        }

        <!-- 3. ACTIONS TAB (User transitions/buttons) -->
        @if (activeTab === 'ACTIONS') {
          <div class="cfg-section animate-fade-in">
            <div class="section-top-bar">
              <div>
                <h4>State Actions ({{ state.actions?.length || 0 }})</h4>
                <p class="section-desc">Buttons and user outcomes that trigger workflow transitions.</p>
              </div>
              <button class="btn-primary-sm" (click)="addAction()">+ Add Action</button>
            </div>

            <div class="items-cards-list">
              @for (act of state.actions || []; track act.actionCode; let aIdx = $index) {
                <div class="card-item-box">
                  <div class="card-item-header">
                    <input
                      type="text"
                      class="form-control-sm code-font"
                      [(ngModel)]="act.actionCode"
                      placeholder="ACTION_CODE (e.g. SUBMIT)"
                      (change)="onModified()"
                    />
                    <select
                      class="form-control-sm type-select"
                      [(ngModel)]="act.actionType"
                      (change)="onModified()"
                    >
                      <option value="PRIMARY">Primary</option>
                      <option value="SECONDARY">Secondary</option>
                      <option value="DANGER">Danger</option>
                      <option value="DEFAULT">Default</option>
                    </select>
                    <button class="btn-remove-card" (click)="removeAction(aIdx)">&times;</button>
                  </div>
                  <div class="card-item-body">
                    <div class="form-group mb-2">
                      <input
                        type="text"
                        class="form-control-sm"
                        [(ngModel)]="act.actionName"
                        placeholder="Button Display Label (e.g. Submit Application)"
                        (change)="onModified()"
                      />
                    </div>
                    <label class="checkbox-inline">
                      <input type="checkbox" [(ngModel)]="act.requiresConfirmation" (change)="onModified()" />
                      <span>Requires confirmation modal</span>
                    </label>
                    @if (act.requiresConfirmation) {
                      <div class="mt-2">
                        <input
                          type="text"
                          class="form-control-sm"
                          [(ngModel)]="act.confirmationMessage"
                          placeholder="Are you sure you want to proceed?"
                          (change)="onModified()"
                        />
                      </div>
                    }
                  </div>
                </div>
              }

              @if (!state.actions || state.actions.length === 0) {
                <div class="empty-items-placeholder">
                  <p>No explicit user actions configured. The state can transition via automatic rules.</p>
                  <button class="btn-secondary-sm" (click)="addAction()">+ Add Action</button>
                </div>
              }
            </div>
          </div>
        }

        <!-- 4. SERVICE CALL TAB (For SYSTEM_TASK) -->
        @if (activeTab === 'SERVICE_CALL') {
          <div class="cfg-section animate-fade-in">
            <div class="section-top-bar">
              <div>
                <h4>Microservice Orchestration</h4>
                <p class="section-desc">Automated REST or Kafka microservice integration.</p>
              </div>
            </div>

            <div class="service-config-card">
              <div class="form-group">
                <label>Target Microservice <span class="req">*</span></label>
                <select
                  class="form-control"
                  [ngModel]="state.execution?.serviceCode || 'KYC_SERVICE'"
                  (ngModelChange)="updateServiceCode($event)"
                >
                  <option value="KYC_SERVICE">KYC Service (Pan, Gst, Aadhaar verification)</option>
                  <option value="PARTNER_SERVICE">Partner Service (Registration & Approvals)</option>
                  <option value="PARTY_SERVICE">Party Service (Relationships & Roles)</option>
                  <option value="PAYMENT_SERVICE">Payment Service (Bank & Micro-deposits)</option>
                  <option value="IDENTITY_SERVICE">Identity Service (IAM & Credentials)</option>
                </select>
              </div>

              <div class="form-group">
                <label>Service Endpoint / Operation <span class="req">*</span></label>
                <input
                  type="text"
                  class="form-control code-font"
                  [ngModel]="state.execution?.endpoint || '/api/v1/kyc/verify'"
                  (ngModelChange)="updateEndpoint($event)"
                  placeholder="/api/v1/resource/action"
                />
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label>HTTP Method</label>
                  <select
                    class="form-control"
                    [ngModel]="state.execution?.httpMethod || 'POST'"
                    (ngModelChange)="updateHttpMethod($event)"
                  >
                    <option value="POST">POST</option>
                    <option value="GET">GET</option>
                    <option value="PUT">PUT</option>
                  </select>
                </div>
                <div class="form-group">
                  <label>Handler Type</label>
                  <select
                    class="form-control"
                    [ngModel]="state.execution?.handlerType || 'REST'"
                    (ngModelChange)="updateHandlerType($event)"
                  >
                    <option value="REST">REST (Synchronous HTTP)</option>
                    <option value="KAFKA">Kafka (Event Message)</option>
                    <option value="NOTIFICATION">Notification Event</option>
                  </select>
                </div>
              </div>

              <div class="form-group">
                <label>Execution Timeout (ms)</label>
                <input
                  type="number"
                  class="form-control"
                  [ngModel]="state.execution?.timeoutMs || 30000"
                  (ngModelChange)="updateTimeout($event)"
                  placeholder="30000"
                />
              </div>

              <div class="form-group">
                <label>Payload Request Mapping (SpEL Template)</label>
                <div class="code-preview-box">
                  <pre><code>&#123;
  "partnerId": "&#36;&#123;context.partnerId&#125;",
  "docNumber": "&#36;&#123;context.kycDetails.idNumber&#125;",
  "timestamp": "&#36;&#123;now()&#125;"
&#125;</code></pre>
                </div>
              </div>
            </div>
          </div>
        }

        <!-- 5. VALIDATION TAB (State-level validation rules) -->
        @if (activeTab === 'VALIDATION') {
          <div class="cfg-section animate-fade-in">
            <div class="section-top-bar">
              <div>
                <h4>State Validation Rules</h4>
                <p class="section-desc">SpEL expressions evaluated before allowing state exit.</p>
              </div>
              <button class="btn-primary-sm" (click)="addValidationRule()">+ Add Rule</button>
            </div>

            <div class="items-cards-list">
              @for (rule of state.validationRules || []; track rule.ruleCode; let rIdx = $index) {
                <div class="card-item-box">
                  <div class="card-item-header">
                    <input
                      type="text"
                      class="form-control-sm code-font"
                      [(ngModel)]="rule.ruleCode"
                      placeholder="RULE_CODE"
                      (change)="onModified()"
                    />
                    <button class="btn-remove-card" (click)="removeValidationRule(rIdx)">&times;</button>
                  </div>
                  <div class="card-item-body">
                    <div class="form-group mb-2">
                      <label>SpEL Expression</label>
                      <input
                        type="text"
                        class="form-control-sm code-font"
                        [(ngModel)]="rule.expression"
                        placeholder="#data['amount'] > 0"
                        (change)="onModified()"
                      />
                    </div>
                    <div class="form-group">
                      <label>Error Message</label>
                      <input
                        type="text"
                        class="form-control-sm"
                        [(ngModel)]="rule.errorMessage"
                        placeholder="Constraint violation message"
                        (change)="onModified()"
                      />
                    </div>
                  </div>
                </div>
              }

              @if (!state.validationRules || state.validationRules.length === 0) {
                <div class="empty-items-placeholder">
                  <p>No state validation rules. Default field constraints apply.</p>
                  <button class="btn-secondary-sm" (click)="addValidationRule()">+ Add Rule</button>
                </div>
              }
            </div>
          </div>
        }

        <!-- 6. RETRY & FAILURE TAB -->
        @if (activeTab === 'RETRY' || activeTab === 'FAILURE') {
          <div class="cfg-section animate-fade-in">
            <div class="section-top-bar">
              <div>
                <h4>Retry & Failure Policy</h4>
                <p class="section-desc">Exponential backoff and error recovery strategies.</p>
              </div>
            </div>

            <div class="service-config-card">
              <div class="form-row-2">
                <div class="form-group">
                  <label>Max Attempts</label>
                  <input
                    type="number"
                    class="form-control"
                    [ngModel]="state.retryPolicy?.maxAttempts || 3"
                    (ngModelChange)="updateRetryAttempts($event)"
                  />
                </div>
                <div class="form-group">
                  <label>Initial Interval (ms)</label>
                  <input
                    type="number"
                    class="form-control"
                    [ngModel]="state.retryPolicy?.initialIntervalMs || 1000"
                    (ngModelChange)="updateRetryInterval($event)"
                  />
                </div>
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label>Backoff Multiplier</label>
                  <input
                    type="number"
                    step="0.5"
                    class="form-control"
                    [ngModel]="state.retryPolicy?.multiplier || 2.0"
                    (ngModelChange)="updateRetryMultiplier($event)"
                  />
                </div>
                <div class="form-group">
                  <label>Max Interval (ms)</label>
                  <input
                    type="number"
                    class="form-control"
                    [ngModel]="state.retryPolicy?.maxIntervalMs || 10000"
                    (ngModelChange)="updateRetryMaxInterval($event)"
                  />
                </div>
              </div>

              <div class="form-group">
                <label>Retryable Error Codes (comma separated)</label>
                <input
                  type="text"
                  class="form-control code-font"
                  placeholder="GATEWAY_TIMEOUT, SERVICE_UNAVAILABLE, 503"
                  [ngModel]="getRetryCodesString()"
                  (ngModelChange)="updateRetryCodesString($event)"
                />
              </div>
            </div>
          </div>
        }

        <!-- 7. NAVIGATION & ASSIGNMENT TAB -->
        @if (activeTab === 'NAVIGATION' || activeTab === 'ASSIGNMENT') {
          <div class="cfg-section animate-fade-in">
            <div class="section-top-bar">
              <div>
                <h4>Navigation & Permissions</h4>
                <p class="section-desc">Routing permissions and operator role assignments.</p>
              </div>
            </div>

            <div class="service-config-card">
              <div class="form-group">
                <label>Allowed Role</label>
                <input
                  type="text"
                  class="form-control"
                  [(ngModel)]="state.assigneeRole"
                  placeholder="e.g. ROLE_COMPLIANCE_OFFICER"
                  (change)="onModified()"
                />
              </div>

              <div class="form-group">
                <label>Backtracking Policy</label>
                <select class="form-control">
                  <option>Allow return to previous user states</option>
                  <option>Strict linear forward progression</option>
                  <option>Admin override only</option>
                </select>
              </div>
            </div>
          </div>
        }
      </div>
    </aside>
  `,
  styles: [`
    .state-config-panel {
      display: flex;
      flex-direction: column;
      width: 340px;
      min-width: 340px;
      height: 100%;
      background: var(--side-bg, #ffffff);
      border-left: 1px solid var(--side-border, #e2e8f0);
      overflow: hidden;
      user-select: none;
    }

    .config-header {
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

    .state-type-pill {
      align-self: flex-start;
      font-size: 10px;
      font-weight: 700;
      padding: 1.5px 6px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.03em;

      &.badge-user { background: var(--color-primary-light); color: var(--color-primary); }
      &.badge-system { background: rgba(168, 85, 247, 0.12); color: #a855f7; }
      &.badge-decision { background: rgba(245, 158, 11, 0.12); color: #f59e0b; }
      &.badge-fork { background: rgba(139, 92, 246, 0.12); color: #8b5cf6; }
      &.badge-join { background: rgba(139, 92, 246, 0.12); color: #8b5cf6; }
      &.badge-wait { background: rgba(8, 145, 178, 0.12); color: #0891b2; }
      &.badge-start { background: rgba(16, 185, 129, 0.12); color: #10b981; }
      &.badge-end { background: rgba(239, 68, 68, 0.12); color: #ef4444; }
    }

    .state-heading {
      margin: 0;
      font-size: 14px;
      font-weight: 700;
      color: var(--side-text-primary, #0f172a);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      text-wrap: balance;
    }

    .state-code-badge {
      font-size: 11px;
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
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

    .config-tabs-nav {
      display: flex;
      gap: 2px;
      padding: 6px 12px;
      border-bottom: 1px solid var(--side-border, #e2e8f0);
      background: var(--side-card-bg, #f8fafc);
      overflow-x: auto;
      scrollbar-width: thin;
    }

    .cfg-tab-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 8px;
      border: none;
      background: transparent;
      border-radius: 5px;
      font-size: 11px;
      font-weight: 600;
      color: var(--side-text-secondary, #64748b);
      cursor: pointer;
      white-space: nowrap;
      transition: all 160ms cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        background: var(--bg-surface-hover);
        color: var(--text-primary);
      }

      &.active {
        background: var(--bg-surface);
        color: var(--color-primary);
        box-shadow: var(--shadow-xs);
      }
    }

    .tab-count-pill {
      font-size: 9.5px;
      font-weight: 700;
      background: var(--bg-surface-hover);
      color: var(--text-secondary);
      padding: 0 4px;
      border-radius: 10px;
    }

    .config-body-scroll {
      flex: 1;
      padding: 14px 16px;
      overflow-y: auto;
    }

    .cfg-section {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .section-top-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 4px;

      h4 {
        margin: 0;
        font-size: 12.5px;
        font-weight: 700;
        color: var(--side-text-primary, #0f172a);
        text-wrap: balance;
      }
    }

    .section-desc {
      margin: 2px 0 0;
      font-size: 11px;
      color: var(--side-text-secondary, #64748b);
      text-wrap: pretty;
      max-width: 80ch;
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
      color: #ef4444;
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

    .form-control-sm {
      width: 100%;
      height: 28px;
      padding: 0 7px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: 5px;
      font-size: 11.5px;
      color: var(--text-primary);

      &:focus {
        outline: none;
        border-color: var(--color-primary);
        box-shadow: var(--focus-ring);
      }
    }

    textarea.form-control {
      height: auto;
      padding: 6px 8px;
      resize: vertical;
    }

    .code-font {
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
    }

    .form-hint {
      font-size: 10.5px;
      color: var(--text-muted);
    }

    .btn-primary-sm {
      padding: 4px 9px;
      background: var(--color-primary);
      color: #ffffff;
      border: none;
      border-radius: 5px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      transition: all 140ms ease;

      &:hover {
        background: var(--color-primary-hover);
      }
    }

    .btn-secondary-sm {
      padding: 5px 10px;
      background: var(--bg-surface);
      color: var(--text-secondary);
      border: 1px solid var(--border-default);
      border-radius: 5px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      transition: all 140ms ease;

      &:hover {
        background: var(--bg-surface-hover);
        color: var(--text-primary);
      }
    }

    .items-cards-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .card-item-box {
      background: var(--side-card-bg, #f8fafc);
      border: 1px solid var(--side-card-border, #e2e8f0);
      border-radius: 7px;
      padding: 9px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .card-item-header {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .field-title-group {
      display: flex;
      align-items: center;
      gap: 4px;
      flex: 1;
    }

    .field-index {
      font-size: 10.5px;
      font-weight: 700;
      color: #94a3b8;
    }

    .type-select {
      width: 100px;
    }

    .btn-remove-card {
      width: 22px;
      height: 22px;
      border: none;
      background: transparent;
      color: #94a3b8;
      font-size: 16px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;

      &:hover {
        color: #ef4444;
      }
    }

    .field-options-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .checkbox-inline {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
      color: var(--text-secondary);
      cursor: pointer;
    }

    .btn-toggle-subrules {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 2px 6px;
      background: transparent;
      border: 1px dashed var(--border-default);
      border-radius: 4px;
      font-size: 10px;
      font-weight: 600;
      color: var(--text-muted);
      cursor: pointer;

      &.active {
        background: var(--color-primary-light);
        border-color: var(--color-primary);
        color: var(--color-primary);
      }
    }

    .subrules-box {
      margin-top: 6px;
      padding: 8px;
      background: var(--bg-surface);
      border: 1px solid var(--border-subtle);
      border-radius: 6px;
    }

    .service-config-card {
      background: var(--side-card-bg, #f8fafc);
      border: 1px solid var(--side-card-border, #e2e8f0);
      border-radius: 8px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .code-preview-box {
      padding: 8px 10px;
      background: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      border-radius: 6px;
      color: var(--color-primary);
      font-size: 10.5px;
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
      overflow-x: auto;

      pre {
        margin: 0;
      }
    }

    .empty-items-placeholder {
      padding: 24px 12px;
      text-align: center;
      border: 1px dashed var(--border-default);
      border-radius: 8px;
      background: var(--bg-subtle);

      p {
        margin: 0 0 10px;
        font-size: 11.5px;
        color: var(--text-muted);
      }
    }
  `]
})
export class StateConfigurationComponent implements OnInit {
  @Input({ required: true }) state!: StateConfig;
  @Input() workflowConfig: WorkflowConfig | null = null;

  @Output() stateModified = new EventEmitter<void>();
  @Output() closePanel = new EventEmitter<void>();

  activeTab: ConfigTab = 'GENERAL';
  expandedFields: Record<number, boolean> = {};

  ngOnInit(): void {
    this.setDefaultTab();
  }

  get availableTabs(): Array<{ key: ConfigTab; label: string; count?: number }> {
    const tabs: Array<{ key: ConfigTab; label: string; count?: number }> = [
      { key: 'GENERAL', label: 'General' }
    ];

    if (this.state.stateType === 'INPUT' || this.state.stateType === 'HUMAN_REVIEW') {
      tabs.push({ key: 'FIELDS', label: 'Fields', count: this.state.fields?.length || 0 });
      tabs.push({ key: 'ACTIONS', label: 'Actions', count: this.state.actions?.length || 0 });
      tabs.push({ key: 'VALIDATION', label: 'Validation', count: this.state.validationRules?.length || 0 });
      tabs.push({ key: 'ASSIGNMENT', label: 'Assignment' });
    } else if (this.state.stateType === 'SYSTEM_TASK') {
      tabs.push({ key: 'SERVICE_CALL', label: 'Service Call' });
      tabs.push({ key: 'RETRY', label: 'Retry & Failure' });
      tabs.push({ key: 'VALIDATION', label: 'Validation' });
    } else if (this.state.stateType === 'DECISION') {
      tabs.push({ key: 'VALIDATION', label: 'Conditions' });
    } else if (this.state.stateType === 'FORK' || this.state.stateType === 'JOIN') {
      tabs.push({ key: 'NAVIGATION', label: 'Branches' });
    }

    return tabs;
  }

  private setDefaultTab(): void {
    if (this.state.stateType === 'SYSTEM_TASK') {
      this.activeTab = 'SERVICE_CALL';
    } else if (this.state.stateType === 'INPUT' || this.state.stateType === 'HUMAN_REVIEW') {
      this.activeTab = 'FIELDS';
    } else {
      this.activeTab = 'GENERAL';
    }
  }

  onTypeChanged(): void {
    this.setDefaultTab();
    this.onModified();
  }

  onModified(): void {
    this.stateModified.emit();
  }

  // Field actions
  addField(): void {
    if (!this.state.fields) this.state.fields = [];
    const count = this.state.fields.length + 1;
    this.state.fields.push({
      fieldCode: `field_${count}`,
      fieldName: `Field ${count}`,
      fieldType: 'TEXT',
      required: false
    });
    this.onModified();
  }

  removeField(idx: number): void {
    if (this.state.fields) {
      this.state.fields.splice(idx, 1);
      this.onModified();
    }
  }

  toggleFieldExpanded(idx: number): void {
    this.expandedFields[idx] = !this.expandedFields[idx];
  }

  isFieldExpanded(idx: number): boolean {
    return !!this.expandedFields[idx];
  }

  ensureValidation(field: FieldConfig): FieldValidationConfig {
    if (!field.validation) {
      field.validation = {};
    }
    return field.validation;
  }

  // Action helpers
  addAction(): void {
    if (!this.state.actions) this.state.actions = [];
    const count = this.state.actions.length + 1;
    this.state.actions.push({
      actionCode: `ACTION_${count}`,
      actionName: `Action ${count}`,
      actionType: 'PRIMARY'
    });
    this.onModified();
  }

  removeAction(idx: number): void {
    if (this.state.actions) {
      this.state.actions.splice(idx, 1);
      this.onModified();
    }
  }

  // Validation rules helpers
  addValidationRule(): void {
    if (!this.state.validationRules) this.state.validationRules = [];
    const count = this.state.validationRules.length + 1;
    this.state.validationRules.push({
      ruleCode: `RULE_${count}`,
      expression: `#data['field'] != null`,
      errorMessage: `Validation failed for rule ${count}`
    });
    this.onModified();
  }

  removeValidationRule(idx: number): void {
    if (this.state.validationRules) {
      this.state.validationRules.splice(idx, 1);
      this.onModified();
    }
  }

  // Service execution helpers
  updateServiceCode(code: string): void {
    if (!this.state.execution) {
      this.state.execution = { serviceCode: code, endpoint: '', httpMethod: 'POST', handlerType: 'REST' };
    } else {
      this.state.execution.serviceCode = code;
    }
    this.onModified();
  }

  updateEndpoint(endpoint: string): void {
    if (!this.state.execution) {
      this.state.execution = { serviceCode: 'KYC_SERVICE', endpoint, httpMethod: 'POST', handlerType: 'REST' };
    } else {
      this.state.execution.endpoint = endpoint;
    }
    this.onModified();
  }

  updateHttpMethod(method: 'POST' | 'GET' | 'PUT'): void {
    if (!this.state.execution) {
      this.state.execution = { serviceCode: 'KYC_SERVICE', endpoint: '', httpMethod: method, handlerType: 'REST' };
    } else {
      this.state.execution.httpMethod = method;
    }
    this.onModified();
  }

  updateHandlerType(type: 'REST' | 'KAFKA' | 'NOTIFICATION'): void {
    if (!this.state.execution) {
      this.state.execution = { serviceCode: 'KYC_SERVICE', endpoint: '', httpMethod: 'POST', handlerType: type };
    } else {
      this.state.execution.handlerType = type;
    }
    this.onModified();
  }

  updateTimeout(timeout: number): void {
    if (!this.state.execution) {
      this.state.execution = { serviceCode: 'KYC_SERVICE', endpoint: '', httpMethod: 'POST', timeoutMs: timeout };
    } else {
      this.state.execution.timeoutMs = timeout;
    }
    this.onModified();
  }

  // Retry helpers
  updateRetryAttempts(attempts: number): void {
    if (!this.state.retryPolicy) {
      this.state.retryPolicy = { maxAttempts: attempts, initialIntervalMs: 1000, multiplier: 2, maxIntervalMs: 10000 };
    } else {
      this.state.retryPolicy.maxAttempts = attempts;
    }
    this.onModified();
  }

  updateRetryInterval(interval: number): void {
    if (!this.state.retryPolicy) {
      this.state.retryPolicy = { maxAttempts: 3, initialIntervalMs: interval, multiplier: 2, maxIntervalMs: 10000 };
    } else {
      this.state.retryPolicy.initialIntervalMs = interval;
    }
    this.onModified();
  }

  updateRetryMultiplier(multiplier: number): void {
    if (!this.state.retryPolicy) {
      this.state.retryPolicy = { maxAttempts: 3, initialIntervalMs: 1000, multiplier, maxIntervalMs: 10000 };
    } else {
      this.state.retryPolicy.multiplier = multiplier;
    }
    this.onModified();
  }

  updateRetryMaxInterval(maxInterval: number): void {
    if (!this.state.retryPolicy) {
      this.state.retryPolicy = { maxAttempts: 3, initialIntervalMs: 1000, multiplier: 2, maxIntervalMs: maxInterval };
    } else {
      this.state.retryPolicy.maxIntervalMs = maxInterval;
    }
    this.onModified();
  }

  getRetryCodesString(): string {
    return (this.state.retryPolicy?.retryableErrorCodes || []).join(', ');
  }

  updateRetryCodesString(str: string): void {
    const codes = str.split(',').map(s => s.trim()).filter(Boolean);
    if (!this.state.retryPolicy) {
      this.state.retryPolicy = { maxAttempts: 3, initialIntervalMs: 1000, multiplier: 2, maxIntervalMs: 10000, retryableErrorCodes: codes };
    } else {
      this.state.retryPolicy.retryableErrorCodes = codes;
    }
    this.onModified();
  }

  // Visual label helpers
  getTypeBadgeClass(type: string): string {
    switch (type) {
      case 'INPUT': return 'badge-user';
      case 'SYSTEM_TASK': return 'badge-system';
      case 'DECISION': return 'badge-decision';
      case 'FORK': return 'badge-fork';
      case 'JOIN': return 'badge-join';
      case 'WAIT': return 'badge-wait';
      case 'INITIAL': return 'badge-start';
      case 'TERMINAL_SUCCESS': return 'badge-end';
      case 'TERMINAL_REJECT': return 'badge-end';
      default: return 'badge-user';
    }
  }

  getStateTypeLabel(type: string): string {
    switch (type) {
      case 'INPUT': return 'User Task';
      case 'SYSTEM_TASK': return 'System Task';
      case 'DECISION': return 'Decision';
      case 'FORK': return 'Fork';
      case 'JOIN': return 'Join';
      case 'WAIT': return 'Timer / Wait';
      case 'INITIAL': return 'Start State';
      case 'TERMINAL_SUCCESS': return 'End State';
      case 'TERMINAL_REJECT': return 'Reject End';
      default: return type;
    }
  }
}
