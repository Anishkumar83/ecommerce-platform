import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { NotificationService } from '../../../core/services/notification.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { WorkflowDefinitionSummary } from '../models/workflow.models';
import { WorkflowService } from '../services/workflow.service';
import { statusTone } from '../workflow-instances/status-tone';
import { WorkflowOverviewComponent } from './workflow-overview.component';
import { buildTemplateConfig, WorkflowTemplate } from './workflow-templates';

const CODE_PATTERN = /^[A-Z][A-Z0-9_]*$/;

function toCode(text: string): string {
  return text.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

/** Serves both /workflow/list and /workflow/dashboard, which adds the overview above the table. */
@Component({
  selector: 'app-workflow-list',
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
    WorkflowOverviewComponent,
  ],
  template: `
    <div class="page">
      @if (isDashboard) {
        <app-workflow-overview (create)="openCreate()" />
      } @else {
        <app-page-header title="Workflows" subtitle="The processes records go through, step by step.">
          <button type="button" class="btn btn-primary" (click)="openCreate()">
            <app-icon name="plus" />
            Create workflow
          </button>
        </app-page-header>
      }

      <app-data-table
        [columns]="columns"
        [data]="definitions()"
        [loading]="loading()"
        [rowClickable]="true"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        [emptyTitle]="emptyTitle()"
        [emptyDescription]="emptyDescription()"
        (rowClick)="design($event)"
        (pageChange)="page.set($event)"
        (sizeChange)="size.set($event); page.set(0)"
      >
        <app-filter-bar toolbar [hasActiveFilters]="hasFilters()" (reset)="resetFilters()">
          <ng-container filters>
            <app-search-bar
              placeholder="Name, code or description"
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
              <option value="PUBLISHED">Published</option>
              <option value="DRAFT">Draft</option>
              <option value="ACTIVE">Active</option>
              <option value="RETIRED">Retired</option>
            </select>
          </ng-container>
        </app-filter-bar>

        <div emptyAction>
          @if (loadError()) {
            <button type="button" class="btn btn-secondary" (click)="load()">Try again</button>
          } @else if (!hasFilters()) {
            <button type="button" class="btn btn-secondary" (click)="openOnboardingTemplate()">
              Start from the onboarding template
            </button>
          }
        </div>

        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('workflowName') {
              <a
                class="cell-main"
                [routerLink]="['/workflow/designer', row.referenceId]"
                [title]="row.description || ''"
                (click)="$event.stopPropagation()"
                >{{ val }}</a
              >
              <span class="cell-sub ref">{{ row.workflowCode }}</span>
            }
            @case ('statusCode') {
              <app-status-badge [status]="tone(val)" [customLabel]="val | label" />
            }
            @case ('updatedAt') {
              <span class="when">{{ val | date: 'd MMM y, HH:mm' }}</span>
            }
            @case ('actions') {
              <span class="actions" (click)="$event.stopPropagation()">
                <a
                  class="btn-icon"
                  [routerLink]="['/workflow/designer', row.referenceId]"
                  [attr.aria-label]="'Design ' + nameOf(row)"
                  title="Design"
                  ><app-icon name="edit"
                /></a>
                <a
                  class="btn-icon"
                  routerLink="/workflow/simulator"
                  [queryParams]="{ definition: row.referenceId }"
                  [attr.aria-label]="'Simulate ' + nameOf(row)"
                  title="Simulate"
                  ><app-icon name="workflow-simulator"
                /></a>
                <button
                  type="button"
                  class="btn-icon"
                  [disabled]="isRetired(row)"
                  (click)="run(row)"
                  [attr.aria-label]="'Run ' + nameOf(row)"
                  [title]="isRetired(row) ? 'Retired workflows cannot be run' : 'Run'"
                >
                  <app-icon name="play" />
                </button>
                <button
                  type="button"
                  class="btn-icon"
                  [disabled]="isRetired(row)"
                  (click)="openRetire(row)"
                  [attr.aria-label]="'Retire ' + nameOf(row)"
                  [title]="isRetired(row) ? 'Already retired' : 'Retire'"
                >
                  <app-icon name="ban" />
                </button>
              </span>
            }
            @default {
              {{ val }}
            }
          }
        </ng-template>
      </app-data-table>
    </div>

    <app-modal [isOpen]="creating()" title="Create workflow" (close)="creating.set(false)">
      <form id="createWorkflow" class="fields" novalidate (submit)="$event.preventDefault(); submitCreate()">
        @if (createError()) {
          <div class="notice notice-danger" role="alert">{{ createError() }}</div>
        }
        <div class="form-group">
          <label for="newName" class="form-label">Name<span class="required">*</span></label>
          <input
            id="newName"
            name="name"
            class="form-control"
            autocomplete="off"
            [class.is-invalid]="createTried() && nameError()"
            [ngModel]="newName()"
            (ngModelChange)="newName.set($event)"
          />
          @if (createTried() && nameError()) {
            <span class="form-error">{{ nameError() }}</span>
          }
        </div>
        <div class="form-group">
          <label for="newCode" class="form-label">Code<span class="required">*</span></label>
          <input
            id="newCode"
            name="code"
            class="form-control font-mono"
            autocomplete="off"
            spellcheck="false"
            [class.is-invalid]="createTried() && codeError()"
            [ngModel]="newCode()"
            (ngModelChange)="typedCode.set($event)"
          />
          @if (createTried() && codeError()) {
            <span class="form-error">{{ codeError() }}</span>
          } @else {
            <span class="form-hint">Identifies the workflow to other systems. Capital letters, digits and underscores.</span>
          }
        </div>
        <div class="form-group">
          <label for="newDescription" class="form-label">Description</label>
          <textarea
            id="newDescription"
            name="description"
            class="form-control"
            rows="3"
            [ngModel]="newDescription()"
            (ngModelChange)="newDescription.set($event)"
          ></textarea>
        </div>
        <div class="form-group" role="radiogroup" aria-labelledby="templateLabel">
          <span class="form-label" id="templateLabel">Start from</span>
          @for (option of templates; track option.value) {
            <label class="choice">
              <input
                type="radio"
                name="template"
                [value]="option.value"
                [checked]="template() === option.value"
                (change)="template.set(option.value)"
              />
              <span>
                <span class="cell-main">{{ option.label }}</span>
                <span class="cell-sub">{{ option.description }}</span>
              </span>
            </label>
          }
        </div>
      </form>
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="creating.set(false)">Cancel</button>
        <button type="submit" form="createWorkflow" class="btn btn-primary" [disabled]="saving()">
          @if (saving()) {
            <span class="spinner"></span>
          }
          Create workflow
        </button>
      </ng-container>
    </app-modal>

    <app-modal [isOpen]="!!retiring()" title="Retire workflow" maxWidth="480px" (close)="retiring.set(null)">
      @if (retiring(); as target) {
        <div class="fields">
          <p>
            {{ target.workflowName }} version {{ target.version }} can no longer be run after this. Its past runs and
            their history are kept.
          </p>
          <div class="form-group">
            <label for="retireReason" class="form-label">Reason</label>
            <input
              id="retireReason"
              class="form-control"
              [ngModel]="retireReason()"
              (ngModelChange)="retireReason.set($event)"
            />
          </div>
        </div>
      }
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="retiring.set(null)">Cancel</button>
        <button type="button" class="btn btn-danger" [disabled]="saving()" (click)="confirmRetire()">
          @if (saving()) {
            <span class="spinner"></span>
          }
          Retire workflow
        </button>
      </ng-container>
    </app-modal>
  `,
  styles: [
    `
      .actions { display: inline-flex; gap: var(--space-1); }
      app-data-table :is(.cell-main, .cell-sub), .when { white-space: nowrap; }
      .fields { display: flex; flex-direction: column; gap: var(--space-5); }
    `,
  ],
})
export class WorkflowListComponent {
  private readonly workflowService = inject(WorkflowService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly overview = viewChild(WorkflowOverviewComponent);

  readonly isDashboard = inject(ActivatedRoute).snapshot.routeConfig?.path === 'dashboard';
  /** Bound from the query string by the router. */
  readonly status = input<string>();

  readonly definitions = signal<WorkflowDefinitionSummary[]>([]);
  readonly loading = signal<boolean>(true);
  readonly loadError = signal<string>('');
  readonly searchText = signal<string>('');
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly saving = signal<boolean>(false);
  readonly creating = signal<boolean>(false);
  readonly createTried = signal<boolean>(false);
  readonly createError = signal<string>('');
  readonly newName = signal<string>('');
  /** Null until the person edits the code. Until then it follows the name. */
  readonly typedCode = signal<string | null>(null);
  readonly newCode = computed(() => this.typedCode() ?? toCode(this.newName()));
  readonly newDescription = signal<string>('');
  readonly template = signal<WorkflowTemplate>('ONBOARDING_KYC');

  readonly retiring = signal<WorkflowDefinitionSummary | null>(null);
  readonly retireReason = signal<string>('');

  readonly tone = statusTone;
  readonly columns: TableColumn[] = [
    { key: 'workflowName', label: 'Workflow' },
    { key: 'version', label: 'Version', width: '90px' },
    { key: 'statusCode', label: 'Status', width: '130px' },
    { key: 'totalStates', label: 'States', width: '80px' },
    { key: 'updatedAt', label: 'Updated', width: '180px' },
    { key: 'actions', label: '', width: '180px', align: 'right' },
  ];
  readonly templates: { value: WorkflowTemplate; label: string; description: string }[] = [
    {
      value: 'ONBOARDING_KYC',
      label: 'Onboarding with review',
      description: 'A form, an automatic check, a manual review, then approved or rejected.',
    },
    { value: 'EMPTY', label: 'Blank', description: 'One form step. Add the rest in the designer.' },
  ];

  readonly hasFilters = computed(() => !!this.searchText() || !!this.status());
  readonly emptyTitle = computed(() =>
    this.loadError() ? 'Workflows could not be loaded' : this.hasFilters() ? 'No workflows match' : 'No workflows yet',
  );
  readonly emptyDescription = computed(
    () =>
      this.loadError() ||
      (this.hasFilters()
        ? 'Try a different name or clear the filters.'
        : 'Create one to move records through a set of steps.'),
  );
  readonly nameError = computed(() => (this.newName().trim() ? '' : 'Enter a name.'));
  readonly codeError = computed(() => {
    const code = this.cleanCode();
    if (!code) return 'Enter a code.';
    return CODE_PATTERN.test(code) ? '' : 'Start with a letter, then use only letters, digits and underscores.';
  });

  constructor() {
    effect(() => {
      this.status();
      this.searchText();
      this.page();
      this.size();
      untracked(() => this.load());
    });
  }

  load(): void {
    this.loading.set(true);
    this.loadError.set('');
    this.workflowService
      .searchDefinitions({
        query: this.searchText() || undefined,
        statusCode: this.status() || undefined,
        page: this.page(),
        size: this.size(),
      })
      .subscribe({
        next: (result) => {
          this.definitions.set(result.items || result.content || []);
          this.totalElements.set(result.totalElements);
          this.totalPages.set(result.totalPages);
          this.loading.set(false);
        },
        error: (err) => {
          this.definitions.set([]);
          this.loadError.set(err?.error?.message || 'The workflow service did not answer.');
          this.loading.set(false);
        },
      });
  }

  setStatus(status: string): void {
    this.page.set(0);
    this.router.navigate([], { queryParams: { status: status || null }, queryParamsHandling: 'merge' });
  }

  resetFilters(): void {
    this.searchText.set('');
    this.setStatus('');
  }

  nameOf(def: WorkflowDefinitionSummary): string {
    return `${def.workflowName} version ${def.version}`;
  }

  isRetired(def: WorkflowDefinitionSummary): boolean {
    return def.statusCode === 'RETIRED' || def.activeCode === 'INACTV';
  }

  design(def: WorkflowDefinitionSummary): void {
    this.router.navigate(['/workflow/designer', def.referenceId]);
  }

  run(def: WorkflowDefinitionSummary): void {
    this.router.navigate(['/workflow/instances'], { queryParams: { startWorkflow: def.workflowCode } });
  }

  openCreate(): void {
    this.newName.set('');
    this.typedCode.set(null);
    this.newDescription.set('');
    this.template.set('ONBOARDING_KYC');
    this.createTried.set(false);
    this.createError.set('');
    this.creating.set(true);
  }

  openOnboardingTemplate(): void {
    this.openCreate();
    this.newName.set('Party onboarding');
  }

  submitCreate(): void {
    this.createTried.set(true);
    if (this.nameError() || this.codeError() || this.saving()) return;

    const workflowCode = this.cleanCode();
    const workflowName = this.newName().trim();
    this.saving.set(true);
    this.createError.set('');
    this.workflowService
      .createDefinition({
        workflowCode,
        workflowName,
        description: this.newDescription().trim(),
        configuration: buildTemplateConfig(workflowCode, workflowName, this.template()),
        actor: 'ADMIN',
      })
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.creating.set(false);
          this.notifications.success(`${workflowName} was created as a draft.`, 'Workflow created');
          this.design(created);
        },
        error: (err) => {
          this.saving.set(false);
          this.createError.set(err?.error?.message || 'The workflow could not be created.');
        },
      });
  }

  openRetire(def: WorkflowDefinitionSummary): void {
    this.retireReason.set('');
    this.retiring.set(def);
  }

  confirmRetire(): void {
    const target = this.retiring();
    if (!target) return;

    this.saving.set(true);
    this.workflowService
      .deleteDefinition({
        referenceId: target.referenceId,
        workflowCode: target.workflowCode,
        version: target.version,
        actor: 'ADMIN',
        reason: this.retireReason().trim() || 'User requested inactivation',
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.retiring.set(null);
          this.notifications.success(`${this.nameOf(target)} was retired.`, 'Workflow retired');
          this.load();
          this.overview()?.load();
        },
        error: (err) => {
          this.saving.set(false);
          this.notifications.error(err?.error?.message || 'The workflow could not be retired.');
        },
      });
  }

  private cleanCode(): string {
    return this.newCode().trim().toUpperCase().replace(/\s+/g, '_');
  }
}
