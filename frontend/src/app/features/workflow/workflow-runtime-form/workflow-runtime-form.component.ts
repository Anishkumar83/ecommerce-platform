import { Component, EventEmitter, Input, OnInit, Output, inject, signal, viewChild } from '@angular/core';
import { LowerCasePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { ActionConfig, FieldConfig, WorkflowInstanceDetail } from '../models/workflow.models';
import { WorkflowService } from '../services/workflow.service';
import { statusTone } from '../workflow-instances/status-tone';
import { WorkflowFieldsComponent } from './workflow-fields.component';

/** The current step of a workflow run: its fields and the actions it allows. */
@Component({
  selector: 'app-workflow-runtime-form',
  standalone: true,
  imports: [
    LowerCasePipe,
    FormsModule,
    ConfirmDialogComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    LabelPipe,
    WorkflowFieldsComponent,
  ],
  template: `
    <section class="panel">
      @if (instance(); as inst) {
        <header class="panel-head">
          <div>
            <h2 class="h3">{{ inst.currentStateConfig?.stateName || (inst.currentState | label) }}</h2>
            @if (stepPrefix) {
              <span class="cell-sub">{{ stepPrefix }}</span>
            }
          </div>
          @if (!hideTechnicalBadges) {
            <app-status-badge [status]="tone(inst.statusCode)" [customLabel]="inst.statusCode | label" />
          }
        </header>

        <form novalidate (submit)="$event.preventDefault()">
          <div class="panel-body fields">
            @if (inst.currentStateConfig?.description; as description) {
              <p>{{ description }}</p>
            }
            @if (errorMessage()) {
              <div class="notice notice-danger" role="alert">{{ errorMessage() }}</div>
            }
            @if (!isOpen(inst)) {
              <p>This run is {{ inst.statusCode | label | lowercase }}. There is nothing left to fill in.</p>
            } @else if (fields(inst).length) {
              <app-workflow-fields
                [fields]="fields(inst)"
                [data]="formData()"
                [errors]="fieldErrors()"
                (dataChange)="onDataChange($event)"
              />
            } @else if (inst.availableActions?.length) {
              <p>No details are needed for this step. Choose an action to continue.</p>
            } @else {
              <p>This step continues on its own. There is nothing to do here.</p>
            }
          </div>

          @if (isOpen(inst)) {
            <div class="form-actions">
              <button type="button" class="btn btn-ghost save" [disabled]="submitting()" (click)="saveDraft()">
                Save progress
              </button>
              @if (inst.statusCode === 'PAUSED') {
                <button type="button" class="btn btn-secondary" [disabled]="submitting()" (click)="resumeWorkflow()">
                  Resume run
                </button>
              }
              @for (action of orderedActions(inst); track action.actionCode) {
                <button
                  type="button"
                  [class]="'btn ' + buttonClass(action)"
                  [disabled]="submitting()"
                  (click)="submitAction(action)"
                >
                  @if (activeAction() === action.actionCode) {
                    <span class="spinner"></span>
                  }
                  {{ action.actionName }}
                </button>
              }
            </div>
          }
        </form>
      } @else {
        <div class="panel-body fields">
          @if (loading()) {
            <app-skeleton [lines]="4" height="1.5rem" gap="16px" />
          } @else if (errorMessage()) {
            <div class="notice notice-danger" role="alert">{{ errorMessage() }}</div>
            <div><button type="button" class="btn btn-secondary" (click)="load()">Try again</button></div>
          }
        </div>
      }
    </section>

    <app-confirm-dialog
      [isOpen]="!!confirming()"
      [title]="confirming()?.actionName ?? ''"
      [message]="confirming()?.confirmationMessage || 'Do you want to continue with this action?'"
      [confirmText]="confirming()?.actionName ?? 'Continue'"
      [isDanger]="confirming()?.actionType === 'DANGER'"
      (confirm)="runConfirmed()"
      (cancel)="confirming.set(null)"
    />
  `,
  styles: [
    `
      :host { display: block; }
      .panel { container-type: inline-size; }
      .fields { display: flex; flex-direction: column; gap: var(--space-5); }
      .form-actions { flex-wrap: wrap; padding-inline: var(--space-5); }
      .save { margin-right: auto; margin-left: -14px; }
      /* A drawer is already a surface */
      :host-context(.drawer-body) .panel { border: 0; background: none; }
      :host-context(.drawer-body) :is(.panel-head, .panel-body, .form-actions) { padding-inline: 0; }
    `,
  ],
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
  @Output() resumed = new EventEmitter<WorkflowInstanceDetail>();

  readonly instance = signal<WorkflowInstanceDetail | null>(null);
  readonly loading = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly activeAction = signal<string>('');
  readonly errorMessage = signal<string>('');
  readonly fieldErrors = signal<Record<string, string>>({});
  readonly formData = signal<Record<string, any>>({});
  readonly confirming = signal<ActionConfig | null>(null);

  readonly tone = statusTone;
  private readonly fieldsForm = viewChild(WorkflowFieldsComponent);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const request$ = this.instanceReferenceId
      ? this.workflowService.getInstance({ referenceId: this.instanceReferenceId })
      : this.workflowCode && this.businessReferenceId
        ? this.workflowService.findActiveInstance({
            workflowCode: this.workflowCode,
            businessReferenceId: this.businessReferenceId,
          })
        : null;
    if (!request$) return;

    this.loading.set(true);
    this.errorMessage.set('');
    request$.subscribe({
      next: (detail) => {
        this.loading.set(false);
        if (detail.currentState === 'START') {
          this.autoAdvanceStart(detail);
        } else {
          this.show(detail);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(this.messageOf(err, 'This step could not be loaded.'));
      },
    });
  }

  fields(inst: WorkflowInstanceDetail): FieldConfig[] {
    return inst.currentStateConfig?.fields ?? [];
  }

  isOpen(inst: WorkflowInstanceDetail): boolean {
    return inst.statusCode === 'IN_PROGRESS' || inst.statusCode === 'PAUSED';
  }

  /** The primary action goes last, next to the edge, as on every other form. */
  orderedActions(inst: WorkflowInstanceDetail): ActionConfig[] {
    const actions = inst.availableActions ?? [];
    const isPrimary = (a: ActionConfig) => this.buttonClass(a) === 'btn-primary';
    return [...actions.filter((a) => !isPrimary(a)), ...actions.filter(isPrimary)];
  }

  buttonClass(action: ActionConfig): string {
    switch (action.actionType) {
      case 'DANGER':
        return 'btn-danger';
      case 'SECONDARY':
      case 'DEFAULT':
        return 'btn-secondary';
      default:
        return 'btn-primary';
    }
  }

  onDataChange(data: Record<string, any>): void {
    const before = this.formData();
    // A server message stands until its field is edited.
    this.fieldErrors.update((errors) =>
      Object.fromEntries(Object.entries(errors).filter(([code]) => before[code] === data[code])),
    );
    this.setData(data);
  }

  resumeWorkflow(): void {
    if (!this.instanceReferenceId) return;
    this.begin();
    this.workflowService
      .resumeInstance({
        instanceReferenceId: this.instanceReferenceId,
        workflowCode: this.workflowCode || undefined,
        businessReferenceId: this.businessReferenceId || undefined,
        data: this.formData(),
        actor: 'USER',
      })
      .subscribe({
        next: (updated) => {
          this.finish();
          this.show(updated);
          this.resumed.emit(updated);
        },
        error: (err) => this.fail(err, 'The run could not be resumed.'),
      });
  }

  saveDraft(): void {
    if (!this.instanceReferenceId) return;
    this.begin();
    this.workflowService
      .saveDraft({ instanceReferenceId: this.instanceReferenceId, data: this.formData(), actor: 'USER' })
      .subscribe({
        next: (updated) => {
          this.finish();
          this.instance.set(updated);
          this.draftSaved.emit(updated);
        },
        error: (err) => this.fail(err, 'Your progress could not be saved.'),
      });
  }

  submitAction(action: ActionConfig): void {
    if (!this.instanceReferenceId) return;
    if (this.fieldsForm()?.validate() === false) return;
    if (action.requiresConfirmation) {
      this.confirming.set(action);
      return;
    }
    this.execute(action);
  }

  runConfirmed(): void {
    const action = this.confirming();
    this.confirming.set(null);
    if (action) this.execute(action);
  }

  private execute(action: ActionConfig): void {
    this.begin();
    this.activeAction.set(action.actionCode);
    this.workflowService
      .executeAction({
        instanceReferenceId: this.instanceReferenceId,
        actionCode: action.actionCode,
        data: this.formData(),
        actor: 'USER',
      })
      .subscribe({
        next: (updated) => {
          this.finish();
          this.show(updated);
          this.actionCompleted.emit(updated);
        },
        error: (err) => this.fail(err, `"${action.actionName}" did not go through.`),
      });
  }

  private autoAdvanceStart(detail: WorkflowInstanceDetail): void {
    this.loading.set(true);
    this.workflowService
      .executeAction({ instanceReferenceId: detail.referenceId, actionCode: '*', data: {}, actor: 'SYSTEM' })
      .subscribe({
        next: (updated) => {
          this.loading.set(false);
          this.show(updated);
          this.actionCompleted.emit(updated);
        },
        error: (err) => {
          this.loading.set(false);
          this.show(detail);
          this.errorMessage.set(this.messageOf(err, 'The run could not move past its start.'));
        },
      });
  }

  private show(detail: WorkflowInstanceDetail): void {
    this.instance.set(detail);
    this.instanceReferenceId = detail.referenceId;
    this.fieldsForm()?.reset();
    this.setData({ ...(detail.currentStateData ?? {}) });
  }

  private setData(data: Record<string, any>): void {
    this.formData.set(data);
    this.formDataChange.emit({ ...data });
  }

  private begin(): void {
    this.submitting.set(true);
    this.errorMessage.set('');
    this.fieldErrors.set({});
  }

  private finish(): void {
    this.submitting.set(false);
    this.activeAction.set('');
  }

  private fail(err: any, fallback: string): void {
    this.finish();
    this.showServerErrors(this.messageOf(err, fallback));
  }

  private messageOf(err: any, fallback: string): string {
    return err?.error?.message || fallback;
  }

  /**
   * The service answers "Form validation failed for state: Field 'Country' (country) is required; ...".
   * Each part that names a field goes under that field, and the rest stays above the form.
   */
  private showServerErrors(message: string): void {
    const prefix = /^Form validation failed[^:]*:\s*/;
    const inst = this.instance();
    if (!inst || !prefix.test(message)) {
      this.errorMessage.set(message);
      return;
    }
    const byField: Record<string, string> = {};
    const rest: string[] = [];
    for (const part of message.replace(prefix, '').split('; ')) {
      const field = this.fields(inst).find(
        (f) =>
          part.includes(`(${f.fieldCode})`) ||
          part.startsWith(`Field '${f.fieldName}'`) ||
          part === f.validation?.customErrorMessage,
      );
      if (field) {
        byField[field.fieldCode] = part.replace(/^Field '(.+?)'( \([^)]*\))?/, '$1') + '.';
      } else {
        rest.push(part);
      }
    }
    this.fieldErrors.set(byField);
    this.errorMessage.set(rest.join('; '));
  }
}
