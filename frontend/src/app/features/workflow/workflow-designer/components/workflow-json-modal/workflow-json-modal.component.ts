import { Component, inject, input, linkedSignal, output, signal } from '@angular/core';
import { NotificationService } from '../../../../../core/services/notification.service';
import { IconComponent } from '../../../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { WorkflowConfig } from '../../../models/workflow.models';

@Component({
  selector: 'app-workflow-json-modal',
  standalone: true,
  imports: [ModalComponent, IconComponent],
  template: `
    <app-modal [isOpen]="true" title="Workflow JSON" maxWidth="880px" (close)="close.emit()">
      <div class="form-group">
        <label class="form-label" for="wf-json">Definition of <span class="ref">{{ workflowConfig()?.workflowCode }}</span></label>
        <textarea
          #box
          id="wf-json"
          class="form-control font-mono"
          spellcheck="false"
          [class.is-invalid]="error()"
          [readOnly]="readOnly()"
          [value]="text()"
          (input)="text.set(box.value); error.set('')"
        ></textarea>
        @if (error()) {
          <span class="form-error">{{ error() }}</span>
        } @else if (!readOnly()) {
          <span class="form-hint">Edit here, paste a definition, or open a file, then apply it to the canvas.</span>
        }
      </div>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="copy()"><app-icon name="copy" /> Copy</button>
        <button type="button" class="btn btn-secondary" (click)="download.emit()"><app-icon name="exports" /> Download</button>
        @if (!readOnly()) {
          <input #file type="file" accept=".json,application/json" hidden (change)="read(file)" />
          <button type="button" class="btn btn-secondary" (click)="file.click()"><app-icon name="upload" /> Open file</button>
          <button type="button" class="btn btn-primary" (click)="submit()">Apply to canvas</button>
        }
      </ng-container>
    </app-modal>
  `,
  styles: [`textarea.form-control { font-family: var(--font-mono); height: 56vh; font-size: var(--font-size-xs); white-space: pre; resize: none; }`],
})
export class WorkflowJsonModalComponent {
  private readonly notifications = inject(NotificationService);

  readonly workflowConfig = input<WorkflowConfig | null>(null);
  readonly readOnly = input(false);
  readonly apply = output<WorkflowConfig>();
  readonly download = output<void>();
  readonly close = output<void>();

  readonly text = linkedSignal(() => JSON.stringify(this.workflowConfig(), null, 2) ?? '');
  readonly error = signal('');

  copy(): void {
    navigator.clipboard.writeText(this.text()).then(
      () => this.notifications.success('JSON copied'),
      () => this.notifications.error('The browser blocked copying. Select the text and copy it instead.'),
    );
  }

  async read(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.text.set(await file.text());
    this.error.set('');
  }

  submit(): void {
    let config: WorkflowConfig;
    try {
      config = JSON.parse(this.text());
    } catch (e) {
      this.error.set(`This is not valid JSON: ${(e as Error).message}`);
      return;
    }
    if (!Array.isArray(config?.states) || config.states.some(s => !s?.stateCode || !s.stateType)) {
      this.error.set('A workflow needs a "states" list in which every state has a stateCode and a stateType.');
      return;
    }
    if (config.states.some(s => s.transitions != null && !Array.isArray(s.transitions))) {
      this.error.set('"transitions" must be a list in every state.');
      return;
    }
    this.apply.emit(config);
  }
}
