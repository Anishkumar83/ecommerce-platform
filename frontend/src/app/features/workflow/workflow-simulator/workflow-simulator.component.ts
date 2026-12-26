import { JsonPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import {
  ActionConfig,
  FieldConfig,
  StateConfig,
  WorkflowConfig,
  WorkflowDefinitionSummary,
  WorkflowSimulationResult,
} from '../models/workflow.models';
import { WorkflowService } from '../services/workflow.service';
import { TimelineItem, WorkflowTimelineComponent } from '../workflow-instances/workflow-timeline.component';
import { WorkflowFieldsComponent } from '../workflow-runtime-form/workflow-fields.component';

interface TakenAction {
  actionCode: string;
  stepData: Record<string, any>;
}

/** Stops a sample run that keeps going round a loop. */
const MAX_SAMPLE_STEPS = 25;

@Component({
  selector: 'app-workflow-simulator',
  standalone: true,
  imports: [
    FormsModule,
    JsonPipe,
    PageHeaderComponent,
    StatusBadgeComponent,
    LabelPipe,
    WorkflowFieldsComponent,
    WorkflowTimelineComponent,
  ],
  template: `
    <div class="page">
      <app-page-header
        title="Workflow simulator"
        subtitle="Try a workflow step by step. Nothing is saved and no other system is called."
      >
        <button type="button" class="btn btn-secondary" [disabled]="!config() || busy()" (click)="restart()">
          Start over
        </button>
        <button type="button" class="btn btn-secondary" [disabled]="!config() || busy() || completed()" (click)="runWithSamples()">
          Finish with sample values
        </button>
      </app-page-header>

      <div class="columns">
        <section class="panel">
          <div class="panel-body fields">
            <div class="form-group">
              <label for="simWorkflow" class="form-label">Workflow</label>
              <select
                id="simWorkflow"
                class="form-control form-select"
                [ngModel]="selected()"
                (ngModelChange)="select($event)"
              >
                <option value="">Select a workflow</option>
                @for (def of definitions(); track def.referenceId) {
                  <option [value]="def.referenceId">
                    {{ def.workflowName }}, version {{ def.version }} ({{ def.statusCode | label }})
                  </option>
                }
              </select>
            </div>
            @if (error()) {
              <div class="notice notice-danger retry" role="alert">
                <span>{{ error() }}</span>
                @if (!config()) {
                  <button type="button" class="btn btn-secondary btn-sm" (click)="reload()">Try again</button>
                }
              </div>
            }
          </div>

          @if (completed()) {
            <div class="panel-body fields step">
              <div class="notice" [class.notice-success]="!rejected()" [class.notice-danger]="rejected()" role="status">
                {{ rejected() ? 'The run ended as rejected at' : 'The run finished at' }} {{ stateName(result()?.finalState) }}.
              </div>
            </div>
          } @else if (state(); as current) {
            <form novalidate (submit)="$event.preventDefault()">
              <div class="panel-body fields step">
                <div>
                  <h2 class="h3">{{ current.stateName }}</h2>
                  <span class="cell-sub">{{ current.stateType | label }} step</span>
                </div>
                @if (current.fields?.length) {
                  <app-workflow-fields
                    [fields]="current.fields!"
                    [data]="stepData()"
                    [checked]="false"
                    (dataChange)="stepData.set($event)"
                  />
                  <p class="form-hint">The simulator lets you continue without the required fields. A real run does not.</p>
                } @else {
                  <p>No details are needed for this step.</p>
                }
              </div>
              <div class="form-actions">
                @for (action of actions(); track action.actionCode) {
                  <button type="button" [class]="'btn ' + buttonClass(action)" [disabled]="busy()" (click)="take(action.actionCode)">
                    {{ action.actionName }}
                  </button>
                } @empty {
                  <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="take('*')">Continue</button>
                }
              </div>
            </form>
          }
        </section>

        <section class="panel">
          <div class="panel-head">
            <h2 class="h3">Path</h2>
            @if (result()) {
              <app-status-badge
                [status]="completed() ? (rejected() ? 'REJECTED' : 'ACTIVE') : 'PENDING'"
                [customLabel]="completed() ? (rejected() ? 'Rejected' : 'Completed') : 'In progress'"
              />
            }
          </div>
          <div class="panel-body">
            @if (path().length) {
              <app-workflow-timeline [items]="path()" />
            } @else {
              <p class="text-muted">{{ error() && config() ? 'This workflow has to be fixed in the designer before it can be simulated.' : 'Choose a workflow. Each step you take is listed here.' }}</p>
            }
          </div>
          @if (dataCount()) {
            <details class="panel-foot">
              <summary>Data collected so far</summary>
              <pre class="font-mono" tabindex="0">{{ result()?.accumulatedData | json }}</pre>
            </details>
          }
        </section>
      </div>
    </div>
  `,
  styles: [
    `
      .columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr)); gap: var(--space-6); align-items: start; }
      .panel { container-type: inline-size; }
      .fields { display: flex; flex-direction: column; gap: var(--space-5); }
      .step { border-top: 1px solid var(--border-subtle); }
      .form-actions { flex-wrap: wrap; padding-inline: var(--space-5); }
      .retry { align-items: center; justify-content: space-between; flex-wrap: wrap; }
      summary { cursor: pointer; color: var(--color-primary); font-weight: 550; }
      pre { max-height: 360px; margin: var(--space-3) 0 0; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
    `,
  ],
})
export class WorkflowSimulatorComponent {
  private readonly workflowService = inject(WorkflowService);
  private readonly label = new LabelPipe();

  // Bound from the query string by the router.
  /** Reference of one version of a workflow. */
  readonly definition = input<string>();
  /** Code of a workflow, meaning its newest active version. */
  readonly workflowCode = input<string>();

  readonly definitions = signal<WorkflowDefinitionSummary[]>([]);
  readonly selected = signal<string>('');
  readonly config = signal<WorkflowConfig | null>(null);
  readonly taken = signal<TakenAction[]>([]);
  readonly result = signal<WorkflowSimulationResult | null>(null);
  readonly stepData = signal<Record<string, any>>({});
  readonly busy = signal<boolean>(false);
  readonly error = signal<string>('');

  readonly completed = computed(() => this.result()?.completed ?? false);
  readonly rejected = computed(() => this.result()?.finalStatus === 'FAILED');
  readonly state = computed(() => {
    const result = this.result();
    return result ? this.findState(result.finalState) : null;
  });
  readonly actions = computed(() => this.state()?.actions ?? []);
  readonly dataCount = computed(() => Object.keys(this.result()?.accumulatedData ?? {}).length);

  readonly path = computed<TimelineItem[]>(() => {
    const result = this.result();
    if (!result) return [];
    const last = result.path.length - 1;
    return result.path.map((code, i) => ({
      title: this.stateName(code),
      detail: i === 0 ? 'The run starts here' : this.describe(result.steps[i - 1]),
      tone: i === last && result.completed ? (this.rejected() ? 'danger' : 'success') : 'default',
    }));
  });

  constructor() {
    this.loadDefinitions();
    effect(() => {
      const definition = this.definition();
      const workflowCode = this.workflowCode();
      untracked(() => {
        if (definition) this.loadConfig({ referenceId: definition });
        else if (workflowCode) this.loadConfig({ workflowCode });
      });
    });
  }

  select(referenceId: string): void {
    this.selected.set(referenceId);
    this.config.set(null);
    this.result.set(null);
    this.error.set('');
    if (referenceId) this.loadConfig({ referenceId });
  }

  reload(): void {
    this.error.set('');
    this.loadDefinitions();
    if (this.selected()) this.loadConfig({ referenceId: this.selected() });
    else if (this.definition()) this.loadConfig({ referenceId: this.definition() });
    else if (this.workflowCode()) this.loadConfig({ workflowCode: this.workflowCode() });
  }

  async restart(): Promise<void> {
    this.result.set(null);
    this.stepData.set({});
    this.taken.set([]);
    const config = this.config();
    if (!config) return;
    // A real run leaves its INITIAL state by itself, so the simulation does too.
    const first = config.states.find((s) => s.stateCode === config.initialState);
    await this.simulate(first?.stateType === 'INITIAL' ? [{ actionCode: '*', stepData: {} }] : []);
  }

  async take(actionCode: string): Promise<boolean> {
    return this.simulate([...this.taken(), { actionCode, stepData: this.stepData() }]);
  }

  /** Goes on from the current step with the main action each time, filling only the blanks. */
  async runWithSamples(): Promise<void> {
    for (let i = 0; i < MAX_SAMPLE_STEPS && !this.completed(); i++) {
      const state = this.state();
      if (!state) return;
      const data = { ...this.stepData() };
      for (const field of state.fields ?? []) {
        const value = data[field.fieldCode];
        if (value === undefined || value === null || value === '') data[field.fieldCode] = this.sample(field);
      }
      this.stepData.set(data);
      const action = state.actions?.find((a) => a.actionType === 'PRIMARY') ?? state.actions?.[0];
      if (!(await this.take(action?.actionCode ?? '*'))) return;
    }
    if (!this.completed()) {
      this.error.set(`Stopped after ${MAX_SAMPLE_STEPS} steps. This workflow may go round in a loop.`);
    }
  }

  stateName(code: string | undefined): string {
    return this.findState(code)?.stateName ?? this.label.transform(code);
  }

  buttonClass(action: ActionConfig): string {
    if (action.actionType === 'DANGER') return 'btn-danger';
    return action.actionType === 'SECONDARY' || action.actionType === 'DEFAULT' ? 'btn-secondary' : 'btn-primary';
  }

  /**
   * The simulator endpoint always starts at the first state, so every call replays the whole
   * sequence. A sequence that cannot be followed is dropped and the current step stays.
   */
  private async simulate(sequence: TakenAction[]): Promise<boolean> {
    const config = this.config();
    if (!config) return false;
    this.busy.set(true);
    this.error.set('');
    try {
      const result = await firstValueFrom(
        this.workflowService.simulateWorkflow({ configuration: config, actionSequence: sequence, autoRunSystemTasks: true }),
      );
      if (this.config() !== config) return false;
      if (result.errors?.length) {
        this.error.set(result.errors.join(' '));
        // An invalid definition has no path at all.
        if (this.result() || !result.path?.length) return false;
      }
      this.result.set(result);
      this.taken.set(sequence);
      this.stepData.set({});
      return !result.errors?.length;
    } catch (err: any) {
      this.error.set(err?.error?.message || 'The simulation could not be run.');
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  private loadDefinitions(): void {
    this.workflowService.searchDefinitions({ page: 0, size: 50 }).subscribe({
      next: (result) => this.definitions.set(result.items || result.content || []),
      error: (err) => this.error.set(err?.error?.message || 'The list of workflows could not be loaded.'),
    });
  }

  private loadConfig(query: { referenceId?: string; workflowCode?: string }): void {
    this.workflowService.getDefinition(query).subscribe({
      next: (def) => {
        this.selected.set(def.referenceId);
        this.config.set(def.configuration);
        this.restart();
      },
      error: (err) => this.error.set(err?.error?.message || 'The workflow could not be loaded.'),
    });
  }

  private describe(step: WorkflowSimulationResult['steps'][number] | undefined): string {
    if (!step) return '';
    const from = this.findState(step.fromState);
    const action = from?.actions?.find((a) => a.actionCode === step.actionCode)?.actionName;
    const condition =
      step.matchedCondition && !['DEFAULT', 'ALWAYS_TRUE'].includes(step.matchedCondition)
        ? ', because its condition was met'
        : '';
    return `From ${this.stateName(step.fromState)}, ${action ? `with "${action}"` : 'automatically'}${condition}`;
  }

  private findState(code: string | undefined): StateConfig | null {
    return this.config()?.states?.find((s) => s.stateCode.toLowerCase() === code?.toLowerCase()) ?? null;
  }

  private sample(field: FieldConfig): unknown {
    if (field.defaultValue !== undefined && field.defaultValue !== null) return field.defaultValue;
    switch (field.fieldType) {
      case 'SELECT':
      case 'RADIO':
        return field.options?.[0]?.value ?? '';
      case 'CHECKBOX':
        return true;
      case 'NUMBER':
        return field.validation?.min ?? 1;
      case 'EMAIL':
        return 'sample@example.com';
      case 'PHONE':
        return '+10000000000';
      case 'DATE':
        return new Date().toISOString().slice(0, 10);
      case 'JSON':
        return {};
      default:
        return `Sample ${field.fieldName.toLowerCase()}`;
    }
  }
}
