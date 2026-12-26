import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../../../../shared/components/icon/icon.component';
import { LabelPipe } from '../../../../../shared/pipes/label.pipe';
import {
  ExecutionConfig,
  FailurePolicyConfig,
  FieldConfig,
  FieldType,
  FieldValidationConfig,
  RetryPolicyConfig,
  StateConfig,
  StateType,
  TransitionConfig,
  WorkflowConfig,
} from '../../../models/workflow.models';
import { INSPECTOR_STYLES } from '../inspector.styles';
import { STATE_TYPES, stateTypeInfo } from '../state-types';

const SERVICES = [
  'PARTY_SERVICE', 'IDENTITY_SERVICE', 'PAYMENT_SERVICE', 'ORDER_SERVICE', 'KYC_SERVICE',
  'PARTNER_SERVICE', 'NOTIFICATION_SERVICE', 'DOCUMENT_SERVICE',
];
const FIELD_TYPES: FieldType[] = [
  'TEXT', 'NUMBER', 'EMAIL', 'PHONE', 'SELECT', 'RADIO', 'CHECKBOX', 'DATE', 'TEXTAREA', 'FILE_UPLOAD', 'JSON',
];

@Component({
  selector: 'app-state-configuration',
  standalone: true,
  imports: [FormsModule, IconComponent, LabelPipe],
  template: `
    @let s = state();
    <div class="head">
      <div>
        <p class="kind"><app-icon [name]="info().icon" [size]="14" [style.color]="info().tone" /> {{ info().label }}</p>
        <h2>{{ s.stateName || s.stateCode }}</h2>
        <span class="ref">{{ s.stateCode }}</span>
      </div>
      <button type="button" class="btn-icon" (click)="closePanel.emit()" aria-label="Close"><app-icon name="x" /></button>
    </div>

    <fieldset class="body" [disabled]="readOnly()">
      <div class="fields">
        <div class="form-group">
          <label class="form-label" for="s-name">Name<span class="required">*</span></label>
          <input id="s-name" class="form-control" [(ngModel)]="s.stateName" (change)="modified.emit()" />
        </div>
        <div class="form-group">
          <label class="form-label" for="s-code">Code<span class="required">*</span></label>
          <input #code id="s-code" class="form-control font-mono" [class.is-invalid]="codeError()" [value]="s.stateCode" (change)="changeCode(code)" />
          @if (codeError()) {
            <span class="form-error">{{ codeError() }}</span>
          }
        </div>
        <div class="form-group">
          <label class="form-label" for="s-type">Type</label>
          <select id="s-type" class="form-control form-select" [(ngModel)]="s.stateType" (change)="modified.emit()">
            @for (t of types; track t.type) {
              <option [value]="t.type">{{ t.label }}</option>
            }
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="s-desc">Description</label>
          <textarea id="s-desc" class="form-control" rows="2" [(ngModel)]="s.description" (change)="modified.emit()"></textarea>
        </div>
      </div>

      @if (s.stateType === 'SYSTEM_TASK') {
        <details open>
          <summary><app-icon name="chevron-right" /> Service call</summary>
          <div class="fields">
            <div class="form-group">
              <label class="form-label" for="x-service">Service<span class="required">*</span></label>
              <select id="x-service" class="form-control form-select" [ngModel]="s.execution?.serviceCode ?? ''" (ngModelChange)="setExecution({ serviceCode: $event })">
                <option value="">Choose a service</option>
                @for (service of services(); track service) {
                  <option [value]="service">{{ service | label }}</option>
                }
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="x-endpoint">Path<span class="required">*</span></label>
              <input #endpoint id="x-endpoint" class="form-control font-mono" placeholder="/api/v1/party/detail" [value]="s.execution?.endpoint ?? ''" (change)="setExecution({ endpoint: endpoint.value.trim() })" />
            </div>
            <div class="form-group">
              <label class="form-label" for="x-method">Method</label>
              <select id="x-method" class="form-control form-select" [ngModel]="s.execution?.httpMethod ?? 'POST'" (ngModelChange)="setExecution({ httpMethod: $event })">
                <option value="POST">POST</option>
                <option value="GET">GET</option>
                <option value="PUT">PUT</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="x-handler">Sent as</label>
              <select id="x-handler" class="form-control form-select" [ngModel]="s.execution?.handlerType ?? 'REST'" (ngModelChange)="setExecution({ handlerType: $event })">
                <option value="REST">Web request</option>
                <option value="KAFKA">Kafka message</option>
                <option value="NOTIFICATION">Notification</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="x-timeout">Give up after (ms)</label>
              <input #timeout id="x-timeout" type="number" min="1" class="form-control" [value]="s.execution?.timeoutMs ?? ''" (change)="setExecution({ timeoutMs: num(timeout.value) })" />
            </div>
            <div class="form-group">
              <label class="form-label" for="x-payload">Data to send (JSON)</label>
              <textarea #payload id="x-payload" class="form-control font-mono" rows="4" [class.is-invalid]="payloadError()" [value]="payloadText()" (change)="setPayload(payload.value)"></textarea>
              @if (payloadError()) {
                <span class="form-error">{{ payloadError() }}</span>
              } @else {
                <span class="form-hint">Use {{ '$' }}{{ '{' }}fieldCode{{ '}' }} to insert collected values.</span>
              }
            </div>
          </div>
        </details>

        <details>
          <summary><app-icon name="chevron-right" /> Retry and failure</summary>
          <div class="fields">
            <label class="check">
              <input type="checkbox" [ngModel]="retries()" (ngModelChange)="setRetries($event)" /> Try again when the call fails
            </label>
            @if (retries()) {
              <div class="form-group">
                <label class="form-label" for="r-attempts">Attempts</label>
                <input #attempts id="r-attempts" type="number" min="1" max="10" class="form-control" [value]="s.retryPolicy?.maxAttempts" (change)="setRetry({ maxAttempts: num(attempts.value) ?? 1 })" />
                <span class="form-hint">1 to 10</span>
              </div>
              <div class="form-group">
                <label class="form-label" for="r-interval">First wait (ms)</label>
                <input #interval id="r-interval" type="number" min="0" class="form-control" [value]="s.retryPolicy?.initialIntervalMs" (change)="setRetry({ initialIntervalMs: num(interval.value) ?? 0 })" />
              </div>
              <div class="form-group">
                <label class="form-label" for="r-multiplier">Multiply each wait by</label>
                <input #multiplier id="r-multiplier" type="number" min="1" step="0.5" class="form-control" [value]="s.retryPolicy?.multiplier" (change)="setRetry({ multiplier: num(multiplier.value) ?? 1 })" />
              </div>
              <div class="form-group">
                <label class="form-label" for="r-max">Longest wait (ms)</label>
                <input #maxWait id="r-max" type="number" min="0" class="form-control" [value]="s.retryPolicy?.maxIntervalMs" (change)="setRetry({ maxIntervalMs: num(maxWait.value) ?? 0 })" />
              </div>
              <div class="form-group">
                <label class="form-label" for="r-codes">Error codes to retry</label>
                <input #codes id="r-codes" class="form-control font-mono" placeholder="503, GATEWAY_TIMEOUT" [value]="(s.retryPolicy?.retryableErrorCodes ?? []).join(', ')" (change)="setRetryCodes(codes.value)" />
              </div>
            }
            @for (f of failures; track f.key) {
              <div class="form-group">
                <label class="form-label" [for]="'f-' + f.key">{{ f.label }}</label>
                <select [id]="'f-' + f.key" class="form-control form-select" [ngModel]="s.failurePolicy?.[f.key] ?? ''" (ngModelChange)="setFailure(f.key, $event)">
                  <option value="">Use the default</option>
                  <option value="FAIL">Fail the run</option>
                  @if (f.key === 'technicalFailure') {
                    <option value="RETRY">Retry</option>
                  }
                  @for (other of otherStates(); track other.stateCode) {
                    <option [value]="other.stateCode">Go to {{ other.stateName }}</option>
                  }
                </select>
              </div>
            }
          </div>
        </details>
      }

      @if (hasForm()) {
        <details open>
          <summary><app-icon name="chevron-right" /> Form fields <span class="count">{{ s.fields?.length || 'None' }}</span></summary>
          @for (field of s.fields ?? []; track field; let i = $index) {
            <details [open]="field === added">
              <summary><app-icon name="chevron-right" /> <span class="label">{{ field.fieldName || field.fieldCode }}</span> <span class="count">{{ field.fieldType | label }}</span></summary>
              <div class="fields">
                <div class="form-group">
                  <label class="form-label" [for]="'fn' + i">Label<span class="required">*</span></label>
                  <input [id]="'fn' + i" class="form-control" [(ngModel)]="field.fieldName" (change)="modified.emit()" />
                </div>
                <div class="form-group">
                  <label class="form-label" [for]="'fc' + i">Code<span class="required">*</span></label>
                  <input [id]="'fc' + i" class="form-control font-mono" [(ngModel)]="field.fieldCode" (change)="modified.emit()" />
                </div>
                <div class="form-group">
                  <label class="form-label" [for]="'ft' + i">Type</label>
                  <select [id]="'ft' + i" class="form-control form-select" [(ngModel)]="field.fieldType" (change)="modified.emit()">
                    @for (t of fieldTypes; track t) {
                      <option [value]="t">{{ t | label }}</option>
                    }
                  </select>
                </div>
                <label class="check"><input type="checkbox" [(ngModel)]="field.required" (change)="modified.emit()" /> Required</label>
                <label class="check"><input type="checkbox" [(ngModel)]="field.readOnly" (change)="modified.emit()" /> Read only</label>
                <div class="form-group">
                  <label class="form-label" [for]="'fmin' + i">Shortest length</label>
                  <input #min [id]="'fmin' + i" type="number" min="0" class="form-control" [value]="field.validation?.minLength ?? ''" (change)="setRule(field, { minLength: num(min.value) })" />
                </div>
                <div class="form-group">
                  <label class="form-label" [for]="'fmax' + i">Longest length</label>
                  <input #max [id]="'fmax' + i" type="number" min="0" class="form-control" [value]="field.validation?.maxLength ?? ''" (change)="setRule(field, { maxLength: num(max.value) })" />
                </div>
                <div class="form-group">
                  <label class="form-label" [for]="'fp' + i">Must match pattern</label>
                  <input #pattern [id]="'fp' + i" class="form-control font-mono" placeholder="^[A-Z]{{ '{' }}5{{ '}' }}$" [value]="field.validation?.pattern ?? ''" (change)="setRule(field, { pattern: pattern.value || undefined })" />
                </div>
                <div class="form-group">
                  <label class="form-label" [for]="'fe' + i">Message when it does not match</label>
                  <input #message [id]="'fe' + i" class="form-control" [value]="field.validation?.customErrorMessage ?? ''" (change)="setRule(field, { customErrorMessage: message.value || undefined })" />
                </div>
                @if (!readOnly()) {
                  <div><button type="button" class="btn btn-danger btn-sm" (click)="removeAt(s.fields, i)">Remove field</button></div>
                }
              </div>
            </details>
          }
          @if (!readOnly()) {
            <button type="button" class="btn btn-secondary btn-sm add" (click)="addField()"><app-icon name="plus" /> Add field</button>
          }
        </details>

        <details>
          <summary><app-icon name="chevron-right" /> Buttons <span class="count">{{ s.actions?.length || 'None' }}</span></summary>
          @for (action of s.actions ?? []; track action; let i = $index) {
            <details [open]="action === added">
              <summary><app-icon name="chevron-right" /> <span class="label">{{ action.actionName || action.actionCode }}</span></summary>
              <div class="fields">
                <div class="form-group">
                  <label class="form-label" [for]="'an' + i">Label<span class="required">*</span></label>
                  <input [id]="'an' + i" class="form-control" [(ngModel)]="action.actionName" (change)="modified.emit()" />
                </div>
                <div class="form-group">
                  <label class="form-label" [for]="'ac' + i">Action code<span class="required">*</span></label>
                  <input [id]="'ac' + i" class="form-control font-mono" [(ngModel)]="action.actionCode" (change)="modified.emit()" />
                </div>
                <div class="form-group">
                  <label class="form-label" [for]="'at' + i">Style</label>
                  <select [id]="'at' + i" class="form-control form-select" [(ngModel)]="action.actionType" (change)="modified.emit()">
                    <option value="PRIMARY">Primary</option>
                    <option value="SECONDARY">Secondary</option>
                    <option value="DANGER">Danger</option>
                    <option value="DEFAULT">Default</option>
                  </select>
                </div>
                <label class="check"><input type="checkbox" [(ngModel)]="action.requiresConfirmation" (change)="modified.emit()" /> Ask to confirm first</label>
                @if (action.requiresConfirmation) {
                  <div class="form-group">
                    <label class="form-label" [for]="'am' + i">Question to ask</label>
                    <input [id]="'am' + i" class="form-control" [(ngModel)]="action.confirmationMessage" (change)="modified.emit()" />
                  </div>
                }
                @if (!readOnly()) {
                  <div><button type="button" class="btn btn-danger btn-sm" (click)="removeAt(s.actions, i)">Remove button</button></div>
                }
              </div>
            </details>
          }
          @if (!readOnly()) {
            <button type="button" class="btn btn-secondary btn-sm add" (click)="addAction()"><app-icon name="plus" /> Add button</button>
          }
        </details>
      }

      @if (hasForm() || s.stateType === 'SYSTEM_TASK' || s.stateType === 'DECISION') {
        <details>
          <summary><app-icon name="chevron-right" /> Checks before leaving <span class="count">{{ s.validationRules?.length || 'None' }}</span></summary>
          @for (rule of s.validationRules ?? []; track rule; let i = $index) {
            <details [open]="rule === added">
              <summary><app-icon name="chevron-right" /> <span class="label">{{ rule.ruleCode | label }}</span></summary>
              <div class="fields">
                <div class="form-group">
                  <label class="form-label" [for]="'vc' + i">Code<span class="required">*</span></label>
                  <input [id]="'vc' + i" class="form-control font-mono" [(ngModel)]="rule.ruleCode" (change)="modified.emit()" />
                </div>
                <div class="form-group">
                  <label class="form-label" [for]="'ve' + i">Expression that must be true</label>
                  <textarea [id]="'ve' + i" class="form-control font-mono" rows="2" [(ngModel)]="rule.expression" (change)="modified.emit()"></textarea>
                </div>
                <div class="form-group">
                  <label class="form-label" [for]="'vm' + i">Error message</label>
                  <input [id]="'vm' + i" class="form-control" [(ngModel)]="rule.errorMessage" (change)="modified.emit()" />
                </div>
                @if (!readOnly()) {
                  <div><button type="button" class="btn btn-danger btn-sm" (click)="removeAt(s.validationRules, i)">Remove check</button></div>
                }
              </div>
            </details>
          }
          @if (!readOnly()) {
            <button type="button" class="btn btn-secondary btn-sm add" (click)="addRule()"><app-icon name="plus" /> Add check</button>
          }
        </details>
      }

      @if (!isTerminal()) {
        <details>
          <summary><app-icon name="chevron-right" /> Goes to <span class="count">{{ s.transitions?.length || 'Nowhere' }}</span></summary>
          @for (t of s.transitions ?? []; track t) {
            <!-- A link, so it still works while the fields are disabled -->
            <a class="link" tabindex="0" role="button" (click)="selectTransition.emit(t)" (keydown.enter)="selectTransition.emit(t)">
              <span class="label">{{ nameOf(t.toState) }}</span>
              <span class="count">{{ t.actionCode === '*' ? 'Automatic' : (t.actionCode | label) }}</span>
            </a>
          }
          @if (!readOnly() && unconnected().length) {
            <div class="fields">
              <div class="form-group">
                <label class="form-label" for="s-connect">Connect to</label>
                <select #target id="s-connect" class="form-control form-select" (change)="connectTo(target)">
                  <option value="">Choose a state</option>
                  @for (other of unconnected(); track other.stateCode) {
                    <option [value]="other.stateCode">{{ other.stateName }}</option>
                  }
                </select>
              </div>
            </div>
          }
        </details>
      }

      <details>
        <summary><app-icon name="chevron-right" /> Assignment and category</summary>
        <div class="fields">
          <div class="form-group">
            <label class="form-label" for="s-role">Assigned role</label>
            <input id="s-role" class="form-control font-mono" placeholder="ROLE_COMPLIANCE" [(ngModel)]="s.assigneeRole" (change)="modified.emit()" />
          </div>
          <div class="form-group">
            <label class="form-label" for="s-category">Category</label>
            <input id="s-category" class="form-control" [(ngModel)]="s.category" (change)="modified.emit()" />
          </div>
        </div>
      </details>
    </fieldset>

    @if (!readOnly()) {
      <div class="foot">
        <button type="button" class="btn btn-secondary btn-sm" (click)="duplicate.emit(s)"><app-icon name="copy" /> Duplicate</button>
        <button type="button" class="btn btn-danger btn-sm" (click)="remove.emit(s)"><app-icon name="trash" /> Delete</button>
      </div>
    }
  `,
  styles: [INSPECTOR_STYLES],
})
export class StateConfigurationComponent {
  readonly state = input.required<StateConfig>();
  readonly workflowConfig = input<WorkflowConfig | null>(null);
  readonly readOnly = input(false);

  readonly modified = output<void>();
  readonly rename = output<{ state: StateConfig; code: string }>();
  readonly connect = output<{ from: StateConfig; to: StateConfig }>();
  readonly selectTransition = output<TransitionConfig>();
  readonly duplicate = output<StateConfig>();
  readonly remove = output<StateConfig>();
  readonly closePanel = output<void>();

  readonly types = (Object.keys(STATE_TYPES) as StateType[]).map(type => ({ type, label: STATE_TYPES[type].label }));
  readonly fieldTypes = FIELD_TYPES;
  readonly failures: { key: keyof FailurePolicyConfig; label: string }[] = [
    { key: 'businessFailure', label: 'If the service says no' },
    { key: 'technicalFailure', label: 'If the service cannot be reached' },
    { key: 'retryExhausted', label: 'If every retry fails' },
  ];

  readonly codeError = linkedSignal<StateConfig, string>({ source: this.state, computation: () => '' });
  readonly payloadError = linkedSignal<StateConfig, string>({ source: this.state, computation: () => '' });
  /** The entry just added, so it opens ready to fill in. */
  added: unknown = null;

  readonly otherStates = computed(() => (this.workflowConfig()?.states ?? []).filter(o => o !== this.state()));

  info() {
    return stateTypeInfo(this.state().stateType);
  }

  hasForm(): boolean {
    return this.state().stateType === 'INPUT' || this.state().stateType === 'HUMAN_REVIEW';
  }

  isTerminal(): boolean {
    return this.state().stateType.startsWith('TERMINAL');
  }

  services(): string[] {
    const current = this.state().execution?.serviceCode;
    return current && !SERVICES.includes(current) ? [current, ...SERVICES] : SERVICES;
  }

  unconnected(): StateConfig[] {
    return this.otherStates().filter(o => !(this.state().transitions ?? []).some(t => t.toState === o.stateCode));
  }

  nameOf(code: string): string {
    return this.workflowConfig()?.states.find(o => o.stateCode === code)?.stateName || code;
  }

  num(value: string): number | undefined {
    return value === '' ? undefined : Number(value);
  }

  changeCode(box: HTMLInputElement): void {
    const code = box.value.trim().toUpperCase().replace(/\s+/g, '_');
    if (!code) {
      this.codeError.set('Enter a code.');
    } else if (this.otherStates().some(o => o.stateCode.toUpperCase() === code)) {
      this.codeError.set(`Another state already uses ${code}.`);
    } else {
      this.codeError.set('');
      box.value = code;
      this.rename.emit({ state: this.state(), code });
    }
  }

  connectTo(box: HTMLSelectElement): void {
    const to = this.otherStates().find(o => o.stateCode === box.value);
    box.value = '';
    if (to) this.connect.emit({ from: this.state(), to });
  }

  setExecution(change: Partial<ExecutionConfig>): void {
    const state = this.state();
    state.execution = { httpMethod: 'POST', handlerType: 'REST', ...state.execution, ...change };
    this.modified.emit();
  }

  payloadText(): string {
    const payload = this.state().execution?.payloadTemplate;
    return payload ? JSON.stringify(payload, null, 2) : '';
  }

  setPayload(text: string): void {
    try {
      const payloadTemplate = text.trim() ? JSON.parse(text) : undefined;
      if (payloadTemplate !== undefined && (payloadTemplate === null || typeof payloadTemplate !== 'object' || Array.isArray(payloadTemplate))) {
        throw new Error();
      }
      this.payloadError.set('');
      this.setExecution({ payloadTemplate });
    } catch {
      this.payloadError.set('Not saved: write a JSON object, such as {"referenceId": "..."}.');
    }
  }

  retries(): boolean {
    const policy = this.state().retryPolicy;
    return !!policy && policy.enabled !== false;
  }

  setRetries(enabled: boolean): void {
    this.setRetry({ enabled });
  }

  setRetry(change: Partial<RetryPolicyConfig>): void {
    const state = this.state();
    state.retryPolicy = {
      maxAttempts: 3,
      initialIntervalMs: 1000,
      multiplier: 2,
      maxIntervalMs: 10000,
      ...state.retryPolicy,
      ...change,
    };
    this.modified.emit();
  }

  setRetryCodes(text: string): void {
    this.setRetry({ retryableErrorCodes: text.split(',').map(c => c.trim()).filter(Boolean) });
  }

  setFailure(key: keyof FailurePolicyConfig, value: string): void {
    this.state().failurePolicy = { ...this.state().failurePolicy, [key]: value || undefined };
    this.modified.emit();
  }

  setRule(field: FieldConfig, change: Partial<FieldValidationConfig>): void {
    field.validation = { ...field.validation, ...change };
    this.modified.emit();
  }

  addField(): void {
    const fields = (this.state().fields ??= []);
    const n = this.nextNumber(fields.map(f => f.fieldCode), 'field_');
    this.add(fields, { fieldCode: `field_${n}`, fieldName: `Field ${n}`, fieldType: 'TEXT', required: false });
  }

  addAction(): void {
    const actions = (this.state().actions ??= []);
    const n = this.nextNumber(actions.map(a => a.actionCode), 'ACTION_');
    this.add(actions, { actionCode: `ACTION_${n}`, actionName: `Action ${n}`, actionType: 'PRIMARY' });
  }

  addRule(): void {
    const rules = (this.state().validationRules ??= []);
    const n = this.nextNumber(rules.map(r => r.ruleCode), 'RULE_');
    this.add(rules, { ruleCode: `RULE_${n}`, expression: `#data['field'] != null`, errorMessage: '' });
  }

  removeAt(list: unknown[] | undefined, index: number): void {
    list?.splice(index, 1);
    this.modified.emit();
  }

  private add<T>(list: T[], item: T): void {
    list.push(item);
    this.added = item;
    this.modified.emit();
  }

  private nextNumber(codes: string[], prefix: string): number {
    let n = codes.length + 1;
    while (codes.includes(`${prefix}${n}`)) n++;
    return n;
  }
}
