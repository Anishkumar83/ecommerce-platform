import { DatePipe, LowerCasePipe } from '@angular/common';
import { Component, computed, HostListener, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import {
  NetworkEdge,
  NetworkNode,
  OnboardPartyRequest,
  PartyNetworkDetailResponse,
  PartyNetworkSearchRequest,
  PartyRoleType,
  PartySummary,
  PartyType,
  ValidateNetworkRelationRequest,
} from '../../../core/models/party.models';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { NetworkGraphComponent } from './network-graph.component';
import { PartyPickerComponent } from './party-picker.component';
import { RelationFormPage } from './relation-form';
import { RelationModalComponent } from './relation-modal.component';
import { familyIndex, RELATION_FAMILIES, RELATION_FILTERS, relationVerb, ROLE_CODES } from './relation-types';

type Direction = 'BOTH' | 'OUTGOING' | 'INCOMING';

@Component({
  selector: 'app-party-network',
  standalone: true,
  imports: [
    DatePipe,
    LowerCasePipe,
    FormsModule,
    RouterModule,
    PageHeaderComponent,
    FilterBarComponent,
    IconComponent,
    ModalComponent,
    EmptyStateComponent,
    SkeletonComponent,
    StatusBadgeComponent,
    LabelPipe,
    NetworkGraphComponent,
    PartyPickerComponent,
    RelationModalComponent,
  ],
  template: `
    <div class="page">
      <app-page-header title="Party network" subtitle="Who works with whom, and in what role.">
        <button type="button" class="btn btn-secondary" (click)="openOnboardModal()">Add party</button>
        <button type="button" class="btn btn-primary" (click)="openCreateRelationModal()">
          <app-icon name="plus" />
          Create relationship
        </button>
      </app-page-header>

      <section class="panel network">
        <app-filter-bar [hasActiveFilters]="hasActiveFilters()" (reset)="resetFilters()">
          <ng-container filters>
            @if (isPlatformAdmin()) {
              <app-party-picker
                class="centre"
                inputId="centreParty"
                ariaLabel="Centre on party"
                placeholder="Centre on a party"
                [value]="filterPivotRef()"
                [name]="filterPivotName()"
                (picked)="onCentrePicked($event)"
              />
            } @else {
              <span class="text-muted">Direct links of <span class="ref">{{ filterPivotRef() || 'your organization' }}</span></span>
            }
            <select class="form-control form-select" aria-label="Role" [ngModel]="filterRole()" (ngModelChange)="onRoleFilterChange($event)">
              <option value="">Any role</option>
              @for (role of roles; track role) {
                <option [value]="role">{{ role | label }}</option>
              }
            </select>
            <select class="form-control form-select" aria-label="Link type" [ngModel]="filterRelation()" (ngModelChange)="onRelationFilterChange($event)">
              <option value="">Any link type</option>
              @for (code of relationCodes; track code) {
                <option [value]="code">{{ code | label }}</option>
              }
            </select>
            <select class="form-control form-select" aria-label="Direction" [ngModel]="filterDirection()" (ngModelChange)="onDirectionChange($event)">
              <option value="BOTH">Both directions</option>
              <option value="OUTGOING">Outgoing links</option>
              <option value="INCOMING">Incoming links</option>
            </select>
            @if (isPlatformAdmin()) {
              <select class="form-control form-select" aria-label="Depth" [ngModel]="filterDepth()" (ngModelChange)="onDepthChange($event)">
                <option [ngValue]="1">1 step away</option>
                <option [ngValue]="2">2 steps away</option>
                <option [ngValue]="3">3 steps away</option>
                <option [ngValue]="4">4 steps away</option>
              </select>
            }
          </ng-container>
          <ng-container actions>
            <div class="segmented" role="group" aria-label="View">
              <button type="button" [attr.aria-pressed]="viewMode() === 'GRAPH'" (click)="viewMode.set('GRAPH')">Graph</button>
              <button type="button" [attr.aria-pressed]="viewMode() === 'LIST'" (click)="viewMode.set('LIST')">Table</button>
            </div>
            <button type="button" class="btn-icon" aria-label="Refresh" title="Refresh" [disabled]="loading()" (click)="loadNetworkGraph()">
              <app-icon name="refresh" />
            </button>
          </ng-container>
        </app-filter-bar>

        <div class="stage" [class.with-detail]="selectedPartyRef()">
          <div class="view">
            @if (loadFailed()) {
              <app-empty-state title="The network could not be loaded" description="The party service did not answer. Try again in a moment.">
                <button type="button" class="btn btn-secondary" (click)="loadNetworkGraph()">Try again</button>
              </app-empty-state>
            } @else if (loading() && !nodes().length) {
              <p class="loading" role="status"><span class="spinner"></span> Loading the network</p>
            } @else if (!nodes().length) {
              <app-empty-state title="No parties match" description="Clear the filters, or centre on a different party." />
            } @else if (viewMode() === 'GRAPH') {
              <app-network-graph
                [nodes]="nodes()"
                [edges]="edges()"
                [selectedRef]="selectedPartyRef()"
                [centreRef]="filterPivotRef()"
                (nodeSelect)="openDetailByRef($event)"
              />
            } @else {
              <div class="rows">
                <table class="table">
                  <thead>
                    <tr>
                      <th>Relationship</th>
                      <th>Roles</th>
                      <th>Status</th>
                      <th>Since</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (edge of edges(); track edge.referenceId) {
                      <tr>
                        <td>
                          <button type="button" class="link" (click)="openDetailByRef(edge.fromPartyReferenceId)">{{ edge.fromPartyName }}</button>&ngsp;
                          <span class="text-muted">{{ verb(edge.relationCode) }}</span>&ngsp;
                          <button type="button" class="link" (click)="openDetailByRef(edge.toPartyReferenceId)">{{ edge.toPartyName }}</button>
                        </td>
                        <td class="nowrap">{{ edge.fromRoleCode | label }} to {{ edge.toRoleCode | label | lowercase }}</td>
                        <td><app-status-badge [status]="edge.statusCode" /></td>
                        <td class="nowrap">{{ edge.effectiveFrom | date: 'd MMM y' }}</td>
                      </tr>
                    } @empty {
                      <tr>
                        <td colspan="4" class="table-empty">These parties have no links of this kind.</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>

          @if (selectedPartyRef(); as ref) {
            <aside class="detail" aria-label="Selected party">
              <div class="detail-head">
                <div>
                  <h2>{{ selectedPartyDetail()?.party?.displayName || nodeName(ref) }}</h2>
                  <span class="ref">{{ ref }}</span>
                </div>
                <button type="button" class="btn-icon" aria-label="Close" (click)="closeDetail()"><app-icon name="x" /></button>
              </div>

              <div class="detail-body">
                @if (detailLoading()) {
                  <app-skeleton [lines]="6" />
                } @else if (selectedPartyDetail(); as detail) {
                  <dl class="facts">
                    <div><dt>Status</dt><dd><app-status-badge [status]="detail.party.statusCode" /></dd></div>
                    <div><dt>Identity check</dt><dd>{{ detail.party.kycStatus | label }}</dd></div>
                    <div><dt>Type</dt><dd>{{ detail.party.typeCode | label }}</dd></div>
                    <div>
                      <dt>Roles</dt>
                      <dd>
                        @for (role of detail.roles; track role.roleCode; let last = $last) {
                          {{ role.roleCode | label }}{{ role.statusCode === 'ACTIVE' ? '' : ' (' + (role.statusCode | label | lowercase) + ')' }}{{ last ? '' : ', ' }}
                        } @empty {
                          None
                        }
                      </dd>
                    </div>
                  </dl>

                  <section>
                    <h3>Links</h3>
                    <ul>
                      @for (link of detailLinks(); track link.referenceId) {
                        <li>
                          <span class="text-muted">{{ link.before }}</span>&ngsp;
                          <button type="button" class="link" (click)="openDetailByRef(link.ref)">{{ link.name }}</button>&ngsp;
                          <span class="text-muted">{{ link.after }}</span>&ngsp;
                          @if (link.statusCode !== 'ACTIVE') {
                            <span class="tag">{{ link.statusCode | label }}</span>
                          }
                        </li>
                      } @empty {
                        <li class="text-muted">No links yet.</li>
                      }
                    </ul>
                  </section>

                  <section>
                    <h3>Users</h3>
                    <ul>
                      @for (user of detail.users; track user.referenceId) {
                        <li>
                          <span [class.ref]="!user.username">{{ user.username || user.userReferenceId }}</span>&ngsp;
                          <span class="text-muted">{{ user.relationCode | label | lowercase }}</span>&ngsp;
                          @if (user.statusCode !== 'ACTIVE') {
                            <span class="tag">{{ user.statusCode | label }}</span>
                          }
                        </li>
                      } @empty {
                        <li class="text-muted">No one can sign in for this party.</li>
                      }
                    </ul>
                  </section>
                } @else {
                  <div class="notice notice-danger">This party could not be loaded.</div>
                  <button type="button" class="btn btn-secondary btn-sm" (click)="openDetailByRef(ref)">Try again</button>
                }
              </div>

              <div class="detail-foot">
                <a class="btn btn-secondary btn-sm" [routerLink]="['/party/people', ref]">Open party</a>
                <button type="button" class="btn btn-secondary btn-sm" (click)="openAddRelationFromSelected()">Add link</button>
                @if (isPlatformAdmin() || ref === userPartyRef()) {
                  <button type="button" class="btn btn-ghost btn-sm" [disabled]="ref === filterPivotRef()" (click)="setPivotParty(ref)">Centre here</button>
                }
              </div>
            </aside>
          }
        </div>

        <div class="panel-foot legend">
          @for (family of legend(); track family.label) {
            <span class="key"><span class="swatch" [style.background]="family.colour"></span>{{ family.label }}</span>
          }
          <span class="count">{{ nodes().length }} parties ({{ partnerCount() }} {{ partnerCount() === 1 ? 'partner' : 'partners' }}), {{ edges().length }} links</span>
        </div>
      </section>

      <app-relation-modal [page]="this" />

      <app-modal [isOpen]="onboardModalOpen()" title="Add party" maxWidth="600px" (close)="onboardModalOpen.set(false)">
        <form id="onboardForm" class="form-fields" (ngSubmit)="commitOnboard()">
          <p class="form-hint field-wide">
            The party is active straight away and linked to the platform. Use
            <a routerLink="/party/people/create">Create party</a> when it needs checks first.
          </p>
          <div class="form-group field-wide">
            <label class="form-label" for="onbName">Name<span class="required">*</span></label>
            <input
              id="onbName"
              name="name"
              type="text"
              class="form-control"
              [class.is-invalid]="onboardSubmitted() && !onboardName.trim()"
              [(ngModel)]="onboardName"
            />
            @if (onboardSubmitted() && !onboardName.trim()) {
              <span class="form-error">Enter the person's or organization's name.</span>
            }
          </div>
          <div class="form-group">
            <label class="form-label" for="onbType">Type<span class="required">*</span></label>
            <select id="onbType" name="type" class="form-control form-select" [(ngModel)]="onboardType">
              <option value="ENTITY">Organization</option>
              <option value="PERSON">Person</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="onbRole">Role<span class="required">*</span></label>
            <select id="onbRole" name="role" class="form-control form-select" [(ngModel)]="onboardRole">
              @for (role of onboardRoles; track role) {
                <option [value]="role">{{ role | label }}</option>
              }
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="onbRel">Link to the platform</label>
            <select id="onbRel" name="rel" class="form-control form-select" [(ngModel)]="onboardPlatformRel">
              <option value="ONBOARDS">Platform onboards it</option>
              <option value="MANAGES">Platform manages it</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="onbParent">Represented by partner</label>
            <app-party-picker
              inputId="onbParent"
              placeholder="Optional"
              [value]="onboardParentPartner"
              [name]="onboardParentName"
              [locked]="!isPlatformAdmin() && !!userPartyRef()"
              (picked)="pickParent($event)"
            />
          </div>
          <div class="form-group">
            <label class="form-label" for="onbEmail">Contact email</label>
            <input
              id="onbEmail"
              name="email"
              type="email"
              class="form-control"
              [class.is-invalid]="onboardSubmitted() && !emailOk()"
              [(ngModel)]="onboardEmail"
            />
            @if (onboardSubmitted() && !emailOk()) {
              <span class="form-error">Use the form name&#64;example.com.</span>
            }
          </div>
          <div class="form-group">
            <label class="form-label" for="onbUser">Owner's user reference</label>
            <input id="onbUser" name="user" type="text" class="form-control font-mono" placeholder="USR…" [(ngModel)]="onboardUserRef" />
            <span class="form-hint">Lets this user act for the party.</span>
          </div>
        </form>
        <ng-container footer>
          <button type="button" class="btn btn-secondary" (click)="onboardModalOpen.set(false)">Cancel</button>
          <button type="submit" form="onboardForm" class="btn btn-primary" [disabled]="onboarding()">
            @if (onboarding()) {
              <span class="spinner"></span>
            }
            Add party
          </button>
        </ng-container>
      </app-modal>
    </div>
  `,
  styles: [
    `
      .centre { flex: 0 1 220px; }
      .stage { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); height: max(460px, calc(100vh - 334px)); }
      .stage.with-detail { grid-template-columns: minmax(0, 1fr) 320px; }
      .view { min-width: 0; min-height: 0; }
      .rows { height: 100%; overflow: auto; }
      .rows td:first-child { min-width: 260px; }
      .rows th { position: sticky; top: 0; z-index: 1; }
      .loading { display: flex; gap: var(--space-2); align-items: center; justify-content: center; height: 100%; max-width: none; margin: 0; color: var(--text-muted); }
      .nowrap { white-space: nowrap; }
      .link { padding: 0; border: 0; background: none; color: var(--text-primary); font: inherit; font-weight: 550; text-align: left; cursor: pointer; }
      .link:hover { color: var(--color-primary); text-decoration: underline; }
      .detail { display: flex; flex-direction: column; min-height: 0; border-left: 1px solid var(--border-default); background: var(--bg-surface); }
      .detail-head { display: flex; justify-content: space-between; gap: var(--space-2); padding: var(--space-4) var(--space-3) var(--space-3) var(--space-5); }
      .detail h2 { font-size: var(--font-size-lg); overflow-wrap: anywhere; }
      .detail h3 { margin-bottom: var(--space-1); font-size: var(--font-size-base); font-weight: 600; }
      .detail .facts { grid-template-columns: 1fr 1fr; gap: var(--space-3); }
      .detail-body { display: flex; flex: 1; flex-direction: column; gap: var(--space-5); padding: var(--space-1) var(--space-5) var(--space-5); overflow-y: auto; }
      .detail ul { margin: 0; padding: 0; list-style: none; }
      .detail li { padding: 6px 0; }
      .detail li + li { border-top: 1px solid var(--border-subtle); }
      .detail-foot { display: flex; flex-wrap: wrap; gap: var(--space-2); padding: var(--space-3) var(--space-5); border-top: 1px solid var(--border-subtle); }
      .legend { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-5); font-size: var(--font-size-sm); color: var(--text-secondary); }
      .key { display: inline-flex; align-items: center; gap: 6px; }
      .swatch { width: 16px; height: 3px; border-radius: 2px; }
      .count { margin-left: auto; color: var(--text-muted); }
      @media (max-width: 860px) {
        .stage.with-detail { grid-template-columns: minmax(0, 1fr); }
        .detail { position: absolute; inset: 0; z-index: 2; border-left: 0; }
        .count { margin-left: 0; }
      }
      @media (max-width: 640px) {
        /* Let the filters use the full row, with the view switch below them. */
        :host ::ng-deep .filter-bar .filter-controls { flex-basis: 100%; }
        :host ::ng-deep .filter-bar .filter-controls > * { flex: 1 1 130px; max-width: none; }
        :host ::ng-deep .filter-bar .filter-controls > :is(app-party-picker, app-search-bar) { flex-basis: 100%; }
      }
    `,
  ],
})
export class PartyNetworkComponent extends RelationFormPage implements OnInit {
  readonly roles = ROLE_CODES;
  readonly onboardRoles = ROLE_CODES.filter((r) => r !== 'PLATFORM');
  readonly relationCodes = RELATION_FILTERS;
  readonly verb = relationVerb;

  readonly isPlatformAdmin = computed(() => this.partyService.isPlatformAdmin());
  readonly userPartyRef = signal<string | null>(null);

  readonly nodes = signal<NetworkNode[]>([]);
  readonly edges = signal<NetworkEdge[]>([]);
  readonly loading = signal<boolean>(false);
  readonly loadFailed = signal<boolean>(false);
  readonly viewMode = signal<'GRAPH' | 'LIST'>('GRAPH');

  readonly filterPivotRef = signal<string>('');
  readonly filterPivotName = signal<string>('');
  readonly filterRole = signal<string>('');
  readonly filterRelation = signal<string>('');
  readonly filterDirection = signal<Direction>('BOTH');
  readonly filterDepth = signal<number>(2);
  readonly hasActiveFilters = computed(
    () =>
      !!this.filterRole() ||
      !!this.filterRelation() ||
      this.filterDirection() !== 'BOTH' ||
      (this.isPlatformAdmin() && (!!this.filterPivotRef() || this.filterDepth() !== 2)),
  );

  readonly selectedPartyRef = signal<string | null>(null);
  readonly selectedPartyDetail = signal<PartyNetworkDetailResponse | null>(null);
  readonly detailLoading = signal<boolean>(false);

  readonly onboardModalOpen = signal<boolean>(false);
  readonly onboarding = signal<boolean>(false);
  readonly onboardSubmitted = signal<boolean>(false);
  onboardName = '';
  onboardType: PartyType = 'ENTITY';
  onboardRole: PartyRoleType = 'SELLER';
  onboardPlatformRel = 'ONBOARDS';
  onboardParentPartner = '';
  onboardParentName = '';
  onboardEmail = '';
  onboardUserRef = '';

  readonly partnerCount = computed(() => this.nodes().filter((n) => n.primaryRole === 'PARTNER').length);
  readonly legend = computed(() => {
    const used = new Set(this.edges().map((e) => familyIndex(e.relationCode)));
    return RELATION_FAMILIES.filter((_, i) => used.has(i));
  });
  readonly detailLinks = computed(() => {
    const detail = this.selectedPartyDetail();
    if (!detail) return [];
    const out = (detail.outgoingRelations ?? []).map((r) => ({
      ...r,
      before: relationVerb(r.relationCode),
      ref: r.toPartyReferenceId,
      name: r.toPartyName || r.toPartyReferenceId,
      after: '',
    }));
    const incoming = (detail.incomingRelations ?? []).map((r) => ({
      ...r,
      before: '',
      ref: r.fromPartyReferenceId,
      name: r.fromPartyName || r.fromPartyReferenceId,
      after: `${relationVerb(r.relationCode)} it`,
    }));
    return [...out, ...incoming];
  });

  private search?: Subscription;
  private detailRequest?: Subscription;

  ngOnInit(): void {
    this.partyService.getCurrentUserPartyReferenceId().subscribe((ref) => {
      this.userPartyRef.set(ref);
      if (!this.isPlatformAdmin()) {
        this.filterPivotRef.set(ref ?? '');
        this.filterDepth.set(1);
      }
      this.loadNetworkGraph();
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (!this.createModalOpen() && !this.onboardModalOpen()) this.closeDetail();
  }

  loadNetworkGraph(): void {
    this.search?.unsubscribe();
    this.loading.set(true);
    this.loadFailed.set(false);

    const isAdmin = this.isPlatformAdmin();
    const pivot = (isAdmin ? '' : this.userPartyRef()) || this.filterPivotRef();
    const role = this.filterRole();
    const req: PartyNetworkSearchRequest = {
      partyReferenceId: pivot || undefined,
      roleCode: role || undefined,
      relationCode: this.filterRelation() || undefined,
      direction: this.filterDirection(),
      depth: isAdmin ? this.filterDepth() : 1,
      statusCode: 'ACTIVE',
    };

    this.search = this.partyService.searchNetwork(req).subscribe({
      next: (res) => {
        this.loading.set(false);
        let nodes = res.data?.nodes || [];
        let edges = res.data?.edges || [];

        // Defense in depth: non-admins only ever see links that touch their own organization.
        if (!isAdmin && pivot) {
          edges = edges.filter((e) => e.fromPartyReferenceId === pivot || e.toPartyReferenceId === pivot);
          nodes = this.linkedNodes(nodes, edges, (n) => n.referenceId === pivot);
        }
        // The service ignores roleCode, so narrow to parties in that role and what they link to.
        if (role) {
          const inRole = (n: NetworkNode) => n.primaryRole === role || !!n.allRoles?.includes(role);
          const refs = new Set(nodes.filter(inRole).map((n) => n.referenceId));
          edges = edges.filter((e) => refs.has(e.fromPartyReferenceId) || refs.has(e.toPartyReferenceId));
          nodes = this.linkedNodes(nodes, edges, inRole);
        }
        this.nodes.set(nodes);
        this.edges.set(edges);
      },
      error: () => {
        this.loading.set(false);
        this.loadFailed.set(true);
        this.nodes.set([]);
        this.edges.set([]);
      },
    });
  }

  private linkedNodes(nodes: NetworkNode[], edges: NetworkEdge[], keep: (n: NetworkNode) => boolean): NetworkNode[] {
    const linked = new Set(edges.flatMap((e) => [e.fromPartyReferenceId, e.toPartyReferenceId]));
    return nodes.filter((n) => keep(n) || linked.has(n.referenceId));
  }

  onCentrePicked(party: PartySummary | null): void {
    this.filterPivotRef.set(party?.referenceId ?? '');
    this.filterPivotName.set(party?.displayName ?? '');
    this.loadNetworkGraph();
  }

  onRoleFilterChange(role: string): void {
    this.filterRole.set(role);
    this.loadNetworkGraph();
  }

  onRelationFilterChange(code: string): void {
    this.filterRelation.set(code);
    this.loadNetworkGraph();
  }

  onDirectionChange(direction: Direction): void {
    this.filterDirection.set(direction);
    this.loadNetworkGraph();
  }

  onDepthChange(depth: number): void {
    this.filterDepth.set(depth);
    this.loadNetworkGraph();
  }

  resetFilters(): void {
    if (this.isPlatformAdmin()) {
      this.filterPivotRef.set('');
      this.filterPivotName.set('');
      this.filterDepth.set(2);
    }
    this.filterRole.set('');
    this.filterRelation.set('');
    this.filterDirection.set('BOTH');
    this.loadNetworkGraph();
  }

  setPivotParty(ref: string): void {
    if (!this.isPlatformAdmin() && ref !== this.userPartyRef()) {
      this.notification.warning('You can only explore your own organization and its direct links.');
      return;
    }
    this.filterPivotRef.set(ref);
    this.filterPivotName.set(this.selectedPartyDetail()?.party?.displayName ?? this.nodeName(ref));
    this.loadNetworkGraph();
  }

  nodeName(ref: string): string {
    return this.nodes().find((n) => n.referenceId === ref)?.displayName ?? ref;
  }

  openDetailByRef(ref: string): void {
    this.detailRequest?.unsubscribe();
    this.selectedPartyRef.set(ref);
    this.selectedPartyDetail.set(null);
    this.detailLoading.set(true);
    this.detailRequest = this.partyService.getNetworkDetail(ref).subscribe({
      next: (res) => {
        this.detailLoading.set(false);
        this.selectedPartyDetail.set(res.data || null);
      },
      error: () => this.detailLoading.set(false),
    });
  }

  closeDetail(): void {
    this.detailRequest?.unsubscribe();
    this.selectedPartyRef.set(null);
    this.selectedPartyDetail.set(null);
  }

  openCreateRelationModal(): void {
    this.openRelationForm();
  }

  openAddRelationFromSelected(): void {
    const ref = this.selectedPartyRef();
    if (!ref) return;
    const detail = this.selectedPartyDetail();
    this.openRelationForm({
      ref,
      name: detail?.party?.displayName ?? this.nodeName(ref),
      role: this.nodes().find((n) => n.referenceId === ref)?.primaryRole ?? detail?.roles?.[0]?.roleCode,
    });
  }

  protected validate(req: ValidateNetworkRelationRequest) {
    return this.partyService.validateNetworkRelation(req);
  }

  protected relationCreated(): void {
    this.loadNetworkGraph();
    const ref = this.selectedPartyRef();
    if (ref) this.openDetailByRef(ref);
  }

  openOnboardModal(): void {
    this.onboardName = '';
    this.onboardType = 'ENTITY';
    this.onboardRole = 'SELLER';
    this.onboardPlatformRel = 'ONBOARDS';
    this.onboardParentPartner = (!this.isPlatformAdmin() && this.userPartyRef()) || '';
    this.onboardParentName = '';
    this.onboardEmail = '';
    this.onboardUserRef = '';
    this.onboardSubmitted.set(false);
    this.onboardModalOpen.set(true);
  }

  pickParent(party: PartySummary | null): void {
    this.onboardParentPartner = party?.referenceId ?? '';
    this.onboardParentName = party?.displayName ?? '';
  }

  emailOk(): boolean {
    const email = this.onboardEmail.trim();
    return !email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  commitOnboard(): void {
    this.onboardSubmitted.set(true);
    if (this.onboarding() || !this.onboardName.trim() || !this.emailOk()) return;

    this.onboarding.set(true);
    const req: OnboardPartyRequest = {
      partyName: this.onboardName.trim(),
      partyType: this.onboardType,
      roleCode: this.onboardRole,
      relationWithPlatform: this.onboardPlatformRel,
      parentPartnerReferenceId: this.onboardParentPartner.trim() || undefined,
      email: this.onboardEmail.trim() || undefined,
      adminUserReferenceId: this.onboardUserRef.trim() || undefined,
    };

    this.partyService.onboardParty(req).subscribe({
      next: (res) => {
        this.onboarding.set(false);
        this.onboardModalOpen.set(false);
        this.notification.success(`${req.partyName} was added to the network`, 'Party added');
        if (res.data?.referenceId && this.isPlatformAdmin()) {
          this.filterPivotRef.set(res.data.referenceId);
          this.filterPivotName.set(req.partyName);
        }
        this.loadNetworkGraph();
      },
      error: (err) => {
        this.onboarding.set(false);
        this.notification.error(err.error?.message || 'The party could not be added', 'Not added');
      },
    });
  }
}
