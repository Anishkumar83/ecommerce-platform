import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { PartySearchRequest, PartySummary } from '../../../core/models/party.models';
import { NotificationService } from '../../../core/services/notification.service';
import { PartyService } from '../../../core/services/party.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { kycLabel, PARTY_ROLES, PARTY_STATUSES, statusLabel, typeLabel } from './party-labels';

@Component({
  selector: 'app-party-list',
  standalone: true,
  imports: [
    AvatarComponent,
    DatePipe,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    FilterBarComponent,
    SearchBarComponent,
    DataTableComponent,
    StatusBadgeComponent,
    ModalComponent,
    IconComponent,
    LabelPipe,
  ],
  template: `
    <div class="page">
      <app-page-header
        [title]="organizationsOnly ? 'Organizations' : 'People and organizations'"
        subtitle="Everyone the platform does business with, and the roles they hold."
      >
        <a routerLink="/party/people/create" class="btn btn-primary">
          <app-icon name="plus" />
          Add party
        </a>
      </app-page-header>

      @if (!isPlatformAdmin() && userPartyRef()) {
        <div class="notice">
          <span>
            You see your own organization (<span class="font-mono">{{ userPartyRef() }}</span
            >) and the parties linked to it.
          </span>
        </div>
      }

      @if (loadError()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ loadError() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="loadParties()">Try again</button>
        </div>
      } @else {
        <app-data-table
          [columns]="columns"
          [data]="parties()"
          [loading]="loading()"
          [rowClickable]="true"
          [page]="page()"
          [size]="size()"
          [totalElements]="totalElements()"
          [totalPages]="totalPages()"
          emptyTitle="No parties match"
          emptyDescription="Try a different name or clear the filters."
          (rowClick)="open($event)"
          (pageChange)="onPageChange($event)"
          (sizeChange)="onSizeChange($event)"
        >
          <app-filter-bar toolbar [hasActiveFilters]="hasFilters()" (reset)="onResetFilters()">
            <ng-container filters>
              <app-search-bar
                placeholder="Name, legal name or reference"
                [value]="searchText()"
                (searchChange)="onSearchChange($event)"
              />
              <select
                class="form-control form-select"
                [ngModel]="selectedType()"
                (ngModelChange)="onTypeFilterChange($event)"
                aria-label="Type"
              >
                <option value="">Any type</option>
                <option value="PERSON">Person</option>
                <option value="ENTITY">Organization</option>
              </select>
              <select
                class="form-control form-select"
                [ngModel]="selectedRole()"
                (ngModelChange)="onRoleFilterChange($event)"
                aria-label="Role"
              >
                <option value="">Any role</option>
                @for (role of roles; track role.value) {
                  <option [value]="role.value">{{ role.label }}</option>
                }
                <option value="PLATFORM">Platform</option>
              </select>
              <select
                class="form-control form-select"
                [ngModel]="selectedStatus()"
                (ngModelChange)="onStatusFilterChange($event)"
                aria-label="Status"
              >
                <option value="">Any status</option>
                @for (status of statuses; track status.value) {
                  <option [value]="status.value">{{ status.label }}</option>
                }
              </select>
            </ng-container>
          </app-filter-bar>

          <ng-template #cellTemplate let-val let-row="row" let-col="column">
            @switch (col.key) {
              @case ('displayName') {
                <span class="person">
                  <app-avatar [name]="row.displayName" [squared]="row.typeCode === 'ENTITY'" />
                  <span>
                    <a
                      class="cell-main"
                      [routerLink]="['/party/people', row.referenceId]"
                      (click)="$event.stopPropagation()"
                      >{{ row.displayName }}</a
                    >
                    <span class="cell-sub ref">{{ row.referenceId }}</span>
                  </span>
                </span>
              }
              @case ('typeCode') {
                <span class="tag">{{ typeLabel(val) }}</span>
              }
              @case ('roleCodes') {
                <span class="flex flex-wrap gap-1">
                  @for (role of row.roleCodes; track role) {
                    <span class="tag">{{ role | label }}</span>
                  } @empty {
                    <span class="text-muted">No roles</span>
                  }
                </span>
              }
              @case ('statusCode') {
                <app-status-badge [status]="val" [customLabel]="statusLabel(val)" />
                @if (row.kycStatus === 'REJECTED' || (row.kycStatus === 'PENDING' && val !== 'KYC_PENDING')) {
                  <span class="cell-sub">{{ kycLabel(row.kycStatus) }}</span>
                }
              }
              @case ('createdAt') {
                <span class="nowrap">{{ val | date: 'd MMM y, HH:mm' }}</span>
              }
              @case ('actions') {
                <span class="flex justify-end">
                  <button
                    type="button"
                    class="btn-icon"
                    (click)="openRoleModal(row); $event.stopPropagation()"
                    [attr.aria-label]="'Assign a role to ' + row.displayName"
                    title="Assign role"
                  >
                    <app-icon name="roles" />
                  </button>
                  <button
                    type="button"
                    class="btn-icon"
                    (click)="openStatusModal(row); $event.stopPropagation()"
                    [attr.aria-label]="'Change status of ' + row.displayName"
                    title="Change status"
                  >
                    <app-icon name="lock" />
                  </button>
                </span>
              }
            }
          </ng-template>
        </app-data-table>
      }

      <app-modal
        [isOpen]="statusModalOpen()"
        title="Change status"
        maxWidth="440px"
        (close)="statusModalOpen.set(false)"
      >
        <div class="flex flex-col gap-5">
          <div class="form-group">
            <label for="newStatusCode" class="form-label">Status for {{ activeParty()?.displayName }}</label>
            <select id="newStatusCode" class="form-control form-select" [(ngModel)]="newStatus">
              @for (status of statuses; track status.value) {
                <option [value]="status.value">{{ status.label }}</option>
              }
            </select>
          </div>
          <div class="form-group">
            <label for="statusReason" class="form-label">Reason</label>
            <textarea id="statusReason" class="form-control" rows="3" [(ngModel)]="statusReason"></textarea>
            <span class="form-hint">Kept in the party's history.</span>
          </div>
        </div>
        <ng-container footer>
          <button type="button" class="btn btn-secondary" (click)="statusModalOpen.set(false)">Cancel</button>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="submitting() || activeVersion() === null"
            (click)="confirmStatusUpdate()"
          >
            @if (submitting()) {
              <span class="spinner"></span>
            }
            Change status
          </button>
        </ng-container>
      </app-modal>

      <app-modal [isOpen]="roleModalOpen()" title="Assign role" maxWidth="440px" (close)="roleModalOpen.set(false)">
        @if (assignableRoles().length) {
          <div class="form-group">
            <label for="roleCode" class="form-label">New role for {{ activeParty()?.displayName }}</label>
            <select id="roleCode" class="form-control form-select" [(ngModel)]="selectedRoleToAssign">
              @for (role of assignableRoles(); track role.value) {
                <option [value]="role.value">{{ role.label }}</option>
              }
            </select>
          </div>
        } @else {
          <p>{{ activeParty()?.displayName }} already holds every role.</p>
        }
        <ng-container footer>
          <button type="button" class="btn btn-secondary" (click)="roleModalOpen.set(false)">Cancel</button>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="submitting() || !assignableRoles().length"
            (click)="confirmAssignRole()"
          >
            @if (submitting()) {
              <span class="spinner"></span>
            }
            Assign role
          </button>
        </ng-container>
      </app-modal>
    </div>
  `,
  styles: [
    `
      .nowrap {
        white-space: nowrap;
      }
      .cell-main {
        min-width: 150px;
      }
    `,
  ],
})
export class PartyListComponent implements OnInit {
  private readonly partyService = inject(PartyService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly statuses = PARTY_STATUSES;
  readonly roles = PARTY_ROLES;
  readonly statusLabel = statusLabel;
  readonly typeLabel = typeLabel;
  readonly kycLabel = kycLabel;

  /** /party/organizations is this list, opened with the type filter set. */
  readonly organizationsOnly = this.route.snapshot.routeConfig?.path === 'organizations';

  readonly isPlatformAdmin = computed(() => this.partyService.isPlatformAdmin());
  readonly userPartyRef = signal<string | null>(null);

  readonly parties = signal<PartySummary[]>([]);
  readonly loading = signal<boolean>(true);
  readonly loadError = signal<string>('');
  readonly submitting = signal<boolean>(false);

  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly searchText = signal<string>('');
  readonly selectedType = signal<string>(this.organizationsOnly ? 'ENTITY' : '');
  readonly selectedRole = signal<string>('');
  readonly selectedStatus = signal<string>('');
  readonly hasFilters = computed(
    () => !!(this.searchText() || this.selectedType() || this.selectedRole() || this.selectedStatus()),
  );

  readonly statusModalOpen = signal<boolean>(false);
  readonly roleModalOpen = signal<boolean>(false);
  readonly activeParty = signal<PartySummary | null>(null);
  /** The list has no version, so it is read when the status dialog opens. */
  readonly activeVersion = signal<number | null>(null);
  readonly assignableRoles = computed(() =>
    PARTY_ROLES.filter((r) => !this.activeParty()?.roleCodes?.includes(r.value)),
  );

  newStatus = 'ACTIVE';
  statusReason = '';
  selectedRoleToAssign = '';

  readonly columns: TableColumn[] = [
    { key: 'displayName', label: 'Name' },
    { key: 'typeCode', label: 'Type', width: '130px' },
    { key: 'roleCodes', label: 'Roles' },
    { key: 'statusCode', label: 'Status', width: '180px' },
    { key: 'createdAt', label: 'Added', width: '170px' },
    { key: 'actions', label: '', width: '104px', align: 'right' },
  ];

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    if (params.has('type')) this.selectedType.set(params.get('type')!);
    if (params.has('role')) this.selectedRole.set(params.get('role')!);
    if (params.has('status')) this.selectedStatus.set(params.get('status')!);

    this.partyService.getCurrentUserPartyReferenceId().subscribe((ref) => {
      this.userPartyRef.set(ref);
      this.loadParties();
    });
  }

  loadParties(): void {
    this.loading.set(true);
    this.loadError.set('');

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
      linkedPartyReferenceId: !this.isPlatformAdmin() ? userRef || undefined : undefined,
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
      error: (err) => {
        this.loading.set(false);
        this.loadError.set(err?.error?.message || 'The list could not be loaded.');
      },
    });
  }

  private reload(): void {
    this.page.set(0);
    this.loadParties();
  }

  onSearchChange(text: string): void {
    this.searchText.set(text);
    this.reload();
  }

  onTypeFilterChange(type: string): void {
    this.selectedType.set(type);
    this.reload();
  }

  onRoleFilterChange(role: string): void {
    this.selectedRole.set(role);
    this.reload();
  }

  onStatusFilterChange(status: string): void {
    this.selectedStatus.set(status);
    this.reload();
  }

  onResetFilters(): void {
    this.searchText.set('');
    this.selectedType.set('');
    this.selectedRole.set('');
    this.selectedStatus.set('');
    this.reload();
  }

  onPageChange(newPage: number): void {
    this.page.set(newPage);
    this.loadParties();
  }

  onSizeChange(newSize: number): void {
    this.size.set(newSize);
    this.reload();
  }

  open(party: PartySummary): void {
    this.router.navigate(['/party/people', party.referenceId]);
  }

  openStatusModal(party: PartySummary): void {
    this.activeParty.set(party);
    this.activeVersion.set(null);
    this.newStatus = party.statusCode;
    this.statusReason = '';
    this.statusModalOpen.set(true);

    this.partyService.getPartyDetail(party.referenceId).subscribe({
      next: (res) => {
        if (this.activeParty()?.referenceId === party.referenceId) this.activeVersion.set(res.data.version);
      },
      error: (err) => {
        this.statusModalOpen.set(false);
        this.notification.error(err?.error?.message || `${party.displayName} could not be loaded`);
      },
    });
  }

  confirmStatusUpdate(): void {
    const party = this.activeParty();
    const version = this.activeVersion();
    if (!party || version === null) return;

    this.submitting.set(true);
    this.partyService
      .updateStatus({
        referenceId: party.referenceId,
        statusCode: this.newStatus,
        reason: this.statusReason,
        version,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.statusModalOpen.set(false);
          this.notification.success(`${party.displayName} is now: ${statusLabel(this.newStatus)}`, 'Status changed');
          this.loadParties();
        },
        error: (err) => {
          this.submitting.set(false);
          this.notification.error(err?.error?.message || 'The status could not be changed');
        },
      });
  }

  openRoleModal(party: PartySummary): void {
    this.activeParty.set(party);
    this.selectedRoleToAssign = this.assignableRoles()[0]?.value ?? '';
    this.roleModalOpen.set(true);
  }

  confirmAssignRole(): void {
    const party = this.activeParty();
    if (!party || !this.selectedRoleToAssign) return;

    this.submitting.set(true);
    this.partyService
      .assignRole({ partyReferenceId: party.referenceId, roleCode: this.selectedRoleToAssign })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.roleModalOpen.set(false);
          const role = PARTY_ROLES.find((r) => r.value === this.selectedRoleToAssign)?.label;
          this.notification.success(`${role} added to ${party.displayName}`, 'Role assigned');
          this.loadParties();
        },
        error: (err) => {
          this.submitting.set(false);
          this.notification.error(err?.error?.message || 'The role could not be assigned');
        },
      });
  }
}
