import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { Component, computed, HostListener, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { PartySummary } from '../../../core/models/party.models';
import { NotificationService } from '../../../core/services/notification.service';
import { PartyService } from '../../../core/services/party.service';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { DrawerComponent } from '../../../shared/components/drawer/drawer.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { CountUpComponent } from '../../../shared/components/dashboard/count-up.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { WorkflowInstanceDetail, WorkflowInstanceSummary } from '../../workflow/models/workflow.models';
import { WorkflowService } from '../../workflow/services/workflow.service';
import { WorkflowRuntimeFormComponent } from '../../workflow/workflow-runtime-form/workflow-runtime-form.component';

export type OnboardingStage = 'REGISTRATION' | 'VALIDATION' | 'COMPLIANCE' | 'ACTIVE';

export interface OnboardingPipelineItem {
  party: PartySummary;
  instance: WorkflowInstanceSummary | null;
  stageGroup: OnboardingStage;
  /** Last recorded step, from the workflow or else the party record. */
  step: string;
  /** Hours since anything changed. */
  waitingHours: number;
  stuck: boolean;
  /** The workflow stopped and will not move by itself. */
  stopped: 'FAILED' | 'PAUSED' | null;
  /** Finished workflow steps, 0 to STEPS.length. */
  done: number;
}

/** Unfinished parties count as stuck after this long without a change. */
const STUCK_HOURS = 72;
/** Everything on the page apart from the rows, and the height of one row. Used to fit a page of people on the screen. */
const CHROME_HEIGHT = 460;
const ROW_HEIGHT = 57;
/** The steps of PARTNER_ONBOARDING a person can see, in order. */
const STEPS = ['BASIC_DETAILS', 'BUSINESS_DETAILS', 'VALIDATE_PARTNER', 'BANK_DETAILS', 'COMPLIANCE_REVIEW'];
/** What the next person has to do at each step. */
const NEXT_ACTION: Record<string, string> = {
  BASIC_DETAILS: 'Fill in basic details',
  BUSINESS_DETAILS: 'Fill in business details',
  VALIDATE_PARTNER: 'Check the record',
  BANK_DETAILS: 'Add bank details',
  COMPLIANCE_REVIEW: 'Review and decide',
  CORRECTION_REQUIRED: 'Correct the details',
};
/** Runs that ended without the party becoming active: a new one has to be started. */
const ENDED = ['COMPLETED', 'CANCELLED', 'EXPIRED', 'COMPENSATED'];

type Focus = '' | 'STUCK' | 'STOPPED' | 'NOT_STARTED';

@Component({
  selector: 'app-party-onboarding',
  standalone: true,
  imports: [
    AvatarComponent,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    CountUpComponent,
    SearchBarComponent,
    SkeletonComponent,
    DrawerComponent,
    EmptyStateComponent,
    IconComponent,
    LabelPipe,
    WorkflowRuntimeFormComponent,
  ],
  template: `
    <div class="page">
      <app-page-header title="Onboarding" [subtitle]="summary()">
        <a routerLink="/party/people/create" class="btn btn-primary">
          <app-icon name="plus" />
          Add party
        </a>
      </app-page-header>

      @if (loadFailed()) {
        <section class="panel">
          <app-empty-state title="Onboarding could not be loaded" description="The party service did not answer. Try again in a moment.">
            <button type="button" class="btn btn-secondary" (click)="loadPipeline()">Try again</button>
          </app-empty-state>
        </section>
      } @else {
        @if (workflowFailed()) {
          <div class="notice notice-warning">
            <span class="flex-1">Workflow progress could not be loaded, so stages come from each party's status only.</span>
            <button type="button" class="btn btn-secondary btn-sm" (click)="loadPipeline()">Try again</button>
          </div>
        }
        @if (partyTotal() > loadedCount()) {
          <div class="notice">Counts cover the {{ loadedCount() }} most recently created of {{ partyTotal() }} parties.</div>
        }

        <nav class="flow" aria-label="Stages">
          @for (stage of flow(); track stage.code; let i = $index) {
            <button type="button" class="stage" [class.done]="stage.code === 'ACTIVE'" [attr.aria-pressed]="selectedStage() === stage.code" (click)="toggleStage(stage.code)">
              <span class="stage-name"><app-icon [name]="stage.icon" />{{ stage.label }}</span>
              <span class="stage-count">@if (firstLoad()) { – } @else { <app-count-up [value]="stage.count" /> }</span>
              <span class="stage-note">{{ firstLoad() ? '' : stage.note }}</span>
              @if (stage.blocked) {
                <span class="blocked"><app-icon name="alert" [size]="13" />{{ stage.blocked }} need{{ stage.blocked === 1 ? 's' : '' }} help</span>
              }
            </button>
          }
        </nav>

        <section class="panel" aria-label="People in onboarding">
          <div class="tools">
            <app-search-bar placeholder="Find a name" [value]="searchQuery()" (searchChange)="searchQuery.set($event); page.set(0)" />
            @if (selectedStage() !== 'ACTIVE') {
              <div class="focus" role="group" aria-label="Show only">
                @for (f of focuses(); track f.value) {
                  <button type="button" [attr.aria-pressed]="focus() === f.value" [disabled]="!f.count && focus() !== f.value" (click)="focus.set(f.value); page.set(0)">
                    {{ f.label }} <b>{{ firstLoad() ? '' : f.count }}</b>
                  </button>
                }
              </div>
            }
            <select class="form-control form-select" aria-label="Role" [ngModel]="role()" (ngModelChange)="role.set($event); page.set(0)">
              <option value="">Any role</option>
              @for (code of roles(); track code) {
                <option [value]="code">{{ code | label }}</option>
              }
            </select>
            <button type="button" class="btn-icon" aria-label="Refresh" title="Refresh" [disabled]="loading()" (click)="loadPipeline()"><app-icon name="refresh" /></button>
          </div>

          @if (firstLoad()) {
            <div class="panel-body"><app-skeleton [lines]="pageSize()" height="1.6rem" gap="26px" /></div>
          } @else {
            <ul class="rows">
              @for (item of pageItems(); track item.party.referenceId) {
                <li [class.stuck]="item.stuck" [class.failed]="item.stopped">
                  <a class="person" [routerLink]="['/party/people', item.party.referenceId]">
                    <app-avatar [name]="item.party.displayName" [squared]="item.party.typeCode === 'ENTITY'" [size]="36" />
                    <span>
                      <span class="cell-main">{{ item.party.displayName }}</span>
                      <span class="cell-sub">{{ item.party.roleCodes[0] | label }}</span>
                    </span>
                  </a>
                  @if (item.stageGroup === 'ACTIVE') {
                    <span class="finished"><app-icon name="check-circle" [size]="15" />Finished</span>
                  } @else {
                    <span class="progress">
                      <span class="cell-sub">{{ stageLabel(item.stageGroup) }}{{ item.instance ? ', step ' + (item.done + 1) + ' of ' + stepCount.length : ', not started' }}</span>
                      <span class="dots" aria-hidden="true">
                        @for (step of stepCount; track step; let n = $index) { <i [class.on]="item.instance && n < item.done" [class.now]="item.instance && n === item.done"></i> }
                      </span>
                    </span>
                    <span class="wait"><app-icon [name]="item.stopped ? 'alert' : 'clock'" [size]="14" />{{ waitText(item) }}</span>
                    <button type="button" class="btn btn-secondary btn-sm act" [disabled]="submitting()" (click)="openTaskDrawer(item)">
                      {{ nextAction(item) }}<app-icon name="arrow-right" [size]="14" />
                    </button>
                  }
                </li>
              } @empty {
                <li class="none">
                  {{ hasActiveFilters() ? 'Nobody matches.' : 'Everyone has finished onboarding.' }}
                  @if (hasActiveFilters()) { <button type="button" class="btn btn-ghost btn-sm" (click)="resetFilters()">Clear filters</button> }
                </li>
              }
            </ul>
            @if (pageCount() > 1) {
              <div class="pager">
                <span>{{ currentPage() * pageSize() + 1 }} to {{ currentPage() * pageSize() + pageItems().length }} of {{ filteredItems().length }}</span>
                <button type="button" class="btn btn-secondary btn-sm" [disabled]="!currentPage()" (click)="page.set(currentPage() - 1)"><app-icon name="chevron-left" [size]="14" />Previous</button>
                <button type="button" class="btn btn-secondary btn-sm" [disabled]="currentPage() + 1 >= pageCount()" (click)="page.set(currentPage() + 1)">Next<app-icon name="chevron-right" [size]="14" /></button>
              </div>
            }
          }
        </section>
      }

      <app-drawer [isOpen]="drawerOpen()" [title]="'Onboard ' + (activeItem()?.party?.displayName ?? '')" width="640px" (close)="closeDrawer()">
        @if (activeInstanceId()) {
          <app-workflow-runtime-form
            [instanceReferenceId]="activeInstanceId()"
            [hideTechnicalBadges]="true"
            (actionCompleted)="onTaskCompleted($event)"
          />
        }
      </app-drawer>
    </div>
  `,
  styles: [
    `
      /* Stage track: each stage points at the next one */
      .flow { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); filter: drop-shadow(0 0 0.5px var(--border-strong)); }
      .stage { position: relative; display: grid; align-content: start; justify-items: start; min-height: 92px; margin-right: -14px; padding: var(--space-3) var(--space-5) var(--space-3) 40px; border: 0; background: var(--bg-surface); color: var(--text-primary); font: inherit; text-align: left; cursor: pointer; clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 50%, calc(100% - 20px) 100%, 0 100%, 20px 50%); transition: background var(--transition-normal); }
      .stage:first-child { padding-left: var(--space-5); border-radius: var(--radius-xl) 0 0 var(--radius-xl); clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 50%, calc(100% - 20px) 100%, 0 100%); }
      .stage:last-child { margin-right: 0; border-radius: 0 var(--radius-xl) var(--radius-xl) 0; clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%, 20px 50%); }
      .stage:hover { background: var(--color-primary-light); }
      .stage:focus-visible { box-shadow: none; background: var(--color-primary-light); }
      .stage[aria-pressed='true'], .stage[aria-pressed='true'] .stage-note { background: var(--hero-bg); color: #fff; }
      .stage-name { display: flex; align-items: center; gap: var(--space-2); font-weight: 600; }
      .stage-name app-icon { color: var(--chart-1); }
      .stage.done .stage-name app-icon { color: var(--color-success); }
      .stage-count { margin-top: 4px; font-size: 1.8rem; font-weight: 680; font-stretch: 84%; line-height: 1; }
      .stage-note { margin-top: 2px; color: var(--text-muted); font-size: var(--font-size-sm); }
      .blocked { position: absolute; top: var(--space-3); right: 30px; display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 10px; background: var(--color-warning-bg); color: var(--color-warning); font-size: var(--font-size-xs); font-weight: 600; }

      .focus { display: flex; flex-wrap: wrap; gap: var(--space-2); margin-right: auto; }
      .focus button { height: 30px; padding: 0 12px; border: 1px solid var(--border-default); border-radius: 15px; background: var(--bg-surface); color: var(--text-secondary); font: inherit; font-size: var(--font-size-sm); cursor: pointer; transition: border-color var(--transition-fast), background var(--transition-fast), transform var(--transition-spring); }
      .focus button:hover:not(:disabled) { border-color: var(--color-primary); transform: translateY(-1px); }
      .focus button:disabled { opacity: 0.5; cursor: default; }
      .focus button[aria-pressed='true'] { border-color: var(--color-primary); background: var(--color-primary); color: var(--on-primary); }

      .tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); padding: var(--space-3) var(--space-5); border-bottom: 1px solid var(--border-subtle); }
      .tools app-search-bar { flex: 0 1 220px; }
      .tools select { width: auto; margin-left: auto; }
      .rows { margin: 0; padding: 0; list-style: none; }
      .rows li { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1.2fr) minmax(0, 1fr) 200px; align-items: center; gap: var(--space-5); min-height: 56px; padding: 6px var(--space-5); transition: background var(--transition-fast), box-shadow var(--transition-fast); }
      .rows li + li { border-top: 1px solid var(--border-subtle); }
      .rows li:not(.none):hover { background: var(--bg-surface-hover); box-shadow: inset 3px 0 0 var(--color-primary); }
      .rows li:hover app-avatar { transform: scale(1.06); }
      .rows app-avatar { transition: transform var(--transition-spring); }
      .rows .person { color: inherit; }
      .rows .person:hover .cell-main { color: var(--color-primary); }
      .dots { display: grid; grid-template-columns: repeat(5, 1fr); gap: 3px; max-width: 210px; margin-top: 5px; }
      .dots i { height: 5px; border-radius: 3px; background: var(--bg-inset); }
      .dots .on { background: var(--chart-1); }
      .dots .now { background: linear-gradient(90deg, var(--chart-1) 50%, var(--bg-inset) 50%); }
      .wait, .finished { display: flex; align-items: center; gap: 6px; color: var(--text-secondary); font-size: var(--font-size-sm); }
      .finished app-icon { color: var(--color-success); }
      .stuck .wait { color: var(--color-warning); font-weight: 550; }
      .failed .wait { color: var(--color-danger); font-weight: 550; }
      .act { justify-content: space-between; width: 100%; }
      li:hover .act { border-color: var(--color-primary); color: var(--color-primary); }
      .act app-icon { transition: transform var(--transition-spring); }
      .act:hover app-icon { transform: translateX(3px); }
      .rows .none { display: flex; justify-content: center; min-height: 112px; color: var(--text-muted); }
      .pager { display: flex; align-items: center; gap: var(--space-2); padding: var(--space-2) var(--space-5); border-top: 1px solid var(--border-subtle); color: var(--text-muted); font-size: var(--font-size-sm); }
      .pager span { margin-right: auto; }
      /* Short laptop screens: tighter, so the list still fits without scrolling */
      @media (max-height: 780px) and (min-width: 901px) {
        .page { gap: var(--space-3); }
        .stage { min-height: 62px; padding-top: var(--space-2); padding-bottom: var(--space-2); }
        .stage-note { display: none; }
        .stage-count { margin-top: 0; font-size: 1.6rem; }
        .blocked { top: var(--space-2); }
        .tools { padding-block: var(--space-2); }
        .rows li { min-height: 50px; padding-block: 3px; }
      }
      @media (max-width: 900px) {
        .rows li { grid-template-columns: minmax(0, 1fr) auto; gap: var(--space-2) var(--space-3); padding: var(--space-3) var(--space-4); }
        .act { width: auto; }
        .rows .person { grid-area: 1 / 1; }
        .rows .act, .rows .finished { grid-area: 1 / 2; }
      }
      @media (max-width: 760px) {
        .stage, .stage:first-child, .stage:last-child { min-height: 0; margin: 0; padding: var(--space-3) var(--space-2); justify-items: center; border-radius: 0; clip-path: none; text-align: center; }
        .stage + .stage { border-left: 1px solid var(--border-subtle); }
        .stage:first-child { border-radius: var(--radius-lg) 0 0 var(--radius-lg); }
        .stage:last-child { border-radius: 0 var(--radius-lg) var(--radius-lg) 0; }
        .stage-name { font-size: var(--font-size-xs); }
        .stage-name app-icon, .stage-note, .blocked { display: none; }
        .tools { gap: var(--space-2); padding: var(--space-3) var(--space-4); }
        .tools app-search-bar { flex: 1 1 100%; }
        .focus { flex: 1 1 100%; }
        .tools select { margin-left: 0; }
      }
    `,
  ],
})
export class PartyOnboardingComponent implements OnInit {
  private readonly partyService = inject(PartyService);
  private readonly workflowService = inject(WorkflowService);
  private readonly notification = inject(NotificationService);

  readonly stepCount = STEPS;
  readonly stages: { code: OnboardingStage; label: string; hint: string; icon: string }[] = [
    { code: 'REGISTRATION', label: 'Registration', hint: 'Who they are', icon: 'edit' },
    { code: 'VALIDATION', label: 'Validation', hint: 'Business details and checks', icon: 'shield' },
    { code: 'COMPLIANCE', label: 'Compliance', hint: 'Bank details and final review', icon: 'check-circle' },
    { code: 'ACTIVE', label: 'Active', hint: 'Ready to trade', icon: 'flag' },
  ];
  readonly allItems = signal<OnboardingPipelineItem[]>([]);
  readonly loadedCount = signal<number>(0);
  readonly partyTotal = signal<number>(0);
  readonly loading = signal<boolean>(false);
  readonly loadFailed = signal<boolean>(false);
  readonly workflowFailed = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);
  readonly firstLoad = computed(() => this.loading() && !this.allItems().length);

  readonly page = signal(0);
  readonly pageSize = signal(rowsThatFit());
  readonly searchQuery = signal<string>('');
  readonly selectedStage = signal<OnboardingStage | ''>('');
  readonly focus = signal<Focus>('');
  readonly role = signal<string>('');
  readonly roles = computed(() => [...new Set(this.allItems().flatMap((i) => i.party.roleCodes))].sort());
  readonly hasActiveFilters = computed(() => !!this.searchQuery() || !!this.selectedStage() || !!this.focus() || !!this.role());

  readonly drawerOpen = signal<boolean>(false);
  readonly activeInstanceId = signal<string>('');
  readonly activeItem = signal<OnboardingPipelineItem | null>(null);

  readonly totalCount = computed(() => this.allItems().length);
  private readonly open = computed(() => this.allItems().filter((i) => i.stageGroup !== 'ACTIVE'));

  /** The band at the top: how many are in each stage and how long they have been there. */
  readonly flow = computed(() =>
    this.stages.map((stage) => {
      const items = this.allItems().filter((i) => i.stageGroup === stage.code);
      const longest = Math.max(0, ...items.map((i) => i.waitingHours));
      const blocked = items.filter((i) => i.stuck || i.stopped).length;
      const share = this.totalCount() ? Math.round((items.length / this.totalCount()) * 100) : 0;
      const note = stage.code === 'ACTIVE' ? `${share}% of everyone` : items.length ? `longest wait ${duration(longest).toLowerCase()}` : 'nobody here';
      return { ...stage, count: items.length, blocked: stage.code === 'ACTIVE' ? 0 : blocked, note };
    }),
  );

  readonly focuses = computed((): { value: Focus; label: string; count: number }[] => {
    const items = this.open().filter((i) => !this.selectedStage() || i.stageGroup === this.selectedStage());
    return [
      { value: '', label: 'All', count: items.length },
      { value: 'STOPPED', label: 'Stopped', count: items.filter((i) => i.stopped).length },
      { value: 'STUCK', label: 'No change for 3 days', count: items.filter((i) => i.stuck).length },
      { value: 'NOT_STARTED', label: 'Not started', count: items.filter((i) => !i.instance).length },
    ];
  });

  readonly summary = computed(() => {
    if (this.firstLoad()) return 'Loading who is on the way in.';
    const open = this.open().length;
    const blocked = this.open().filter((i) => i.stuck || i.stopped).length;
    if (!open) return 'Everyone has finished onboarding.';
    return `${open} on the way to active. ${blocked ? `${blocked} will not move without help.` : 'All of them are moving.'}`;
  });

  /** Unfinished first. Stopped ones lead, then the longest wait. */
  readonly filteredItems = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const stage = this.selectedStage();
    const focus = this.focus();
    const role = this.role();
    return this.allItems()
      .filter(
        (i) =>
          (!query || [i.party.displayName, i.party.referenceId, i.instance?.referenceId, i.step.replace(/_/g, ' ')].some((v) => v?.toLowerCase().includes(query))) &&
          // Finished people stay out of the way until they are asked for or searched by name.
          (stage ? i.stageGroup === stage : !!query || i.stageGroup !== 'ACTIVE') &&
          (!role || i.party.roleCodes.includes(role)) &&
          (!focus ||
            (i.stageGroup !== 'ACTIVE' && (focus === 'STUCK' ? i.stuck : focus === 'STOPPED' ? !!i.stopped : !i.instance))),
      )
      .sort((a, b) => +(a.stageGroup === 'ACTIVE') - +(b.stageGroup === 'ACTIVE') || (a.stageGroup === 'ACTIVE' ? 0 : +!!b.stopped - +!!a.stopped || b.waitingHours - a.waitingHours));
  });

  readonly pageCount = computed(() => Math.ceil(this.filteredItems().length / this.pageSize()));
  /** Stays in range when a filter or a taller window leaves fewer pages. */
  readonly currentPage = computed(() => Math.max(0, Math.min(this.page(), this.pageCount() - 1)));
  readonly pageItems = computed(() => this.filteredItems().slice(this.currentPage() * this.pageSize(), (this.currentPage() + 1) * this.pageSize()));

  @HostListener('window:resize')
  fitRows(): void {
    this.pageSize.set(rowsThatFit());
  }

  ngOnInit(): void {
    this.loadPipeline();
  }

  loadPipeline(): void {
    this.loading.set(true);
    this.loadFailed.set(false);

    forkJoin({
      parties: this.partyService.searchParties({ page: 0, size: 100, sortBy: 'created_at', sortDirection: 'DESC' }),
      instances: this.workflowService.searchInstances({ workflowCode: 'PARTNER_ONBOARDING', size: 100 }).pipe(catchError(() => of(null))),
    }).subscribe({
      next: ({ parties, instances }) => {
        this.loading.set(false);
        this.workflowFailed.set(!instances);
        const list = parties.data?.items || parties.data?.content || [];
        this.loadedCount.set(list.length);
        this.partyTotal.set(parties.data?.totalElements ?? list.length);

        const byParty = new Map<string, WorkflowInstanceSummary>();
        for (const instance of instances?.items || instances?.content || []) {
          if (ENDED.includes(instance.statusCode)) continue;
          const known = byParty.get(instance.businessReferenceId);
          if (!known || (instance.statusCode === 'IN_PROGRESS' && known.statusCode !== 'IN_PROGRESS')) {
            byParty.set(instance.businessReferenceId, instance);
          }
        }
        this.allItems.set(
          list
            // Suspended and terminated parties are past onboarding, not on the way through it.
            .filter((p) => p.statusCode !== 'SUSPENDED' && p.statusCode !== 'TERMINATED')
            .map((p) => this.toItem(p, byParty.get(p.referenceId) ?? null)),
        );
      },
      error: () => {
        this.loading.set(false);
        this.loadFailed.set(true);
        this.allItems.set([]);
      },
    });
  }

  private toItem(party: PartySummary, instance: WorkflowInstanceSummary | null): OnboardingPipelineItem {
    const stageGroup = this.determineStageGroup(party, instance);
    const changedAt = Math.max(...[instance?.lastActivityAt, party.updatedAt, party.createdAt].map((d) => (d ? Date.parse(d) || 0 : 0)));
    const waitingHours = changedAt ? Math.max(0, Math.floor((Date.now() - changedAt) / 3_600_000)) : 0;
    return {
      party,
      instance,
      stageGroup,
      step: instance?.currentState || party.workflowStep || party.statusCode,
      waitingHours,
      stuck: stageGroup !== 'ACTIVE' && waitingHours >= STUCK_HOURS,
      stopped: stageGroup !== 'ACTIVE' && (instance?.statusCode === 'FAILED' || instance?.statusCode === 'PAUSED') ? instance.statusCode : null,
      done: Math.max(0, STEPS.indexOf(instance?.currentState === 'CORRECTION_REQUIRED' ? 'COMPLIANCE_REVIEW' : (instance?.currentState ?? ''))),
    };
  }

  private determineStageGroup(party: PartySummary, instance: WorkflowInstanceSummary | null): OnboardingStage {
    // The party's own status decides who is finished, so this page and the dashboard always agree.
    if (party.statusCode === 'ACTIVE') return 'ACTIVE';
    if (instance) {
      const state = instance.currentState?.toUpperCase() || '';
      if (/BANK|COMPLIANCE|CONTRACT|CORRECTION|REVIEW/.test(state)) return 'COMPLIANCE';
      if (/BUSINESS|VALIDAT|KYC/.test(state)) return 'VALIDATION';
      return 'REGISTRATION';
    }
    if (party.statusCode === 'VERIFIED') return 'COMPLIANCE';
    if (party.statusCode === 'KYC_PENDING') return 'VALIDATION';
    return 'REGISTRATION';
  }

  stageLabel(code: OnboardingStage): string {
    return this.stages.find((s) => s.code === code)!.label;
  }

  nextAction(item: OnboardingPipelineItem): string {
    if (!item.instance) return 'Start onboarding';
    if (item.stopped === 'FAILED') return 'See what failed';
    if (item.stopped === 'PAUSED') return 'Open paused run';
    return NEXT_ACTION[item.step] ?? 'Continue';
  }

  toggleStage(stage: OnboardingStage): void {
    this.selectedStage.update((current) => (current === stage ? '' : stage));
    this.focus.set('');
    this.page.set(0);
  }

  waitText(item: OnboardingPipelineItem): string {
    if (item.stopped) return `${item.stopped === 'FAILED' ? 'Failed' : 'Paused'}, ${duration(item.waitingHours).toLowerCase()} ago`;
    if (item.waitingHours < 1) return 'Changed just now';
    return `${item.stuck ? 'No change' : 'Waiting'} for ${duration(item.waitingHours)}`;
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedStage.set('');
    this.focus.set('');
    this.role.set('');
    this.page.set(0);
  }

  openTaskDrawer(item: OnboardingPipelineItem): void {
    if (!item.instance) {
      this.startWorkflowForParty(item);
      return;
    }
    this.activeInstanceId.set(item.instance.referenceId);
    this.activeItem.set(item);
    this.drawerOpen.set(true);
  }

  closeDrawer(): void {
    this.drawerOpen.set(false);
    this.activeInstanceId.set('');
    this.activeItem.set(null);
  }

  onTaskCompleted(detail: WorkflowInstanceDetail): void {
    const state = new LabelPipe().transform(detail.currentState);
    this.notification.success(`Now at: ${state}`, 'Step completed');
    this.loadPipeline();
  }

  startWorkflowForParty(item: OnboardingPipelineItem): void {
    this.submitting.set(true);
    this.workflowService
      .startInstance({
        workflowCode: 'PARTNER_ONBOARDING',
        businessReferenceId: item.party.referenceId,
        businessType: 'PARTY',
        initialData: {
          partyReferenceId: item.party.referenceId,
          displayName: item.party.displayName,
          typeCode: item.party.typeCode,
          statusCode: item.party.statusCode,
        },
      })
      .subscribe({
        next: (instance) => {
          this.submitting.set(false);
          this.notification.success(`Onboarding started for ${item.party.displayName}`, 'Workflow started');
          this.activeInstanceId.set(instance.referenceId);
          this.activeItem.set(item);
          this.drawerOpen.set(true);
          this.loadPipeline();
        },
        error: (err) => {
          this.submitting.set(false);
          this.notification.error(err.error?.message || 'The workflow could not be started', 'Not started');
        },
      });
  }
}

/** As many people as fit without scrolling, between 5 and 14. */
function rowsThatFit(): number {
  return Math.max(5, Math.min(14, Math.floor((window.innerHeight - CHROME_HEIGHT) / ROW_HEIGHT)));
}

function duration(hours: number): string {
  if (hours < 1) return 'Under 1 h';
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}
