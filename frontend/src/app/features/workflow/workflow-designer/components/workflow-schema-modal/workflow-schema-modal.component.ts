import { Component, input, output } from '@angular/core';
import { IconComponent } from '../../../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { LabelPipe } from '../../../../../shared/pipes/label.pipe';
import { StateConfig, WorkflowConfig } from '../../../models/workflow.models';
import { stateTypeInfo } from '../state-types';

@Component({
  selector: 'app-workflow-schema-modal',
  standalone: true,
  imports: [ModalComponent, IconComponent, LabelPipe],
  template: `
    <app-modal [isOpen]="true" title="Workflow outline" maxWidth="760px" (close)="close.emit()">
      <dl class="facts">
        <div><dt>Workflow</dt><dd>{{ workflowConfig()?.workflowName }}<span class="cell-sub ref">{{ workflowConfig()?.workflowCode }}</span></dd></div>
        <div><dt>Starts at</dt><dd>{{ nameOf(workflowConfig()?.initialState) }}</dd></div>
        <div><dt>Checks for the whole workflow</dt><dd>{{ workflowConfig()?.globalValidations?.length || 'None' }}</dd></div>
      </dl>
      <ol>
        @for (state of workflowConfig()?.states ?? []; track state) {
          @let info = typeInfo(state.stateType);
          <li>
            <app-icon [name]="info.icon" [style.color]="info.tone" />
            <div>
              <span class="cell-main">{{ state.stateName }}</span>
              <span class="cell-sub">{{ info.label }} · <span class="ref">{{ state.stateCode }}</span></span>
              @if (state.fields?.length) {
                <p>Collects {{ fieldNames(state) }}</p>
              }
              @if (state.execution?.serviceCode; as service) {
                <p>Calls {{ service | label }} <span class="ref">{{ state.execution?.endpoint }}</span></p>
              }
              @for (t of state.transitions ?? []; track t) {
                <p>{{ t.actionCode === '*' ? 'Then' : actionName(state, t.actionCode) + ':' }} goes to {{ nameOf(t.toState) }}</p>
              }
            </div>
          </li>
        }
      </ol>
    </app-modal>
  `,
  styles: [
    `
      ol { margin: var(--space-5) 0 0; padding: 0; list-style: none; }
      li { display: flex; gap: var(--space-3); padding: var(--space-3) 0; border-top: 1px solid var(--border-subtle); }
      li > div { min-width: 0; overflow-wrap: anywhere; }
      li app-icon { margin-top: 2px; }
      p { margin: var(--space-1) 0 0; font-size: var(--font-size-sm); color: var(--text-secondary); }
    `,
  ],
})
export class WorkflowSchemaModalComponent {
  private readonly labelPipe = new LabelPipe();
  readonly workflowConfig = input<WorkflowConfig | null>(null);
  readonly close = output<void>();
  readonly typeInfo = stateTypeInfo;

  nameOf(code?: string): string {
    return this.workflowConfig()?.states.find(s => s.stateCode === code)?.stateName || code || 'Not set';
  }

  fieldNames(state: StateConfig): string {
    return (state.fields ?? []).map(f => f.fieldName || f.fieldCode).join(', ');
  }

  actionName(state: StateConfig, code: string): string {
    return state.actions?.find(a => a.actionCode === code)?.actionName || this.labelPipe.transform(code);
  }
}
