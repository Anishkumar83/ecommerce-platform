import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, output, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { BarListComponent } from '../../../shared/components/charts/bar-list.component';
import { ChartSlice, DonutChartComponent } from '../../../shared/components/charts/donut-chart.component';
import { TrendChartComponent, TrendSeries } from '../../../shared/components/charts/trend-chart.component';
import { DashHeroComponent } from '../../../shared/components/dashboard/dash-hero.component';
import { StatCardComponent } from '../../../shared/components/dashboard/stat-card.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { WorkflowInstanceSummary, WorkflowStats } from '../models/workflow.models';
import { WorkflowService } from '../services/workflow.service';
import { statusTone } from '../workflow-instances/status-tone';

const ROWS = 5;
const RUNS_TO_GROUP = 100;

/** Whether work is flowing: runs started against runs finished, where runs wait, and which ones are stuck. */
@Component({
  selector: 'app-workflow-overview',
  standalone: true,
  imports: [
    DatePipe, RouterModule, BarListComponent, DashHeroComponent, DonutChartComponent, IconComponent, LabelPipe,
    SkeletonComponent, StatCardComponent, StatusBadgeComponent, TrendChartComponent,
  ],
  template: `
    <app-dash-hero title="Workflows" [summary]="summary()">
      <ng-container actions>
        <button type="button" class="btn btn-signal" (click)="create.emit()"><app-icon name="plus" />Create workflow</button>
        <a routerLink="/workflow/simulator" class="btn btn-on-dark"><app-icon name="workflow-simulator" />Try one safely</a>
      </ng-container>
      @if (error()) {
        <div role="alert">
          <p>{{ error() }}</p>
          <button type="button" class="btn btn-on-dark btn-sm" (click)="load()">Try again</button>
        </div>
      } @else if (stats()) {
        <app-trend-chart title="Runs" [bars]="true" [days]="days()" [series]="runs()" />
      } @else {
        <app-skeleton height="250px" />
      }
    </app-dash-hero>

    @if (!error()) {
      <div class="dash-grid">
      <div class="stat-grid pairs span-5">
        <app-stat-card icon="play" label="In progress" route="/workflow/instances" [queryParams]="{ status: 'IN_PROGRESS' }" [value]="stats()?.inProgressInstances" hint="moving through their steps" />
        <app-stat-card icon="check-circle" label="Finished without failing" tone="success" suffix="%" route="/workflow/instances" [queryParams]="{ status: 'COMPLETED' }" [value]="successRate()" [hint]="successHint()" />
        <app-stat-card icon="pause" label="Paused" [tone]="stats()?.pausedInstances ? 'warning' : 'default'" route="/workflow/instances" [queryParams]="{ status: 'PAUSED' }" [value]="stats()?.pausedInstances" hint="waiting to be resumed" />
        <app-stat-card icon="alert" label="Failed" [tone]="stats()?.failedInstances ? 'danger' : 'default'" route="/workflow/instances" [queryParams]="{ status: 'FAILED' }" [value]="stats()?.failedInstances" hint="need a retry or a fix" />
      </div>
        @for (group of groups().slice(0, 1); track group.title) {
          <section class="panel span-7">
            <div class="panel-head"><h2>{{ group.title }}</h2><a routerLink="/workflow/instances">All runs</a></div>
            @if (loading()) {
              <div class="panel-body"><app-skeleton [lines]="3" height="1.5rem" gap="16px" /></div>
            } @else if (group.runs.length) {
              <div class="row-list">
                @for (run of group.runs; track run.referenceId) {
                  <a routerLink="/workflow/instances" [queryParams]="{ instance: run.referenceId }">
                    <span class="who">
                      <span class="cell-main">{{ run.workflowCode | label }}</span>
                      <span class="cell-sub"><span class="ref">{{ run.businessReferenceId }}</span>, {{ run.currentState | label }}, {{ run.lastActivityAt | date: 'd MMM, HH:mm' }}</span>
                    </span>
                    <app-status-badge [status]="tone(run.statusCode)" [customLabel]="run.statusCode | label" />
                  </a>
                }
              </div>
            } @else {
              <p class="panel-body text-muted">{{ group.empty }}</p>
            }
          </section>
        }
        <section class="panel span-7">
          <div class="panel-head"><h2>Where runs are waiting</h2><a routerLink="/workflow/instances" [queryParams]="{ status: 'IN_PROGRESS' }">See them</a></div>
          <div class="panel-body tight">
            @if (loading()) {
              <app-skeleton [lines]="4" gap="20px" />
            } @else if (waiting().length) {
              <app-bar-list [items]="waiting()" />
            } @else {
              <p class="none">No run is waiting on a step.</p>
            }
          </div>
          @if ((stats()?.inProgressInstances ?? 0) > groupLimit) {
            <p class="panel-foot form-hint">Based on the {{ groupLimit }} most recent runs in progress.</p>
          }
        </section>
        <section class="panel span-5">
          <div class="panel-head"><h2>How runs ended up</h2></div>
          <div class="panel-body">
            @if (loading()) {
              <app-skeleton height="170px" />
            } @else {
              <app-donut-chart unit="runs in total" [slices]="outcomes()" />
            }
          </div>
        </section>
        @for (group of groups().slice(1); track group.title) {
          <section class="panel span-12">
            <div class="panel-head"><h2>{{ group.title }}</h2><a routerLink="/workflow/instances">All runs</a></div>
            @if (loading()) {
              <div class="panel-body"><app-skeleton [lines]="3" height="1.5rem" gap="16px" /></div>
            } @else if (group.runs.length) {
              <div class="row-list">
                @for (run of group.runs; track run.referenceId) {
                  <a routerLink="/workflow/instances" [queryParams]="{ instance: run.referenceId }">
                    <span class="who">
                      <span class="cell-main">{{ run.workflowCode | label }}</span>
                      <span class="cell-sub"><span class="ref">{{ run.businessReferenceId }}</span>, {{ run.currentState | label }}, {{ run.lastActivityAt | date: 'd MMM, HH:mm' }}</span>
                    </span>
                    <app-status-badge [status]="tone(run.statusCode)" [customLabel]="run.statusCode | label" />
                  </a>
                }
              </div>
            } @else {
              <p class="panel-body text-muted">{{ group.empty }}</p>
            }
          </section>
        }
      </div>
    }
  `,
  styles: [
    `
      :host { display: flex; flex-direction: column; gap: var(--space-6); min-width: 0; }
      .pairs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .who { min-width: 0; overflow-wrap: anywhere; }
      .tight { padding: var(--space-3); }
      .none { padding: var(--space-3); color: var(--text-muted); }
    `,
  ],
})
export class WorkflowOverviewComponent implements OnInit {
  private readonly workflowService = inject(WorkflowService);

  readonly stats = signal<WorkflowStats | null>(null);
  readonly attention = signal<WorkflowInstanceSummary[]>([]);
  readonly recent = signal<WorkflowInstanceSummary[]>([]);
  readonly loading = signal<boolean>(true);
  readonly error = signal<string>('');
  readonly tone = statusTone;

  readonly create = output<void>();
  readonly groupLimit = RUNS_TO_GROUP;
  readonly inProgress = signal<WorkflowInstanceSummary[]>([]);

  readonly days = computed(() => (this.stats()?.dailyRuns ?? []).map((d) => d.day));
  readonly runs = computed((): TrendSeries[] => {
    const daily = this.stats()?.dailyRuns ?? [];
    return [
      { name: 'Started', color: 'var(--hero-series)', values: daily.map((d) => d.started) },
      { name: 'Completed', color: 'var(--hero-series-3)', values: daily.map((d) => d.completed) },
    ];
  });

  readonly summary = computed(() => {
    const s = this.stats();
    if (!s) return this.error() ? 'The figures are not available right now.' : 'Loading the latest figures.';
    const stuck = s.failedInstances + s.pausedInstances;
    const published = `${s.publishedDefinitions} published workflow${s.publishedDefinitions === 1 ? '' : 's'}, ${s.inProgressInstances} run${s.inProgressInstances === 1 ? '' : 's'} under way.`;
    return `${published} ${stuck ? `${stuck} stopped and will not move until someone steps in.` : 'Nothing is stuck.'}`;
  });

  /** Of the runs that ended either way. Undefined until a run has ended. */
  readonly successRate = computed(() => {
    const s = this.stats();
    if (!s) return undefined;
    const ended = s.completedInstances + s.failedInstances;
    return ended ? Math.round((s.completedInstances / ended) * 100) : 0;
  });
  readonly successHint = computed(() => {
    const s = this.stats();
    if (!s) return '';
    const ended = s.completedInstances + s.failedInstances;
    return ended ? `${s.completedInstances} of ${ended} runs that ended` : 'no run has ended yet';
  });

  readonly waiting = computed((): ChartSlice[] => {
    const counts = new Map<string, number>();
    for (const run of this.inProgress()) counts.set(run.currentState, (counts.get(run.currentState) ?? 0) + 1);
    return [...counts]
      .sort((x, y) => y[1] - x[1])
      .slice(0, 6)
      .map(([state, value]) => ({ label: new LabelPipe().transform(state), value, color: 'var(--chart-1)' }));
  });

  readonly outcomes = computed((): ChartSlice[] => {
    const s = this.stats();
    const slice = (label: string, value: number | undefined, color: string, status: string) => ({ label, value: value ?? 0, color, route: '/workflow/instances', queryParams: { status } });
    return [
      slice('Completed', s?.completedInstances, 'var(--color-success)', 'COMPLETED'),
      slice('In progress', s?.inProgressInstances, 'var(--chart-1)', 'IN_PROGRESS'),
      slice('Paused', s?.pausedInstances, 'var(--status-suspended)', 'PAUSED'),
      slice('Failed', s?.failedInstances, 'var(--color-danger)', 'FAILED'),
    ];
  });

  readonly groups = computed(() => [
    { title: 'Needs attention', runs: this.attention(), empty: 'No runs have failed or are paused.' },
    { title: 'Newest runs', runs: this.recent(), empty: 'No workflow has been run yet.' },
  ]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    const search = (statusCode?: string, size = ROWS) => this.workflowService.searchInstances({ statusCode, page: 0, size });
    forkJoin({
      stats: this.workflowService.getInstanceStats(),
      failed: search('FAILED'),
      paused: search('PAUSED'),
      recent: search(),
      inProgress: search('IN_PROGRESS', RUNS_TO_GROUP),
    }).subscribe({
      next: ({ stats, failed, paused, recent, inProgress }) => {
        this.stats.set(stats);
        this.attention.set([...(failed.items ?? []), ...(paused.items ?? [])].slice(0, ROWS));
        this.recent.set(recent.items ?? []);
        this.inProgress.set(inProgress.items ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err?.error?.message || 'The workflow figures could not be loaded.');
        this.loading.set(false);
      },
    });
  }
}
