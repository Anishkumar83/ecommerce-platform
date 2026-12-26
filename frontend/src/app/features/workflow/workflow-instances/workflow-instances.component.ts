import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { NotificationService } from '../../../core/services/notification.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { WorkflowDefinitionSummary, WorkflowInstanceSummary } from '../models/workflow.models';
import { WorkflowService } from '../services/workflow.service';
import { statusTone } from './status-tone';
import { WorkflowInstanceDetailComponent } from './workflow-instance-detail.component';

/** The list of runs, or one run when the address has `?instance=<reference>`. */
@Component({
  selector: 'app-workflow-instances',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    RouterModule,
    PageHeaderComponent,
    FilterBarComponent,
    SearchBarComponent,
    DataTableComponent,
    StatusBadgeComponent,
    ModalComponent,
    IconComponent,
    LabelPipe,
    WorkflowInstanceDetailComponent,
  ],
  template: `
    @if (instance(); as reference) {
      <app-workflow-instance-detail [reference]="reference" [listUrl]="listUrl" />
    } @else {
      <div class="page">
        <app-page-header title="Workflow runs" subtitle="Every time a workflow was started, and the step it has reached.">
          <button type="button" class="btn btn-primary" (click)="openStart()">
            <app-icon name="play" />
            Start run
          </button>
        </app-page-header>

        <app-data-table
          [columns]="columns"
          [data]="instances()"
          [loading]="loading()"
          [rowClickable]="true"
          [page]="page()"
          [size]="size()"
          [totalElements]="totalElements()"
          [totalPages]="totalPages()"
          [emptyTitle]="emptyTitle()"
          [emptyDescription]="emptyDescription()"
          (rowClick)="open($event)"
          (pageChange)="page.set($event)"
          (sizeChange)="size.set($event); page.set(0)"
        >
          <app-filter-bar toolbar [hasActiveFilters]="hasFilters()" (reset)="resetFilters()">
            <ng-container filters>
              <app-search-bar
                placeholder="Record reference"
                [value]="searchText()"
                (searchChange)="searchText.set($event); page.set(0)"
              />
              <select
                class="form-control form-select"
                [ngModel]="status() ?? ''"
                (ngModelChange)="setStatus($event)"
                aria-label="Status"
              >
                <option value="">Any status</option>
                <option value="IN_PROGRESS">In progress</option>
                <option value="PAUSED">Paused</option>
                <option value="COMPLETED">Completed</option>
                <option value="FAILED">Failed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </ng-container>
          </app-filter-bar>

          @if (loadError()) {
            <button emptyAction type="button" class="btn btn-secondary" (click)="load()">Try again</button>
          }

          <ng-template #cellTemplate let-val let-row="row" let-col="column">
            @switch (col.key) {
              @case ('workflowCode') {
                <a
                  class="cell-main"
                  [routerLink]="[]"
                  [queryParams]="{ instance: row.referenceId }"
                  queryParamsHandling="merge"
                  (click)="$event.stopPropagation()"
                  >{{ workflowName(val) }}</a
                >
                <span class="cell-sub ref">{{ row.referenceId }}</span>
              }
              @case ('businessReferenceId') {
                {{ val }}
                <span class="cell-sub">{{ row.businessType | label }}</span>
              }
              @case ('currentState') {
                <span class="when">{{ val | label }}</span>
              }
              @case ('statusCode') {
                <app-status-badge [status]="tone(val)" [customLabel]="val | label" />
              }
              @case ('lastActivityAt') {
                <span class="when">{{ val | date: 'd MMM y, HH:mm' }}</span>
              }
            }
          </ng-template>
        </app-data-table>
      </div>
    }

    <app-modal [isOpen]="starting()" title="Start a run" maxWidth="480px" (close)="closeStart()">
      <form id="startRun" class="stack" novalidate (submit)="$event.preventDefault(); submitStart()">
        @if (startError()) {
          <div class="notice notice-danger" role="alert">{{ startError() }}</div>
        }
        <div class="form-group">
          <label for="startWorkflowCode" class="form-label">Workflow<span class="required">*</span></label>
          <select
            id="startWorkflowCode"
            name="workflowCode"
            class="form-control form-select"
            [class.is-invalid]="startTried() && !startCode()"
            [ngModel]="startCode()"
            (ngModelChange)="startCode.set($event)"
          >
            <option value="">Select a workflow</option>
            @for (def of startable(); track def.referenceId) {
              <option [value]="def.workflowCode">{{ def.workflowName }}</option>
            }
          </select>
          @if (startTried() && !startCode()) {
            <span class="form-error">Choose the workflow to run.</span>
          }
        </div>
        <div class="form-group">
          <label for="startType" class="form-label">Record type<span class="required">*</span></label>
          <select
            id="startType"
            name="businessType"
            class="form-control form-select"
            [ngModel]="startType()"
            (ngModelChange)="startType.set($event)"
          >
            @for (type of businessTypes; track type) {
              <option [value]="type">{{ type === 'KYC' ? 'KYC' : (type | label) }}</option>
            }
          </select>
        </div>
        <div class="form-group">
          <label for="startReference" class="form-label">Record reference<span class="required">*</span></label>
          <input
            id="startReference"
            name="businessReferenceId"
            class="form-control"
            autocomplete="off"
            [class.is-invalid]="startTried() && !startReference().trim()"
            [ngModel]="startReference()"
            (ngModelChange)="startReference.set($event)"
          />
          @if (startTried() && !startReference().trim()) {
            <span class="form-error">Enter the reference of the record this run is about.</span>
          } @else {
            <span class="form-hint">The record this run is about, such as a party reference starting with PTY.</span>
          }
        </div>
      </form>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="closeStart()">Cancel</button>
        <button type="submit" form="startRun" class="btn btn-primary" [disabled]="submitting()">
          @if (submitting()) {
            <span class="spinner"></span>
          }
          Start run
        </button>
      </ng-container>
    </app-modal>
  `,
  styles: [`app-data-table :is(.cell-main, .cell-sub), .when { white-space: nowrap; }`],
})
export class WorkflowInstancesComponent {
  private readonly router = inject(Router);
  private readonly workflowService = inject(WorkflowService);
  private readonly notifications = inject(NotificationService);
  private readonly label = new LabelPipe();

  // Bound from the query string by the router.
  readonly instance = input<string>();
  readonly status = input<string>();
  readonly startWorkflow = input<string>();

  readonly instances = signal<WorkflowInstanceSummary[]>([]);
  readonly definitions = signal<WorkflowDefinitionSummary[]>([]);
  readonly loading = signal<boolean>(true);
  readonly loadError = signal<string>('');
  readonly searchText = signal<string>('');
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly starting = signal<boolean>(false);
  readonly startCode = signal<string>('');
  readonly startReference = signal<string>('');
  readonly startType = signal<string>('PARTY');
  readonly startTried = signal<boolean>(false);
  readonly startError = signal<string>('');
  readonly submitting = signal<boolean>(false);

  readonly tone = statusTone;
  readonly listUrl = this.router.url.split('?')[0];
  readonly businessTypes = ['PARTY', 'PARTNER', 'CREATOR', 'PRODUCT', 'KYC', 'PAYMENT'];
  readonly columns: TableColumn[] = [
    { key: 'workflowCode', label: 'Workflow' },
    { key: 'businessReferenceId', label: 'For' },
    { key: 'currentState', label: 'Current step' },
    { key: 'statusCode', label: 'Status', width: '140px' },
    { key: 'lastActivityAt', label: 'Last activity', width: '180px' },
  ];

  readonly hasFilters = computed(() => !!this.searchText() || !!this.status());
  readonly emptyTitle = computed(() =>
    this.loadError() ? 'Runs could not be loaded' : this.hasFilters() ? 'No runs match' : 'No runs yet',
  );
  readonly emptyDescription = computed(
    () =>
      this.loadError() ||
      (this.hasFilters()
        ? 'Try a different reference or clear the filters.'
        : 'Start a run to move a record through a workflow.'),
  );

  /** One entry per workflow. The service always runs the newest active version. */
  readonly startable = computed(() => {
    const byCode = new Map<string, WorkflowDefinitionSummary>();
    for (const def of this.definitions()) {
      if (def.activeCode === 'INACTV') continue;
      const known = byCode.get(def.workflowCode);
      if (!known || known.version < def.version) byCode.set(def.workflowCode, def);
    }
    return [...byCode.values()];
  });

  constructor() {
    this.loadDefinitions();

    // Reloads on every filter or page change, and on coming back from a run.
    effect(() => {
      if (this.instance()) return;
      this.status();
      this.searchText();
      this.page();
      this.size();
      untracked(() => this.load());
    });

    effect(() => {
      const code = this.startWorkflow();
      if (code) untracked(() => this.openStart(code));
    });
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.workflowService
      .searchInstances({
        businessReferenceId: this.searchText() || undefined,
        statusCode: this.status() || undefined,
        page: this.page(),
        size: this.size(),
      })
      .subscribe({
        next: (result) => {
          this.instances.set(result.items || result.content || []);
          this.totalElements.set(result.totalElements);
          this.totalPages.set(result.totalPages);
          this.loading.set(false);
        },
        error: (err) => {
          this.instances.set([]);
          this.loadError.set(err?.error?.message || 'The workflow service did not answer.');
          this.loading.set(false);
        },
      });
  }

  workflowName(code: string): string {
    return this.definitions().find((d) => d.workflowCode === code)?.workflowName ?? this.label.transform(code);
  }

  open(run: WorkflowInstanceSummary): void {
    this.setQuery({ instance: run.referenceId });
  }

  setStatus(status: string): void {
    this.page.set(0);
    this.setQuery({ status: status || null });
  }

  resetFilters(): void {
    this.searchText.set('');
    this.setStatus('');
  }

  openStart(code = ''): void {
    this.startCode.set(code || (this.startable().length === 1 ? this.startable()[0].workflowCode : ''));
    this.startReference.set('');
    this.startTried.set(false);
    this.startError.set('');
    this.starting.set(true);
  }

  closeStart(): void {
    this.starting.set(false);
    if (this.startWorkflow()) this.setQuery({ startWorkflow: null });
  }

  submitStart(): void {
    this.startTried.set(true);
    const businessReferenceId = this.startReference().trim();
    if (!this.startCode() || !businessReferenceId || this.submitting()) return;

    this.submitting.set(true);
    this.startError.set('');
    this.workflowService
      .startInstance({
        workflowCode: this.startCode(),
        businessReferenceId,
        businessType: this.startType(),
        actor: 'ADMIN',
      })
      .subscribe({
        next: (run) => {
          this.submitting.set(false);
          this.starting.set(false);
          if (run.created === false) {
            this.notifications.info(`${businessReferenceId} already had an open run, so it was opened.`, 'Run already open');
          } else {
            this.notifications.success(`Started for ${businessReferenceId}.`, 'Run started');
          }
          this.setQuery({ instance: run.referenceId, startWorkflow: null });
        },
        error: (err) => {
          this.submitting.set(false);
          this.startError.set(err?.error?.message || 'The run could not be started.');
        },
      });
  }

  private loadDefinitions(): void {
    this.workflowService.searchDefinitions({ page: 0, size: 50 }).subscribe({
      next: (result) => this.definitions.set(result.items || result.content || []),
      error: () => this.startError.set('The list of workflows could not be loaded. Reload the page to try again.'),
    });
  }

  private setQuery(queryParams: Record<string, string | null>): void {
    this.router.navigate([], { queryParams, queryParamsHandling: 'merge' });
  }
}
