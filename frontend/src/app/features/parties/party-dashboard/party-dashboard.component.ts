import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { PartyStats, PartySummary } from '../../../core/models/party.models';
import { PartyService } from '../../../core/services/party.service';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { ChartSlice, DonutChartComponent } from '../../../shared/components/charts/donut-chart.component';
import { TrendChartComponent, TrendSeries } from '../../../shared/components/charts/trend-chart.component';
import { DashHeroComponent } from '../../../shared/components/dashboard/dash-hero.component';
import { CountUpComponent } from '../../../shared/components/dashboard/count-up.component';
import { StatCardComponent } from '../../../shared/components/dashboard/stat-card.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { PARTY_ROLES, statusLabel, typeLabel } from '../party-list/party-labels';

/** How the community is growing, where people are on the way in, and who just arrived. */
@Component({
  selector: 'app-party-dashboard',
  standalone: true,
  imports: [
    DatePipe, RouterModule, AvatarComponent, CountUpComponent, DashHeroComponent, DonutChartComponent, EmptyStateComponent,
    IconComponent, LabelPipe, SkeletonComponent, StatCardComponent, StatusBadgeComponent, TrendChartComponent,
  ],
  template: `
    <div class="page">
      <app-dash-hero title="People and organizations" [summary]="summary()">
        <ng-container actions>
          <a routerLink="/party/people/create" class="btn btn-signal"><app-icon name="plus" />Add party</a>
          <a routerLink="/party/network" class="btn btn-on-dark"><app-icon name="network" />Explore the network</a>
        </ng-container>
        @if (statsError()) {
          <div role="alert">
            <p>{{ statsError() }}</p>
            <button type="button" class="btn btn-on-dark btn-sm" (click)="load()">Try again</button>
          </div>
        } @else if (stats()) {
          <app-trend-chart title="Growth" [cumulative]="true" [days]="days()" [series]="growth()" />
        } @else {
          <app-skeleton height="250px" />
        }
      </app-dash-hero>

      <div class="dash-grid">
        <section class="panel span-12">
          <div class="panel-head"><h2>New arrivals</h2><a routerLink="/party/people">View all</a></div>
          @if (recentError()) {
            <app-empty-state title="New arrivals could not be loaded" [description]="recentError()">
              <button type="button" class="btn btn-secondary" (click)="loadRecent()">Try again</button>
            </app-empty-state>
          } @else if (recentLoading()) {
            <div class="panel-body"><app-skeleton [lines]="6" height="1.6rem" gap="18px" /></div>
          } @else {
            <div class="people">
              @for (party of recentParties(); track party.referenceId) {
                <a class="person tile" [routerLink]="['/party/people', party.referenceId]">
                  <app-avatar [name]="party.displayName" [squared]="party.typeCode === 'ENTITY'" [size]="44" />
                  <span>
                    <span class="cell-main">{{ party.displayName }}</span>
                    <span class="cell-sub">{{ party.roleCodes.length ? (party.roleCodes[0] | label) : typeLabel(party.typeCode) }}, {{ party.createdAt | date: 'd MMM' }}</span>
                    <app-status-badge [status]="party.statusCode" [customLabel]="statusLabel(party.statusCode)" />
                  </span>
                </a>
              } @empty {
                <app-empty-state title="No parties yet" description="People and organizations you add appear here." />
              }
            </div>
          }
        </section>

        @if (!statsError()) {
        <div class="stat-grid pairs span-5">
          <app-stat-card icon="person" label="People" route="/party/people" [queryParams]="{ type: 'PERSON' }" [value]="stats()?.totalPersons" [hint]="share(stats()?.totalPersons)" />
          <app-stat-card icon="building" label="Organizations" route="/party/people" [queryParams]="{ type: 'ENTITY' }" [value]="stats()?.totalEntities" [hint]="share(stats()?.totalEntities)" />
          <app-stat-card icon="check-circle" label="Active" tone="success" route="/party/people" [queryParams]="{ status: 'ACTIVE' }" [value]="stats() ? status('ACTIVE') : undefined" [hint]="share(status('ACTIVE'))" />
          <app-stat-card icon="shield" label="Verification pending" [tone]="stats()?.pendingKyc ? 'warning' : 'default'" route="/party/people" [queryParams]="{ status: 'KYC_PENDING' }" [value]="stats()?.pendingKyc" hint="waiting for a decision" />
        </div>
        <section class="panel span-7">
          <div class="panel-head"><h2>Roles they hold</h2></div>
          <div class="panel-body">
            @if (stats()) {
              <app-donut-chart unit="roles held" [slices]="roles()" />
            } @else if (!statsError()) {
              <app-skeleton height="180px" />
            } @else {
              <p class="text-muted">Not available.</p>
            }
          </div>
          <p class="panel-foot form-hint">One party can hold several roles.</p>
        </section>
        <section class="panel span-12">
          <div class="panel-head"><h2>From registration to active</h2><a routerLink="/party/onboarding">Open the pipeline</a></div>
          <div class="journey">
            @for (step of journey(); track step.code; let i = $index) {
              <a class="step" routerLink="/party/people" [queryParams]="{ status: step.code }" [style.--i]="i">
                <span class="bar"><span [style.height.%]="step.height" [style.background]="step.color"></span></span>
                <b>@if (stats()) { <app-count-up [value]="step.count" /> } @else { – }</b>
                <span class="name">{{ step.label }}</span>
                <span class="cell-sub">{{ step.hint }}</span>
              </a>
            }
          </div>
          @if (status('SUSPENDED') || status('TERMINATED')) {
            <p class="panel-foot form-hint">
              Not shown: <a routerLink="/party/people" [queryParams]="{ status: 'SUSPENDED' }">{{ status('SUSPENDED') }} suspended</a>,
              <a routerLink="/party/people" [queryParams]="{ status: 'TERMINATED' }">{{ status('TERMINATED') }} terminated</a>.
            </p>
          }
        </section>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .journey { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); padding: var(--space-5); }
      .step { position: relative; display: grid; justify-items: center; padding: var(--space-3); border-radius: var(--radius-lg); color: var(--text-primary); text-align: center; transition: background var(--transition-fast); }
      .step:hover { background: var(--bg-surface-hover); color: var(--text-primary); }
      .step + .step::before { content: ''; position: absolute; top: 92px; left: -22%; width: 44%; border-top: 2px dashed var(--border-strong); }
      .bar { display: flex; align-items: flex-end; width: 72px; height: 104px; border-radius: var(--radius-md); background: var(--bg-inset); overflow: hidden; }
      .bar span { width: 100%; min-height: 3px; border-radius: 4px 4px 0 0; transform-origin: bottom; animation: growY 800ms calc(var(--i) * 120ms) var(--ease-out) backwards; }
      .step:hover .bar span { filter: brightness(1.12); }
      .step b { margin-top: var(--space-3); font-size: 1.9rem; font-weight: 680; font-stretch: 84%; line-height: 1; }
      .name { margin-top: 4px; font-weight: 550; }
      .pairs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .people { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr)); gap: var(--space-2); padding: var(--space-4); }
      .tile { align-items: flex-start; padding: var(--space-3); border: 1px solid transparent; border-radius: var(--radius-lg); color: inherit; transition: border-color var(--transition-fast), box-shadow var(--transition-normal), transform var(--transition-spring); }
      .tile:hover { border-color: var(--color-primary-border); box-shadow: var(--shadow-lift); transform: translateY(-2px); color: inherit; }
      .tile app-status-badge { display: block; margin-top: 4px; }
      @media (max-width: 640px) {
        .journey { padding: var(--space-3) 0; }
        .step { padding: var(--space-2) 2px; font-size: var(--font-size-sm); }
        .step .cell-sub, .step + .step::before { display: none; }
        .bar { width: 48px; }
      }
    `,
  ],
})
export class PartyDashboardComponent implements OnInit {
  private readonly partyService = inject(PartyService);

  readonly statusLabel = statusLabel;
  readonly typeLabel = typeLabel;

  private readonly userPartyRef = signal<string | null>(null);

  readonly stats = signal<PartyStats | null>(null);
  readonly statsLoading = signal<boolean>(true);
  readonly statsError = signal<string>('');
  readonly recentParties = signal<PartySummary[]>([]);
  readonly recentLoading = signal<boolean>(true);
  readonly recentError = signal<string>('');

  readonly days = computed(() => (this.stats()?.dailyGrowth ?? []).map((d) => d.day));
  readonly growth = computed((): TrendSeries[] => [
    { name: 'On the platform', color: 'var(--hero-series)', values: (this.stats()?.dailyGrowth ?? []).map((d) => d.total), area: true },
  ]);

  readonly summary = computed(() => {
    const s = this.stats();
    if (!s) return this.statsError() ? 'The figures are not available right now.' : 'Loading the latest figures.';
    const added = (s.dailyGrowth ?? []).slice(-7).reduce((sum, d) => sum + d.added, 0);
    const waiting = this.status('DRAFT') + this.status('KYC_PENDING') + this.status('VERIFIED');
    const joined = added ? `${added} joined in the last 7 days.` : 'Nobody new joined in the last 7 days.';
    return `${s.totalParties} on the platform. ${joined} ${waiting ? `${waiting} still on the way to active.` : 'Everyone has finished onboarding.'}`;
  });

  readonly journey = computed(() => {
    const steps = [
      { code: 'DRAFT', label: 'Registering', hint: 'form not finished', color: 'var(--chart-6)' },
      { code: 'KYC_PENDING', label: 'Being verified', hint: 'needs a decision', color: 'var(--chart-2)' },
      { code: 'VERIFIED', label: 'Verified', hint: 'ready to activate', color: 'var(--chart-5)' },
      { code: 'ACTIVE', label: 'Active', hint: 'can trade', color: 'var(--color-success)' },
    ].map((s) => ({ ...s, count: this.status(s.code) }));
    const max = Math.max(1, ...steps.map((s) => s.count));
    return steps.map((s) => ({ ...s, height: (s.count / max) * 100 }));
  });

  readonly roles = computed((): ChartSlice[] => {
    const held = this.stats()?.roleDistribution ?? {};
    // Same colours as the home dashboard.
    const order = ['CUSTOMER', 'PARTNER', 'SELLER', 'CREATOR', 'INFLUENCER'];
    const slices = order.map((code, i) => ({
      label: PARTY_ROLES.find((r) => r.value === code)?.label ?? code,
      value: held[code] ?? 0,
      color: `var(--chart-${i + 1})`,
      route: '/party/people',
      queryParams: { role: code },
    }));
    const other = Object.entries(held).reduce((sum, [code, n]) => (order.includes(code) ? sum : sum + n), 0);
    return other ? [...slices, { label: 'Other', value: other, color: 'var(--chart-6)' }] : slices;
  });

  status(code: string): number {
    return this.stats()?.statusDistribution?.[code as keyof PartyStats['statusDistribution']] ?? 0;
  }

  share(count: number | undefined): string {
    const total = this.stats()?.totalParties;
    return total && count !== undefined ? `${Math.round((count / total) * 100)}% of everyone` : '';
  }

  ngOnInit(): void {
    this.partyService.getCurrentUserPartyReferenceId().subscribe((ref) => {
      this.userPartyRef.set(ref);
      this.load();
    });
  }

  load(): void {
    this.loadStats();
    this.loadRecent();
  }

  loadStats(): void {
    this.statsLoading.set(true);
    this.partyService.getPartyStats().subscribe({
      next: (res) => {
        this.stats.set(res.data);
        this.statsError.set('');
        this.statsLoading.set(false);
      },
      error: (err) => {
        this.statsError.set(err?.error?.message || 'The totals could not be loaded.');
        this.statsLoading.set(false);
      },
    });
  }

  loadRecent(): void {
    this.recentLoading.set(true);
    const userRef = this.userPartyRef() || this.partyService.currentUserPartyRef();
    this.partyService
      .searchParties({
        page: 0,
        size: 8,
        sortBy: 'created_at',
        sortDirection: 'DESC',
        linkedPartyReferenceId: !this.partyService.isPlatformAdmin() ? userRef || undefined : undefined,
      })
      .subscribe({
        next: (res) => {
          this.recentParties.set(res.data?.items || res.data?.content || []);
          this.recentError.set('');
          this.recentLoading.set(false);
        },
        error: (err) => {
          this.recentError.set(err?.error?.message || 'Recent parties could not be loaded.');
          this.recentLoading.set(false);
        },
      });
  }

}
