import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PartyService } from '../../../core/services/party.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PartySummary, PartySearchRequest, PartyStatusRequest, AssignPartyRoleRequest } from '../../../core/models/party.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';

@Component({
  selector: 'app-party-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    FilterBarComponent,
    SearchBarComponent,
    DataTableComponent,
    StatusBadgeComponent,
    ModalComponent
  ],
  template: `
    <div class="party-list-page animate-fade-in">
      <app-page-header
        title="Parties & Organizations"
        subtitle="Directory of platform participants, enterprise sellers, creators, partners, and legal entities"
        [breadcrumbs]="[{ label: 'Dashboard', url: '/party/dashboard' }, { label: 'Parties' }]"
      >
        <div class="header-actions">
          <a routerLink="/party/relationships" class="btn btn-secondary btn-sm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
              <circle cx="18" cy="5" r="3"/>
              <circle cx="6" cy="12" r="3"/>
              <circle cx="18" cy="19" r="3"/>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
              <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
            </svg>
            Relationships
          </a>
          <a routerLink="/party/onboarding" class="btn btn-secondary btn-sm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
            </svg>
            Drop-Off Pipeline
          </a>
          <a routerLink="/party/people/create" class="btn btn-primary btn-sm">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Register Party (Workflow)
          </a>
        </div>
      </app-page-header>

      @if (!isPlatformAdmin() && userPartyRef()) {
        <div class="scoping-alert surface-card">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="alert-icon-svg">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="16" x2="12" y2="12"></line>
            <line x1="12" y1="8" x2="12.01" y2="8"></line>
          </svg>
          <span>Direct Network Directory: Displaying your organization (<strong>{{ userPartyRef() }}</strong>) and directly linked partners.</span>
        </div>
      }

      <!-- Multi-Filter Bar -->
      <app-filter-bar
        [hasActiveFilters]="!!searchText() || !!selectedType() || !!selectedRole() || !!selectedStatus()"
        (reset)="onResetFilters()"
      >
        <div filters class="filters-group">
          <app-search-bar
            placeholder="Search by party name, legal name, or refId..."
            [value]="searchText()"
            (searchChange)="onSearchChange($event)"
          ></app-search-bar>

          <select
            class="form-control form-select filter-select"
            [ngModel]="selectedType()"
            (ngModelChange)="onTypeFilterChange($event)"
            aria-label="Filter by Party Type"
          >
            <option value="">All Types</option>
            <option value="PERSON">Person</option>
            <option value="ENTITY">Legal Entity</option>
          </select>

          <select
            class="form-control form-select filter-select"
            [ngModel]="selectedRole()"
            (ngModelChange)="onRoleFilterChange($event)"
            aria-label="Filter by Business Role"
          >
            <option value="">All Roles</option>
            <option value="CUSTOMER">Customer</option>
            <option value="SELLER">Seller</option>
            <option value="PARTNER">Partner</option>
            <option value="CREATOR">Creator</option>
            <option value="INFLUENCER">Influencer</option>
          </select>

          <select
            class="form-control form-select filter-select"
            [ngModel]="selectedStatus()"
            (ngModelChange)="onStatusFilterChange($event)"
            aria-label="Filter by Lifecycle Status"
          >
            <option value="">All Statuses</option>
            <option value="DRAFT">Draft</option>
            <option value="KYC_PENDING">KYC Pending</option>
            <option value="VERIFIED">Verified</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="TERMINATED">Terminated</option>
          </select>
        </div>
      </app-filter-bar>

      <!-- Reusable Data Table Component -->
      <app-data-table
        [columns]="columns"
        [data]="parties()"
        [loading]="loading()"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        emptyTitle="No parties found"
        emptyDescription="No participant records match the current filter criteria."
        (pageChange)="onPageChange($event)"
        (sizeChange)="onSizeChange($event)"
      >
        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('referenceId') {
              <a [routerLink]="['/party/people', row.referenceId]" class="font-mono party-ref-link">
                {{ val }}
              </a>
            }
            @case ('displayName') {
              <div class="party-title-cell">
                <span class="party-name-primary">{{ row.displayName }}</span>
                @if (row.legalName) {
                  <span class="party-legal-sub">{{ row.legalName }}</span>
                }
              </div>
            }
            @case ('typeCode') {
              <app-status-badge [status]="val"></app-status-badge>
            }
            @case ('roleCodes') {
              <div class="roles-flex">
                @for (role of row.roleCodes; track role) {
                  <app-status-badge [status]="role"></app-status-badge>
                }
                @if (!row.roleCodes || row.roleCodes.length === 0) {
                  <span class="text-muted text-xs">&mdash;</span>
                }
              </div>
            }
            @case ('kycStatus') {
              <app-status-badge [status]="val"></app-status-badge>
            }
            @case ('statusCode') {
              <app-status-badge [status]="val"></app-status-badge>
            }
            @case ('workflowStep') {
              <span class="badge-step">{{ val }}</span>
            }
            @case ('createdAt') {
              <span class="text-xs text-secondary">{{ val | date:'MMM d, y, h:mm a' }}</span>
            }
            @case ('actions') {
              <div class="actions-group">
                <a [routerLink]="['/party/people', row.referenceId]" class="btn-action" title="View Detail">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                </a>
                <button
                  type="button"
                  class="btn-action"
                  (click)="openRoleModal(row)"
                  title="Assign Business Role"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                  </svg>
                </button>
                <button
                  type="button"
                  class="btn-action"
                  (click)="openStatusModal(row)"
                  title="Update Lifecycle Status"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                  </svg>
                </button>
              </div>
            }
          }
        </ng-template>
      </app-data-table>

      <!-- Status Update Modal -->
      <app-modal
        [isOpen]="statusModalOpen()"
        title="Update Lifecycle Status"
        maxWidth="460px"
        (close)="statusModalOpen.set(false)"
      >
        <div class="modal-body-content">
          <p class="modal-instruction">
            Updating status for <strong>{{ activeParty()?.displayName }}</strong>
            (<span class="font-mono">{{ activeParty()?.referenceId }}</span>).
          </p>

          <div class="form-group">
            <label for="newStatusCode" class="form-label">New Status</label>
            <select
              id="newStatusCode"
              class="form-control form-select"
              [(ngModel)]="newStatus"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="KYC_PENDING">KYC_PENDING</option>
              <option value="VERIFIED">VERIFIED</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
              <option value="TERMINATED">TERMINATED</option>
            </select>
          </div>

          <div class="form-group">
            <label for="statusReason" class="form-label">Reason / Notes</label>
            <textarea
              id="statusReason"
              class="form-control"
              rows="3"
              placeholder="Provide reason for governance audit log..."
              [(ngModel)]="statusReason"
            ></textarea>
          </div>
        </div>

        <div footer class="modal-footer-actions">
          <button type="button" class="btn btn-secondary" (click)="statusModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" [disabled]="submitting()" (click)="confirmStatusUpdate()">
            Save Status
          </button>
        </div>
      </app-modal>

      <!-- Assign Role Modal -->
      <app-modal
        [isOpen]="roleModalOpen()"
        title="Assign Business Role"
        maxWidth="460px"
        (close)="roleModalOpen.set(false)"
      >
        <div class="modal-body-content">
          <p class="modal-instruction">
            Assign an additional commercial role to <strong>{{ activeParty()?.displayName }}</strong>.
          </p>

          <div class="form-group">
            <label for="roleCode" class="form-label">Role Code</label>
            <select
              id="roleCode"
              class="form-control form-select"
              [(ngModel)]="selectedRoleToAssign"
            >
              <option value="CUSTOMER">CUSTOMER</option>
              <option value="SELLER">SELLER</option>
              <option value="PARTNER">PARTNER</option>
              <option value="CREATOR">CREATOR</option>
              <option value="INFLUENCER">INFLUENCER</option>
            </select>
          </div>
        </div>

        <div footer class="modal-footer-actions">
          <button type="button" class="btn btn-secondary" (click)="roleModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" [disabled]="submitting()" (click)="confirmAssignRole()">
            Assign Role
          </button>
        </div>
      </app-modal>
    </div>
  `,
  styles: [`
    .party-list-page {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
      max-width: 1600px;
      margin: 0 auto;
    }

    .scoping-alert {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-4);
      background: rgba(16, 185, 129, 0.08);
      border: 1px solid rgba(16, 185, 129, 0.3);
      border-radius: var(--radius-lg);
      font-size: var(--font-size-sm);
      color: var(--text-primary);

      .alert-icon-svg {
        width: 18px;
        height: 18px;
        color: #10b981;
        flex-shrink: 0;
      }
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .btn-icon-svg {
      width: 15px;
      height: 15px;
      margin-right: 6px;
    }

    .filters-group {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
      width: 100%;
    }

    .filter-select {
      min-width: 140px;
      height: 38px;
    }

    .party-ref-link {
      color: var(--color-primary);
      text-decoration: none;
      font-weight: var(--font-weight-medium);
      font-size: var(--font-size-xs);

      &:hover {
        text-decoration: underline;
      }
    }

    .party-title-cell {
      display: flex;
      flex-direction: column;
    }

    .party-name-primary {
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .party-legal-sub {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
    }

    .roles-flex {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .badge-step {
      font-size: 11px;
      font-weight: 600;
      color: var(--text-secondary);
      background: var(--bg-surface-elevated);
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-subtle);
    }

    .actions-group {
      display: flex;
      align-items: center;
      gap: var(--space-1);
    }

    .btn-action {
      background: transparent;
      border: none;
      color: var(--text-secondary);
      padding: 6px;
      border-radius: var(--radius-sm);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all var(--transition-fast);

      svg {
        width: 16px;
        height: 16px;
      }

      &:hover {
        background: var(--bg-surface-elevated);
        color: var(--color-primary);
      }
    }

    .modal-body-content {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .modal-instruction {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      margin: 0;
    }

    .modal-footer-actions {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-3);
    }
  `]
})
export class PartyListComponent implements OnInit {
  private readonly partyService = inject(PartyService);
  private readonly notification = inject(NotificationService);

  readonly isPlatformAdmin = computed(() => this.partyService.isPlatformAdmin());
  readonly userPartyRef = signal<string | null>(null);

  readonly parties = signal<PartySummary[]>([]);
  readonly loading = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);

  // Pagination
  readonly page = signal<number>(0);
  readonly size = signal<number>(10);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);

  // Filter signals
  readonly searchText = signal<string>('');
  readonly selectedType = signal<string>('');
  readonly selectedRole = signal<string>('');
  readonly selectedStatus = signal<string>('');

  // Modals
  readonly statusModalOpen = signal<boolean>(false);
  readonly roleModalOpen = signal<boolean>(false);
  readonly activeParty = signal<PartySummary | null>(null);

  newStatus = 'ACTIVE';
  statusReason = '';
  selectedRoleToAssign = 'SELLER';

  readonly columns: TableColumn[] = [
    { key: 'referenceId', label: 'REF ID', sortable: false, width: '130px' },
    { key: 'displayName', label: 'PARTY / LEGAL NAME', sortable: false },
    { key: 'typeCode', label: 'TYPE', sortable: false, width: '90px' },
    { key: 'roleCodes', label: 'ROLES', sortable: false },
    { key: 'kycStatus', label: 'KYC', sortable: false, width: '110px' },
    { key: 'statusCode', label: 'STATUS', sortable: false, width: '100px' },
    { key: 'workflowStep', label: 'STEP', sortable: false, width: '100px' },
    { key: 'createdAt', label: 'CREATED AT', sortable: false, width: '160px' },
    { key: 'actions', label: 'ACTIONS', sortable: false, width: '100px' }
  ];

  ngOnInit(): void {
    this.partyService.getCurrentUserPartyReferenceId().subscribe(ref => {
      this.userPartyRef.set(ref);
      this.loadParties();
    });
  }

  loadParties(): void {
    this.loading.set(true);

    const isAdm = this.isPlatformAdmin();
    const userRef = this.userPartyRef() || this.partyService.currentUserPartyRef();

    const req: PartySearchRequest = {
      page: this.page(),
      size: this.size(),
      query: this.searchText() || undefined,
      typeCode: this.selectedType() || undefined,
      roleCode: this.selectedRole() || undefined,
      statusCode: this.selectedStatus() || undefined,
      sortBy: 'created_at',
      sortDirection: 'DESC',
      linkedPartyReferenceId: !isAdm ? (userRef || undefined) : undefined
    };

    this.partyService.searchParties(req).subscribe({
      next: (res) => {
        if (res.data) {
          this.parties.set(res.data.items || res.data.content || []);
          this.totalElements.set(res.data.totalElements);
          this.totalPages.set(res.data.totalPages);
        }
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.notification.error('Failed to load parties. Please ensure party service is reachable.', 'Load Error');
      }
    });
  }

  onSearchChange(text: string): void {
    this.searchText.set(text);
    this.page.set(0);
    this.loadParties();
  }

  onTypeFilterChange(type: string): void {
    this.selectedType.set(type);
    this.page.set(0);
    this.loadParties();
  }

  onRoleFilterChange(role: string): void {
    this.selectedRole.set(role);
    this.page.set(0);
    this.loadParties();
  }

  onStatusFilterChange(status: string): void {
    this.selectedStatus.set(status);
    this.page.set(0);
    this.loadParties();
  }

  onResetFilters(): void {
    this.searchText.set('');
    this.selectedType.set('');
    this.selectedRole.set('');
    this.selectedStatus.set('');
    this.page.set(0);
    this.loadParties();
  }

  onPageChange(newPage: number): void {
    this.page.set(newPage);
    this.loadParties();
  }

  onSizeChange(newSize: number): void {
    this.size.set(newSize);
    this.page.set(0);
    this.loadParties();
  }

  openStatusModal(party: PartySummary): void {
    this.activeParty.set(party);
    this.newStatus = party.statusCode;
    this.statusReason = '';
    this.statusModalOpen.set(true);
  }

  confirmStatusUpdate(): void {
    const party = this.activeParty();
    if (!party) return;

    this.submitting.set(true);
    const req: PartyStatusRequest = {
      referenceId: party.referenceId,
      statusCode: this.newStatus,
      reason: this.statusReason,
      version: 0
    };

    this.partyService.updateStatus(req).subscribe({
      next: () => {
        this.submitting.set(false);
        this.statusModalOpen.set(false);
        this.notification.success(`Party status updated to ${this.newStatus}`, 'Status Updated');
        this.loadParties();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Failed to update party status', 'Update Error');
      }
    });
  }

  openRoleModal(party: PartySummary): void {
    this.activeParty.set(party);
    this.selectedRoleToAssign = 'SELLER';
    this.roleModalOpen.set(true);
  }

  confirmAssignRole(): void {
    const party = this.activeParty();
    if (!party) return;

    this.submitting.set(true);
    const req: AssignPartyRoleRequest = {
      partyReferenceId: party.referenceId,
      roleCode: this.selectedRoleToAssign
    };

    this.partyService.assignRole(req).subscribe({
      next: () => {
        this.submitting.set(false);
        this.roleModalOpen.set(false);
        this.notification.success(`Role ${this.selectedRoleToAssign} assigned successfully`, 'Role Assigned');
        this.loadParties();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notification.error(err.error?.message || 'Failed to assign role', 'Role Assignment Error');
      }
    });
  }
}
