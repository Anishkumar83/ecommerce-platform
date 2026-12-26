import { DatePipe, JsonPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';
import { BreadcrumbItem, PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import {
  FieldConfig,
  WorkflowDefinitionDetail,
  WorkflowInstanceAudit,
  WorkflowInstanceDetail,
} from '../models/workflow.models';
import { WorkflowService } from '../services/workflow.service';
import { WorkflowRuntimeFormComponent } from '../workflow-runtime-form/workflow-runtime-form.component';
import { statusTone } from './status-tone';
import { TimelineItem, WorkflowTimelineComponent } from './workflow-timeline.component';

/** The service returns at most this many recent events with an instance. */
const HISTORY_LIMIT = 20;

@Component({
  selector: 'app-workflow-instance-detail',
  standalone: true,
  imports: [
    DatePipe,
    JsonPipe,
    PageHeaderComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    LabelPipe,
    WorkflowRuntimeFormComponent,
    WorkflowTimelineComponent,
  ],
  template: `
    <div class="page">
      <app-page-header [title]="title()" [subtitle]="reference()" [breadcrumbs]="breadcrumbs()">
        @if (detail(); as run) {
          <app-status-badge meta [status]="tone(run.statusCode)" [customLabel]="run.statusCode | label" />
        }
      </app-page-header>

      @if (detail(); as run) {
        <section class="panel panel-body">
          <dl class="facts">
            <div><dt>Current step</dt><dd>{{ stateName(run.currentState) }}</dd></div>
            <div><dt>For</dt><dd>{{ run.businessReferenceId }} ({{ run.businessType | label }})</dd></div>
            <div><dt>Workflow version</dt><dd>{{ run.workflowVersion }}</dd></div>
            <div><dt>Started</dt><dd>{{ run.startedAt | date: 'd MMM y, HH:mm' }} by {{ run.startedBy | label }}</dd></div>
            <div>
              @if (run.completedAt) {
                <dt>Ended</dt><dd>{{ run.completedAt | date: 'd MMM y, HH:mm' }}</dd>
              } @else {
                <dt>Last activity</dt><dd>{{ run.lastActivityAt | date: 'd MMM y, HH:mm' }}</dd>
              }
            </div>
          </dl>
        </section>

        <div class="split">
          <div class="stack">
            @if (canRetry(run)) {
              <div class="notice notice-danger retry" role="status">
                <span>{{ stateName(run.currentState) }} failed. Fix the cause, then run the step again.</span>
                <button type="button" class="btn btn-secondary btn-sm" [disabled]="retrying()" (click)="retry()">
                  @if (retrying()) {
                    <span class="spinner"></span>
                  }
                  Retry step
                </button>
              </div>
            }
            @if (isOpen(run)) {
              <app-workflow-runtime-form
                [instanceReferenceId]="run.referenceId"
                [hideTechnicalBadges]="true"
                (actionCompleted)="onAction($event)"
                (draftSaved)="onDraftSaved($event)"
                (resumed)="onResumed($event)"
              />
            }

            <section class="panel">
              <div class="panel-head"><h2 class="h3">Collected data</h2></div>
              <div class="panel-body">
                @if (facts().length) {
                  <dl class="facts">
                    @for (fact of facts(); track fact.label) {
                      <div><dt>{{ fact.label }}</dt><dd>{{ fact.value }}</dd></div>
                    }
                  </dl>
                } @else {
                  <p class="text-muted">Nothing has been filled in yet.</p>
                }
              </div>
              @if (hasOtherData()) {
                <details class="panel-foot">
                  <summary>Data from system steps</summary>
                  <pre class="font-mono" tabindex="0">{{ otherData() | json }}</pre>
                </details>
              }
            </section>
          </div>

          <section class="panel">
            <div class="panel-head"><h2 class="h3">History</h2></div>
            <div class="panel-body">
              <app-workflow-timeline [items]="timeline()" />
            </div>
            @if ((run.recentAudit?.length ?? 0) >= historyLimit) {
              <div class="panel-foot caption">Showing the latest {{ historyLimit }} events.</div>
            }
          </section>
        </div>
      } @else if (error()) {
        <div class="notice notice-danger retry" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load(reference())">Try again</button>
        </div>
      } @else {
        <section class="panel panel-body"><app-skeleton [lines]="4" height="1.5rem" gap="16px" /></section>
      }
    </div>
  `,
  styles: [
    `
      .retry { align-items: center; justify-content: space-between; flex-wrap: wrap; }
      summary { cursor: pointer; color: var(--color-primary); font-weight: 550; }
      pre { max-height: 360px; margin: var(--space-3) 0 0; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
    `,
  ],
})
export class WorkflowInstanceDetailComponent {
  private readonly workflowService = inject(WorkflowService);
  private readonly notifications = inject(NotificationService);
  private readonly label = new LabelPipe();

  readonly reference = input.required<string>();
  /** Path of the list this page was opened from. */
  readonly listUrl = input.required<string>();

  readonly detail = signal<WorkflowInstanceDetail | null>(null);
  readonly definition = signal<WorkflowDefinitionDetail | null>(null);
  readonly error = signal<string>('');
  readonly retrying = signal<boolean>(false);

  readonly tone = statusTone;
  readonly historyLimit = HISTORY_LIMIT;

  readonly title = computed(() => {
    const run = this.detail();
    return this.definition()?.workflowName ?? (run ? this.label.transform(run.workflowCode) : 'Workflow run');
  });
  readonly breadcrumbs = computed<BreadcrumbItem[]>(() => [
    { label: 'Workflow runs', url: this.listUrl() },
    { label: this.detail()?.businessReferenceId ?? this.reference() },
  ]);

  /** Every form field of the workflow, in the order a person meets them. */
  private readonly formFields = computed<FieldConfig[]>(() => {
    const states = this.definition()?.configuration?.states ?? [];
    const current = this.detail()?.currentStateConfig;
    return (states.length ? states : current ? [current] : []).flatMap((s) => s.fields ?? []);
  });

  readonly facts = computed(() => {
    const data = this.detail()?.accumulatedData ?? {};
    const seen = new Set<string>();
    return this.formFields()
      .filter((f) => data[f.fieldCode] !== undefined && data[f.fieldCode] !== null && data[f.fieldCode] !== '')
      .filter((f) => !seen.has(f.fieldCode) && !!seen.add(f.fieldCode))
      .map((f) => ({ label: f.fieldName, value: this.display(f, data[f.fieldCode]) }));
  });

  readonly otherData = computed(() => {
    const known = new Set(this.formFields().map((f) => f.fieldCode));
    return Object.fromEntries(
      Object.entries(this.detail()?.accumulatedData ?? {}).filter(([code]) => !known.has(code)),
    );
  });
  readonly hasOtherData = computed(() => Object.keys(this.otherData()).length > 0);

  // "Started" events repeat what the outcome right after them says.
  readonly timeline = computed<TimelineItem[]>(() =>
    (this.detail()?.recentAudit ?? [])
      .filter((a) => !a.eventCode.endsWith('_STARTED') || a.eventCode === 'WORKFLOW_STARTED')
      .map((a) => this.toTimelineItem(a)),
  );

  constructor() {
    effect(() => {
      const reference = this.reference();
      untracked(() => this.load(reference));
    });
  }

  load(reference: string): void {
    this.detail.set(null);
    this.error.set('');
    this.workflowService.getInstance({ referenceId: reference }).subscribe({
      next: (run) => {
        this.detail.set(run);
        this.loadDefinition(run);
      },
      error: (err) => this.error.set(err?.error?.message || 'This run could not be loaded.'),
    });
  }

  stateName(code: string | null | undefined): string {
    const state = this.definition()?.configuration?.states?.find((s) => s.stateCode === code);
    return state?.stateName ?? this.label.transform(code);
  }

  isOpen(run: WorkflowInstanceDetail): boolean {
    return run.statusCode === 'IN_PROGRESS' || run.statusCode === 'PAUSED';
  }

  /** Only a failed system step can be run again. A rejected run has simply ended. */
  canRetry(run: WorkflowInstanceDetail): boolean {
    return run.statusCode === 'FAILED' && run.currentStateConfig?.stateType === 'SYSTEM_TASK';
  }

  onAction(run: WorkflowInstanceDetail): void {
    this.detail.set(run);
    this.notifications.success(`The run is now at ${this.stateName(run.currentState)}.`, 'Step completed');
  }

  onDraftSaved(run: WorkflowInstanceDetail): void {
    this.detail.set(run);
    this.notifications.success('The run is paused until you resume it or continue.', 'Progress saved');
  }

  onResumed(run: WorkflowInstanceDetail): void {
    this.detail.set(run);
    this.notifications.success('The run is in progress again.', 'Run resumed');
  }

  retry(): void {
    this.retrying.set(true);
    this.workflowService.retryTask({ instanceReferenceId: this.reference(), actor: 'ADMIN' }).subscribe({
      next: (run) => {
        this.retrying.set(false);
        this.detail.set(run);
        if (run.statusCode === 'FAILED') {
          this.notifications.error('The step failed again. See the history for the reason.', 'Step failed');
        } else {
          this.notifications.success(`The run is now at ${this.stateName(run.currentState)}.`, 'Step retried');
        }
      },
      error: (err) => {
        this.retrying.set(false);
        this.notifications.error(err?.error?.message || 'The step could not be retried.');
      },
    });
  }

  /** Supplies step and field names. Without it the page falls back to readable codes. */
  private loadDefinition(run: WorkflowInstanceDetail): void {
    this.workflowService
      .getDefinition({ workflowCode: run.workflowCode, version: run.workflowVersion })
      .subscribe({ next: (def) => this.definition.set(def), error: () => this.definition.set(null) });
  }

  private display(field: FieldConfig, value: any): string {
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'object') return JSON.stringify(value);
    return field.options?.find((o) => o.value === value)?.label ?? String(value);
  }

  private toTimelineItem(a: WorkflowInstanceAudit): TimelineItem {
    const state = this.stateName(a.stateCode);
    const by = `by ${this.label.transform(a.performedBy)}`;
    const item = { time: a.createdAt, error: a.errorMessage || undefined };
    switch (a.eventCode) {
      case 'WORKFLOW_STARTED':
        return { ...item, title: 'Run started', detail: `B${by.slice(1)}` };
      case 'STATE_TRANSITION':
        return { ...item, title: this.stateName(a.toState), detail: `From ${this.stateName(a.fromState)}, ${by}` };
      case 'DRAFT_SAVED':
        return { ...item, title: 'Progress saved', detail: `At ${state}, ${by}` };
      case 'WORKFLOW_RESUMED':
        return { ...item, title: 'Run resumed', detail: `At ${state}, ${by}` };
      case 'SYSTEM_TASK_SUCCEEDED':
        return { ...item, title: `${state} finished`, detail: `Took ${a.durationMs ?? 0} ms`, tone: 'success' };
      case 'SYSTEM_TASK_ATTEMPT_FAILED':
        return { ...item, title: `${state} failed`, detail: `Attempt ${a.attemptNumber}`, tone: 'danger' };
      case 'SYSTEM_TASK_RETRY_SCHEDULED':
        return { ...item, title: 'Retry scheduled', detail: `After attempt ${a.attemptNumber}` };
      case 'SYSTEM_TASK_RETRIES_EXHAUSTED':
        return { ...item, title: 'No retries left', detail: state, tone: 'danger' };
      case 'WORKFLOW_FAILURE_ROUTED':
        return { ...item, title: this.stateName(a.toState), detail: `Sent here because ${state} failed`, tone: 'danger' };
      case 'WORKFLOW_INSTANCE_FAILED':
        return { ...item, title: 'Run failed', detail: `At ${state}`, tone: 'danger' };
      case 'WORKFLOW_CANCELLED':
        return { ...item, title: 'Run cancelled', detail: `B${by.slice(1)}`, tone: 'danger' };
      default:
        return { ...item, title: this.label.transform(a.eventCode), detail: `At ${state}, ${by}` };
    }
  }
}
