import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../../../../../shared/components/icon/icon.component';
import { ConditionConfig, TransitionConfig, WorkflowConfig } from '../../../models/workflow.models';
import { INSPECTOR_STYLES } from '../inspector.styles';

type ConditionType = ConditionConfig['conditionType'];

/** The engine compares with `operator`, so each comparison type has to store one. */
const OPERATORS: Partial<Record<ConditionType, string>> = {
  EQUALS: '==',
  NOT_EQUALS: '!=',
  GREATER_THAN: '>',
  LESS_THAN: '<',
  CONTAINS: 'CONTAINS',
};

@Component({
  selector: 'app-transition-configuration',
  standalone: true,
  imports: [FormsModule, IconComponent],
  template: `
    <div class="head">
      <div>
        <p class="kind"><app-icon name="arrow-right" [size]="14" /> Transition</p>
        <h2>{{ stateName(transition().fromState) }} to {{ stateName(transition().toState) }}</h2>
        <span class="ref">{{ transition().fromState }} → {{ transition().toState }}</span>
      </div>
      <button type="button" class="btn-icon" (click)="closePanel.emit()" aria-label="Close"><app-icon name="x" /></button>
    </div>

    <fieldset class="body" [disabled]="readOnly()">
      <div class="fields">
        <div class="form-group">
          <label class="form-label" for="t-to">Goes to<span class="required">*</span></label>
          <select id="t-to" class="form-control form-select" [(ngModel)]="transition().toState" (change)="modified.emit()">
            @for (s of workflowConfig()?.states ?? []; track s.stateCode) {
              <option [value]="s.stateCode">{{ s.stateName }}</option>
            }
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="t-action">Action code<span class="required">*</span></label>
          <input id="t-action" class="form-control font-mono" list="t-actions" [(ngModel)]="transition().actionCode" (change)="modified.emit()" />
          <datalist id="t-actions">
            <option value="*"></option>
            @for (a of source()?.actions ?? []; track a.actionCode) {
              <option [value]="a.actionCode">{{ a.actionName }}</option>
            }
          </datalist>
          <span class="form-hint">The button that triggers this. Use * to move on automatically.</span>
        </div>
        <div class="form-group">
          <label class="form-label" for="t-when">Only when</label>
          <select id="t-when" class="form-control form-select" [ngModel]="conditionType()" (ngModelChange)="setType($event)">
            <option value="ALWAYS_TRUE">Always</option>
            <option value="EQUALS">A field equals</option>
            <option value="NOT_EQUALS">A field does not equal</option>
            <option value="GREATER_THAN">A number is greater than</option>
            <option value="LESS_THAN">A number is less than</option>
            <option value="CONTAINS">A text contains</option>
            <option value="EXPRESSION">An expression is true</option>
          </select>
        </div>
        @if (conditionType() === 'EXPRESSION') {
          <div class="form-group">
            <label class="form-label" for="t-expr">Expression<span class="required">*</span></label>
            <textarea #expr id="t-expr" class="form-control font-mono" rows="3" [value]="transition().condition?.expression ?? ''" (change)="setCondition({ expression: expr.value })"></textarea>
            <span class="form-hint">Example: <code class="font-mono">#data['amount'] > 1000</code></span>
          </div>
        } @else if (conditionType() !== 'ALWAYS_TRUE') {
          <div class="form-group">
            <label class="form-label" for="t-field">Field code<span class="required">*</span></label>
            <input #field id="t-field" class="form-control font-mono" [value]="transition().condition?.field ?? ''" (change)="setCondition({ field: field.value.trim() })" />
          </div>
          <div class="form-group">
            <label class="form-label" for="t-value">Value<span class="required">*</span></label>
            <input #val id="t-value" class="form-control" [type]="isNumeric() ? 'number' : 'text'" [value]="transition().condition?.value ?? ''" (change)="setValue(val.value)" />
          </div>
        }
      </div>

      <details>
        <summary><app-icon name="chevron-right" /> More settings</summary>
        <div class="fields">
          <div class="form-group">
            <label class="form-label" for="t-priority">Priority</label>
            <input id="t-priority" type="number" class="form-control" [(ngModel)]="transition().priority" (change)="modified.emit()" />
            <span class="form-hint">Lower numbers are checked first.</span>
          </div>
          <div class="form-group">
            <label class="form-label" for="t-desc">Description</label>
            <input id="t-desc" class="form-control" [(ngModel)]="transition().description" (change)="modified.emit()" />
          </div>
          <div class="form-group">
            <label class="form-label" for="t-code">Transition code<span class="required">*</span></label>
            <input id="t-code" class="form-control font-mono" [(ngModel)]="transition().transitionCode" (change)="modified.emit()" />
          </div>
        </div>
      </details>
    </fieldset>

    @if (!readOnly()) {
      <div class="foot">
        <button type="button" class="btn btn-danger btn-sm" (click)="deleteTransition.emit(transition())"><app-icon name="trash" /> Delete</button>
      </div>
    }
  `,
  styles: [INSPECTOR_STYLES],
})
export class TransitionConfigurationComponent {
  readonly transition = input.required<TransitionConfig>();
  readonly workflowConfig = input<WorkflowConfig | null>(null);
  readonly readOnly = input(false);

  readonly modified = output<void>();
  readonly deleteTransition = output<TransitionConfig>();
  readonly closePanel = output<void>();

  readonly source = computed(() => this.workflowConfig()?.states.find(s => s.stateCode === this.transition().fromState));

  stateName(code: string): string {
    return this.workflowConfig()?.states.find(s => s.stateCode === code)?.stateName || code;
  }

  conditionType(): ConditionType {
    return this.transition().condition?.conditionType ?? 'ALWAYS_TRUE';
  }

  isNumeric(): boolean {
    return ['GREATER_THAN', 'LESS_THAN'].includes(this.conditionType());
  }

  setType(conditionType: ConditionType): void {
    // A leftover expression would win over the comparison in the engine, so start clean.
    const { field, value } = this.transition().condition ?? {};
    const operator = OPERATORS[conditionType];
    this.transition().condition = operator ? { conditionType, operator, field, value } : { conditionType };
    if (operator && this.isNumeric() && value !== undefined) this.transition().condition!.value = this.toNumber(value);
    this.modified.emit();
  }

  setCondition(change: Partial<ConditionConfig>): void {
    this.transition().condition = {
      ...this.transition().condition,
      conditionType: this.conditionType(),
      operator: OPERATORS[this.conditionType()] ?? this.transition().condition?.operator,
      ...change,
    };
    this.modified.emit();
  }

  setValue(value: string): void {
    this.setCondition({ value: this.isNumeric() ? this.toNumber(value) : value });
  }

  private toNumber(value: unknown): number | undefined {
    return value === '' || value == null || isNaN(Number(value)) ? undefined : Number(value);
  }
}
