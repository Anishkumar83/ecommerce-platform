import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { RoleService } from '../../../core/services/role.service';
import { NotificationService } from '../../../core/services/notification.service';
import { RoleResponse, RoleSearchRequest } from '../../../core/models/identity.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';

@Component({
  selector: 'app-role-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ReactiveFormsModule,
    PageHeaderComponent,
    FilterBarComponent,
    SearchBarComponent,
    DataTableComponent,
    StatusBadgeComponent,
    ModalComponent
  ],
  template: `
    <div class="role-list-page animate-fade-in">
      <app-page-header
        title="Roles & Access Tiers"
        subtitle="Define security tiers and attach granular system permissions"
        [breadcrumbs]="[{ label: 'Dashboard', url: '/dashboard' }, { label: 'Roles' }]"
      >
        <button type="button" class="btn btn-primary" (click)="openCreateModal()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Create Role
        </button>
      </app-page-header>

      <!-- Filter Bar -->
      <app-filter-bar
        [hasActiveFilters]="!!searchText() || !!selectedStatus()"
        (reset)="onResetFilters()"
      >
        <div filters class="filters-group">
          <app-search-bar
            placeholder="Search by role code or name..."
            [value]="searchText()"
            (searchChange)="onSearchChange($event)"
          ></app-search-bar>

          <select
            class="form-control form-select filter-select"
            [ngModel]="selectedStatus()"
            (ngModelChange)="onStatusFilterChange($event)"
            aria-label="Filter by Status"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>
        </div>
      </app-filter-bar>

      <!-- Data Table -->
      <app-data-table
        [columns]="columns"
        [data]="roles()"
        [loading]="loading()"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        emptyTitle="No roles found"
        emptyDescription="No platform roles match your current filter."
        (pageChange)="onPageChange($event)"
        (sizeChange)="onSizeChange($event)"
      >
        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('roleCode') {
              <a [routerLink]="['/roles', row.roleCode]" class="font-mono role-link">
                {{ val }}
              </a>
            }
            @case ('roleName') {
              <span class="font-medium text-primary">{{ row.roleName }}</span>
            }
            @case ('statusCode') {
              <app-status-badge [status]="val"></app-status-badge>
            }
            @case ('actions') {
              <div class="actions-cell">
                <a [routerLink]="['/roles', row.roleCode]" class="btn btn-secondary btn-sm">
                  Configure Permissions
                </a>
              </div>
            }
          }
        </ng-template>
      </app-data-table>

      <!-- Create Role Modal -->
      <app-modal
        [isOpen]="isCreateModalOpen()"
        title="Create New Platform Role"
        maxWidth="500px"
        (close)="isCreateModalOpen.set(false)"
      >
        <form [formGroup]="createRoleForm" (ngSubmit)="submitCreateRole()">
          <div class="form-group">
            <label for="roleCode" class="form-label">
              Role Code
              <span class="required">*</span>
            </label>
            <input
              id="roleCode"
              type="text"
              class="form-control font-mono"
              placeholder="e.g. ORDER_MANAGER"
              formControlName="roleCode"
              [class.is-invalid]="f['roleCode'].touched && f['roleCode'].invalid"
            />
            @if (f['roleCode'].touched && f['roleCode'].errors?.['required']) {
              <span class="form-error">Role code is required</span>
            }
          </div>

          <div class="form-group">
            <label for="roleName" class="form-label">
              Role Name
              <span class="required">*</span>
            </label>
            <input
              id="roleName"
              type="text"
              class="form-control"
              placeholder="e.g. Order Fulfillment Manager"
              formControlName="roleName"
              [class.is-invalid]="f['roleName'].touched && f['roleName'].invalid"
            />
            @if (f['roleName'].touched && f['roleName'].errors?.['required']) {
              <span class="form-error">Role name is required</span>
            }
          </div>

          <div class="form-group">
            <label for="desc" class="form-label">Description</label>
            <textarea
              id="desc"
              rows="3"
              class="form-control"
              placeholder="Explain the responsibilities and scope of this role..."
              formControlName="description"
            ></textarea>
          </div>

          <div footer>
            <button type="button" class="btn btn-secondary" (click)="isCreateModalOpen.set(false)">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="submitting() || createRoleForm.invalid">
              @if (submitting()) {
                <span class="spinner"></span>
              }
              Create Role
            </button>
          </div>
        </form>
      </app-modal>
    </div>
  `,
  styles: [`
    .role-list-page {
      display: flex;
      flex-direction: column;
    }

    .btn-icon-svg {
      width: 16px;
      height: 16px;
    }

    .filters-group {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .filter-select {
      width: 160px;
    }

    .role-link {
      color: var(--color-primary);
      text-decoration: underline;
      &:hover {
        color: var(--color-primary-hover);
      }
    }

    .actions-cell {
      display: flex;
      justify-content: flex-end;
    }
  `]
})
export class RoleListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly roleService = inject(RoleService);
  private readonly notificationService = inject(NotificationService);

  readonly roles = signal<RoleResponse[]>([]);
  readonly loading = signal<boolean>(true);
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);
  readonly searchText = signal<string>('');
  readonly selectedStatus = signal<string>('');

  readonly isCreateModalOpen = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);

  readonly createRoleForm: FormGroup = this.fb.group({
    roleCode: ['', [Validators.required]],
    roleName: ['', [Validators.required]],
    description: ['']
  });

  get f() {
    return this.createRoleForm.controls;
  }

  readonly columns: TableColumn[] = [
    { key: 'roleCode', label: 'Role Code', width: '180px' },
    { key: 'roleName', label: 'Role Name', width: '220px' },
    { key: 'description', label: 'Description' },
    { key: 'statusCode', label: 'Status', width: '120px', type: 'badge' },
    { key: 'actions', label: 'Actions', width: '180px', align: 'right' }
  ];

  ngOnInit(): void {
    this.loadRoles();
  }

  loadRoles(): void {
    this.loading.set(true);

    const req: RoleSearchRequest = {
      page: this.page(),
      size: this.size(),
      searchText: this.searchText() || undefined,
      statusCode: this.selectedStatus() || undefined
    };

    this.roleService.searchRoles(req).subscribe({
      next: (res) => {
        if (res.data) {
          this.roles.set(res.data.items || []);
          this.totalElements.set(res.data.totalElements);
          this.totalPages.set(res.data.totalPages);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.notificationService.error(err?.error?.message || 'Failed to fetch roles');
      }
    });
  }

  onSearchChange(term: string): void {
    this.searchText.set(term);
    this.page.set(0);
    this.loadRoles();
  }

  onStatusFilterChange(status: string): void {
    this.selectedStatus.set(status);
    this.page.set(0);
    this.loadRoles();
  }

  onResetFilters(): void {
    this.searchText.set('');
    this.selectedStatus.set('');
    this.page.set(0);
    this.loadRoles();
  }

  onPageChange(p: number): void {
    this.page.set(p);
    this.loadRoles();
  }

  onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadRoles();
  }

  openCreateModal(): void {
    this.createRoleForm.reset();
    this.isCreateModalOpen.set(true);
  }

  submitCreateRole(): void {
    if (this.createRoleForm.invalid) return;

    this.submitting.set(true);
    const { roleCode, roleName, description } = this.createRoleForm.value;

    this.roleService.createRole({ roleCode, roleName, description }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.isCreateModalOpen.set(false);
        this.notificationService.success(`Role ${roleCode} created successfully!`);
        this.loadRoles();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notificationService.error(err?.error?.message || 'Failed to create role');
      }
    });
  }
}
