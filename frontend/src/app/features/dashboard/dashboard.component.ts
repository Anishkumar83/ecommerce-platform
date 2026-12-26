import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { catchError, forkJoin, map, Observable, of } from 'rxjs';
import { UserResponse } from '../../core/models/identity.models';
import { PartyStats, PartyStatus, PartySummary } from '../../core/models/party.models';
import { AuthService } from '../../core/services/auth.service';
import { PartyService } from '../../core/services/party.service';
import { UserService } from '../../core/services/user.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { BarListComponent } from '../../shared/components/charts/bar-list.component';
import { ChartSlice, DonutChartComponent } from '../../shared/components/charts/donut-chart.component';
import { TrendChartComponent, TrendSeries } from '../../shared/components/charts/trend-chart.component';
import { DashHeroComponent } from '../../shared/components/dashboard/dash-hero.component';
import { StatCardComponent } from '../../shared/components/dashboard/stat-card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../shared/pipes/label.pipe';
import { deviceName } from '../users/user-detail/device-name';
import { WorkflowInstanceSummary, WorkflowStats } from '../workflow/models/workflow.models';
import { WorkflowService } from '../workflow/services/workflow.service';
import { ActionItem, partyActions, runActions, userActions } from './action-items';
import { AuditEvent, DashboardService, DashboardStats } from './dashboard.service';

const EVENT_LABELS: Record<string, string> = {
  LOGIN_SUCCESS: 'signed in',
  LOGOUT: 'signed out',
  LOGOUT_ALL_SESSIONS: 'signed out everywhere',
  REFRESH_TOKEN: 'renewed a session',
  SESSION_REVOKED: 'had a session ended',
  TOKEN_REUSE_DETECTED: 'had a reused sign-in token blocked',
  ACCOUNT_LOCKED: 'was locked out',
  PASSWORD_RESET_REQUESTED: 'asked for a password reset',
  PASSWORD_RESET_COMPLETED: 'reset their password',
  CREATE_USER: 'was created as a user',
  UPDATE_USER_STATUS: 'had their status changed',
  ASSIGN_USER_ROLE: 'was given a role',
  REVOKE_USER_ROLE: 'had a role removed',
};
const SIGN_IN_EVENTS = ['LOGIN_SUCCESS', 'LOGOUT', 'LOGOUT_ALL_SESSIONS', 'REFRESH_TOKEN'];
const QUEUE_LIMIT = 7;

type QueueFilter = 'all' | ActionItem['area'];

/** The home page: how the platform is doing, what needs a person, and what just happened. */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    DatePipe,
    RouterModule,
    AvatarComponent,
    BarListComponent,
    DashHeroComponent,
    DonutChartComponent,
    EmptyStateComponent,
    IconComponent,
    SkeletonComponent,
    StatCardComponent,
    StatusBadgeComponent,
    TrendChartComponent,
  ],
  template: `
    <div class="page">
      <app-dash-hero [title]="greeting" [summary]="summary()">
        <ng-container actions>
          <a routerLink="/party/people/create" class="btn btn-signal"><app-icon name="plus" />Add party</a>
          <a routerLink="/party/onboarding" class="btn btn-on-dark"><app-icon name="onboarding" />Open onboarding</a>
                  </ng-container>
        @if (partyStats() && runStats() !== undefined) {
          <app-trend-chart title="New parties and completed workflows" [bars]="true" [days]="days()" [series]="growthSeries()" />
        } @else if (partyStats() === null) {
          <div class="chart-note" role="alert">
            <p>Growth figures could not be loaded. The people and organizations service did not answer.</p>
            <button type="button" class="btn btn-on-dark btn-sm" (click)="load()">Try again</button>
          </div>
        } @else {
          <app-skeleton height="250px" />
        }
      </app-dash-hero>

      <div class="stat-grid">
        <app-stat-card icon="parties" label="People and organizations" route="/party/people" [value]="cardValue(partyStats(), 'totalParties')" [hint]="partyHint()" [trend]="partyTrend()" />
        <app-stat-card icon="onboarding" label="On the way to active" route="/party/onboarding" [value]="partyStats() ? onTheWay() : undefined" [hint]="onTheWayHint()" />
        <app-stat-card icon="workflow" label="Workflow runs in progress" route="/workflow/instances" [queryParams]="{ status: 'IN_PROGRESS' }" [value]="cardValue(runStats(), 'inProgressInstances')" [hint]="runHint()" />
        <app-stat-card icon="users" label="Active users" route="/admin/users" [value]="cardValue(stats(), 'activeUsers')" [hint]="stats() ? 'of ' + stats()!.totalUsers + ' accounts' : ''" />
      </div>

      <div class="dash-grid">
        <section class="panel span-8">
          <div class="panel-head">
            <h2>Waiting for you @if (queue()) { <span class="count">{{ queue()!.length }}</span> }</h2>
            <div class="segmented" role="group" aria-label="Show">
              @for (f of filters; track f.value) {
                <button type="button" [attr.aria-pressed]="filter() === f.value" (click)="filter.set(f.value)">{{ f.label }}</button>
              }
            </div>
          </div>
          @if (!queue()) {
            <div class="panel-body"><app-skeleton [lines]="6" height="1.6rem" gap="20px" /></div>
          } @else {
            <div class="row-list">
              @for (item of shownQueue(); track item.key) {
                <a [routerLink]="item.route" [queryParams]="item.queryParams">
                  <span class="person">
                    @if (item.area === 'run') {
                      <span class="run"><app-icon name="workflow" [size]="19" /></span>
                    } @else {
                      <app-avatar [name]="item.name" [squared]="item.organization" [size]="38" />
                    }
                    <span>
                      <span class="cell-main">{{ item.name }}</span>
                      <span class="cell-sub">{{ item.reason }}</span>
                    </span>
                  </span>
                  <span class="end">
                    <app-status-badge [status]="item.status" [customLabel]="item.statusLabel" />
                    <app-icon class="go" name="chevron-right" />
                  </span>
                </a>
              } @empty {
                <app-empty-state title="Nothing is waiting" description="Locked accounts, unfinished onboarding and failed runs appear here." />
              }
            </div>
            @if (filteredQueue().length > limit) {
              <button type="button" class="more" (click)="showAll.set(!showAll())">
                {{ showAll() ? 'Show fewer' : 'Show all ' + filteredQueue().length }}
              </button>
            }
            @if (unavailable().length) {
              <p class="panel-foot form-hint">Not included, because it could not be loaded: {{ unavailable().join(', ') }}.</p>
            }
          }
        </section>

        <div class="side span-4">
          <section class="panel">
            <div class="panel-head"><h2>Onboarding</h2><a routerLink="/party/onboarding">Pipeline</a></div>
            <div class="panel-body tight">
              @if (partyStats()) {
                <app-bar-list [items]="onboarding()" />
              } @else if (partyStats() === undefined) {
                <app-skeleton [lines]="3" gap="20px" />
              } @else {
                <p class="text-muted">Not available right now.</p>
              }
            </div>
          </section>
          <section class="panel">
            <div class="panel-head"><h2>Sign-in health</h2><a routerLink="/admin/audit-logs">Audit log</a></div>
            <div class="panel-body health">
              @if (statsError()) {
                <p class="text-muted">{{ statsError() }}</p>
              } @else if (health(); as h) {
                <p class="rate"><b>{{ h.rate }}%</b> of sign-ins worked in the last 7 days</p>
                <div class="week" role="img" [attr.aria-label]="h.ok + ' sign-ins and ' + h.failed + ' failed attempts in the last 7 days'">
                  @for (d of h.days; track d.day) {
                    <span [title]="(d.day | date: 'EEE d MMM') + ': ' + d.signIns + ' signed in, ' + d.failedSignIns + ' failed'">
                      <i class="bad" [style.height.%]="d.failedHeight"></i><i class="good" [style.height.%]="d.okHeight"></i>
                    </span>
                  }
                </div>
                <dl>
                  <div><dt><i class="bad"></i>Failed attempts</dt><dd>{{ h.failed }}</dd></div>
                  <div><dt>Open sessions</dt><dd><a routerLink="/admin/sessions">{{ stats()!.activeSessions }}</a></dd></div>
                </dl>
              } @else {
                <app-skeleton [lines]="4" gap="16px" />
              }
            </div>
          </section>
        </div>

        <section class="panel span-5">
          <div class="panel-head"><h2>Who is on the platform</h2><a routerLink="/party/dashboard">Details</a></div>
          <div class="panel-body">
            @if (partyStats()) {
              <app-donut-chart unit="role holders" [slices]="roleSlices()" />
            } @else if (partyStats() === undefined) {
              <app-skeleton height="180px" />
            } @else {
              <p class="text-muted">The people and organizations service did not answer.</p>
            }
          </div>
        </section>

        <section class="panel span-7">
          <div class="panel-head"><h2>Latest activity</h2><a routerLink="/admin/audit-logs">Audit log</a></div>
          @if (eventsError()) {
            <app-empty-state title="Activity could not be loaded" [description]="eventsError()" />
          } @else if (!activity()) {
            <div class="panel-body"><app-skeleton [lines]="6" gap="18px" /></div>
          } @else {
            <ol class="feed">
              @for (event of activity(); track event.referenceId) {
                <li class="person">
                  <app-avatar [name]="event.who" [size]="32" />
                  <span class="text">
                    @if (event.userReferenceId) {
                      <a [routerLink]="['/admin/users', event.userReferenceId]">{{ event.who }}</a>
                    } @else { <b>Someone</b> }
                    {{ event.title }}
                    <span class="cell-sub">{{ event.detail }}</span>
                  </span>
                  <time [attr.datetime]="event.createdAt">{{ event.createdAt | date: 'd MMM, HH:mm' }}</time>
                </li>
              } @empty {
                <li class="text-muted">Nothing has happened yet.</li>
              }
            </ol>
          }
        </section>

      </div>
    </div>
  `,
  styles: [
    `
      .count { margin-left: 4px; padding: 1px 8px; border-radius: 10px; background: var(--color-signal); color: #0d2c34; font-size: var(--font-size-xs); }
      .run { display: grid; flex: none; place-items: center; width: 38px; height: 38px; border-radius: 28%; background: var(--color-primary-light); color: var(--color-primary); }
      .end { display: flex; flex: none; align-items: center; gap: var(--space-3); }
      .go { color: var(--text-muted); transition: transform var(--transition-spring); }
      a:hover > .end .go { transform: translateX(4px); color: var(--color-primary); }
      .more { width: 100%; height: 42px; border: 0; border-top: 1px solid var(--border-subtle); border-radius: 0 0 var(--radius-lg) var(--radius-lg); background: none; color: var(--color-primary); font: inherit; font-weight: 550; cursor: pointer; }
      .more:hover { background: var(--bg-surface-hover); }
      .side { display: grid; align-content: start; gap: var(--space-5); }
      .rate b { display: block; font-size: 2.1rem; font-weight: 680; font-stretch: 84%; line-height: 1.1; }
      .rate { color: var(--text-secondary); }
      .rate b, dd { color: var(--text-primary); }
      .week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; height: 72px; margin: var(--space-4) 0; }
      .week span { display: flex; flex-direction: column; justify-content: flex-end; gap: 2px; border-radius: 4px; transition: background var(--transition-fast); }
      .week span:hover { background: var(--bg-surface-hover); }
      .week i { border-radius: 3px; transform-origin: bottom; animation: growY 600ms var(--ease-out) backwards; }
      .good { background: var(--chart-1); }
      .bad { background: var(--color-danger); }
      dl { display: grid; gap: var(--space-2); margin: 0; }
      dl div { display: flex; justify-content: space-between; color: var(--text-secondary); }
      dt i { display: inline-block; width: 9px; height: 9px; margin-right: 7px; border-radius: 3px; }
      dd { margin: 0; font-weight: 620; }
      .tight { padding: var(--space-3); }
      .chart-note { display: grid; gap: var(--space-3); justify-items: start; }
      .feed { position: relative; margin: 0; padding: var(--space-3) var(--space-5); list-style: none; }
      .feed::before { content: ''; position: absolute; top: 28px; bottom: 28px; left: calc(var(--space-5) + 15px); width: 2px; background: var(--border-subtle); }
      .feed li { position: relative; padding: 9px 0; }
      .feed app-avatar { box-shadow: 0 0 0 4px var(--bg-surface); }
      .text { flex: 1; }
      .text a { color: var(--text-primary); font-weight: 600; }
      .text a:hover { color: var(--color-primary); }
      time { flex: none; color: var(--text-muted); font-size: var(--font-size-xs); }
      @media (max-width: 560px) { .end .go { display: none; } }
    `,
  ],
})
export class DashboardComponent implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly userService = inject(UserService);
  private readonly partyService = inject(PartyService);
  private readonly workflowService = inject(WorkflowService);
  private readonly authService = inject(AuthService);

  readonly limit = QUEUE_LIMIT;
  readonly filters: { value: QueueFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'user', label: 'Users' },
    { value: 'party', label: 'Profiles' },
    { value: 'run', label: 'Runs' },
  ];

  readonly stats = signal<DashboardStats | undefined>(undefined);
  readonly statsError = signal('');
  /** For these two, undefined is still loading and null is not available. */
  readonly partyStats = signal<PartyStats | null | undefined>(undefined);
  readonly runStats = signal<WorkflowStats | null | undefined>(undefined);
  readonly users = signal<UserResponse[]>([]);
  readonly events = signal<AuditEvent[] | undefined>(undefined);
  readonly eventsError = signal('');
  readonly queue = signal<ActionItem[] | undefined>(undefined);
  readonly unavailable = signal<string[]>([]);
  readonly filter = signal<QueueFilter>('all');
  readonly showAll = signal(false);

  readonly greeting = this.buildGreeting();

  readonly summary = computed(() => {
    const queue = this.queue();
    if (!queue) return 'Checking accounts, onboarding and workflow runs.';
    const n = (area: ActionItem['area']) => queue.filter((i) => i.area === area).length;
    const parts = [
      this.count(n('user'), 'account', 'to check'),
      this.count(n('party'), 'profile', 'to review'),
      this.count(n('run'), 'workflow run', 'stopped'),
    ].filter(Boolean);
    if (!parts.length) return this.unavailable().length ? 'Nothing is waiting in the parts that could be checked.' : 'Nothing is waiting for you.';
    const last = parts.pop();
    return `You have ${parts.length ? parts.join(', ') + ' and ' : ''}${last}.`;
  });

  readonly days = computed(() => (this.partyStats()?.dailyGrowth ?? []).map((d) => d.day));
  /** Demand against throughput: who arrived, and how many workflows were finished the same day. */
  readonly growthSeries = computed((): TrendSeries[] => {
    const joined = { name: 'Joined', color: 'var(--hero-series)', values: (this.partyStats()?.dailyGrowth ?? []).map((d) => d.added) };
    const runs = this.runStats()?.dailyRuns;
    if (!runs) return [joined];
    const completed = new Map(runs.map((d) => [d.day, d.completed]));
    return [joined, { name: 'Workflows completed', color: 'var(--hero-series-3)', values: this.days().map((day) => completed.get(day) ?? 0) }];
  });

  readonly onboarding = computed((): ChartSlice[] => {
    const by = this.partyStats()?.statusDistribution ?? {};
    const row = (label: string, code: string, color: string) => ({ label, value: by[code] ?? 0, color, route: '/party/people', queryParams: { status: code } });
    return [row('Registering', 'DRAFT', 'var(--chart-6)'), row('Being verified', 'KYC_PENDING', 'var(--chart-2)'), row('Verified, not active yet', 'VERIFIED', 'var(--chart-5)')];
  });
  readonly onTheWay = computed(() => this.onboarding().reduce((sum, s) => sum + s.value, 0));
  readonly onTheWayHint = computed(() => {
    const stats = this.partyStats();
    if (stats === null) return 'not available';
    return stats ? `${stats.pendingKyc} waiting to be verified` : '';
  });

  /** Sign-ins are a safety check here, not the headline. */
  readonly health = computed(() => {
    const week = this.stats()?.dailyActivity?.slice(-7);
    if (!week) return null;
    const ok = week.reduce((sum, d) => sum + d.signIns, 0);
    const failed = week.reduce((sum, d) => sum + d.failedSignIns, 0);
    const max = Math.max(1, ...week.map((d) => d.signIns + d.failedSignIns));
    return {
      ok,
      failed,
      rate: ok + failed ? Math.round((ok / (ok + failed)) * 100) : 100,
      days: week.map((d) => ({ ...d, okHeight: (d.signIns / max) * 92, failedHeight: (d.failedSignIns / max) * 92 })),
    };
  });

  readonly partyTrend = computed(() => this.partyStats()?.dailyGrowth?.map((d) => d.total));
  readonly partyHint = computed(() => {
    const stats = this.partyStats();
    if (stats === null) return 'not available';
    const added = stats?.dailyGrowth?.slice(-7).reduce((sum, d) => sum + d.added, 0);
    return added === undefined ? '' : `${added} added in the last 7 days`;
  });
  readonly runHint = computed(() => {
    const stats = this.runStats();
    return stats === null ? 'not available' : stats ? `${stats.completedInstances} completed so far` : '';
  });

  readonly roleSlices = computed((): ChartSlice[] => {
    const roles = this.partyStats()?.roleDistribution ?? {};
    // Fixed order, so a role keeps its colour whatever the counts are.
    const named = ['CUSTOMER', 'PARTNER', 'SELLER', 'CREATOR', 'INFLUENCER'];
    const slices = named.map((code, i) => ({
      label: new LabelPipe().transform(code),
      value: roles[code] ?? 0,
      color: `var(--chart-${i + 1})`,
      route: '/party/people',
      queryParams: { role: code },
    }));
    const other = Object.entries(roles).reduce((sum, [code, n]) => (named.includes(code) ? sum : sum + n), 0);
    return other ? [...slices, { label: 'Other', value: other, color: 'var(--chart-6)' }] : slices;
  });

  readonly filteredQueue = computed(() => (this.queue() ?? []).filter((i) => this.filter() === 'all' || i.area === this.filter()));
  readonly shownQueue = computed(() => (this.showAll() ? this.filteredQueue() : this.filteredQueue().slice(0, QUEUE_LIMIT)));

  readonly activity = computed(() => {
    const names = new Map(this.users().map((u) => [u.referenceId, u.username]));
    return this.events()?.map((e) => ({
      ...e,
      who: names.get(e.userReferenceId ?? '') ?? e.userReferenceId ?? '',
      title: EVENT_LABELS[e.eventCode] ?? new LabelPipe().transform(e.eventCode).toLowerCase(),
      detail: SIGN_IN_EVENTS.includes(e.eventCode) ? deviceName(e.userAgent) : '',
    }));
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.statsError.set('');
    this.dashboardService.stats().subscribe({
      next: (stats) => this.stats.set(stats),
      error: (err) => this.statsError.set(this.errorText(err)),
    });
    this.eventsError.set('');
    this.dashboardService.recentEvents(8).subscribe({
      next: (events) => this.events.set(events),
      error: (err) => this.eventsError.set(this.errorText(err)),
    });
    // The other two services can be down without taking this page with them.
    this.partyService.getPartyStats().pipe(map((res) => res.data), catchError(() => of(null))).subscribe((s) => this.partyStats.set(s));
    this.workflowService.getInstanceStats().pipe(catchError(() => of(null))).subscribe((s) => this.runStats.set(s));
    this.loadQueue();
  }

  /** undefined while loading or missing, so the card shows its placeholder rather than a zero. */
  cardValue<T extends object, K extends keyof T>(source: T | null | undefined, key: K): number | undefined {
    return source ? (source[key] as number) : undefined;
  }

  private loadQueue(): void {
    // Wrong-password counts have no filter in the API, so those are found among the first 100 users only.
    const users = (statusCode?: string) => this.userService.searchUsers({ size: 100, statusCode }).pipe(map((r) => r.data?.items ?? []));
    const parties = (statusCode: PartyStatus) =>
      this.partyService.searchParties({ page: 0, size: 50, statusCode }).pipe(map((r) => r.data?.items ?? r.data?.content ?? []));
    const runs = (statusCode: string) => this.workflowService.searchInstances({ statusCode, page: 0, size: 50 }).pipe(map((r) => r.items ?? []));
    const optional = <T>(calls: Observable<T[]>[]) => forkJoin(calls).pipe(map((lists) => lists.flat()), catchError(() => of(null)));

    forkJoin({
      users: optional<UserResponse>([users('LOCKED'), users('SUSPENDED'), users()]),
      parties: optional<PartySummary>([parties('KYC_PENDING'), parties('DRAFT'), parties('SUSPENDED')]),
      runs: optional<WorkflowInstanceSummary>([runs('FAILED'), runs('PAUSED')]),
    }).subscribe((found) => {
      const unique = [...new Map((found.users ?? []).map((u) => [u.referenceId, u])).values()];
      this.users.set(unique);
      this.unavailable.set([!found.users && 'users', !found.parties && 'onboarding', !found.runs && 'workflow runs'].filter((x): x is string => !!x));
      this.queue.set([...runActions(found.runs ?? []), ...userActions(unique), ...partyActions(found.parties ?? [])]);
    });
  }

  private buildGreeting(): string {
    const hour = new Date().getHours();
    const part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
    const first = (this.authService.currentUser()?.username ?? '').split(/[.\s_@-]/)[0];
    return `Good ${part}${first ? ', ' + first[0].toUpperCase() + first.slice(1) : ''}`;
  }

  private count(n: number, noun: string, rest: string): string {
    return n ? `${n} ${noun}${n === 1 ? '' : 's'} ${rest}` : '';
  }

  private errorText(err: HttpErrorResponse): string {
    if (err?.status === 403) return 'You need the platform administrator role to see this.';
    return err?.error?.message || 'The server did not respond.';
  }
}
