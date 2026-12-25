import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule, FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { PermissionService } from '../../../core/services/permission.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PermissionResponse, PermissionSearchRequest } from '../../../core/models/identity.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';

@Component({
  selector: 'app-permission-list',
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
    <div class="permission-list-page animate-fade-in">
      <app-page-header
        title="Permissions"
        subtitle="Granular resource actions enforceable throughout the platform"
        [breadcrumbs]="[{ label: 'Dashboard', url: '/dashboard' }, { label: 'Permissions' }]"
      >
        <button type="button" class="btn btn-primary" (click)="openCreateModal()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Create Permission
        </button>
      </app-page-header>

      <!-- Filter Bar -->
      <app-filter-bar
        [hasActiveFilters]="!!searchText() || !!selectedResource()"
        (reset)="onResetFilters()"
      >
        <div filters class="filters-group">
          <app-search-bar
            placeholder="Search permissions..."
            [value]="searchText()"
            (searchChange)="onSearchChange($event)"
          ></app-search-bar>

          <select
            class="form-control form-select filter-select"
            [ngModel]="selectedResource()"
            (ngModelChange)="onResourceFilterChange($event)"
            aria-label="Filter by Resource"
          >
            <option value="">All Resources</option>
            <option value="USER">USER</option>
            <option value="ROLE">ROLE</option>
            <option value="PERMISSION">PERMISSION</option>
            <option value="SESSION">SESSION</option>
            <option value="ORDER">ORDER</option>
            <option value="PRODUCT">PRODUCT</option>
          </select>
        </div>
      </app-filter-bar>

      <!-- Data Table -->
      <app-data-table
        [columns]="columns"
        [data]="permissions()"
        [loading]="loading()"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        emptyTitle="No permissions found"
        emptyDescription="No permissions match your search criteria."
        (pageChange)="onPageChange($event)"
        (sizeChange)="onSizeChange($event)"
      >
        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('permissionCode') {
              <a [routerLink]="['/permissions', row.permissionCode]" class="font-mono perm-link">
                {{ val }}
              </a>
            }
            @case ('resourceCode') {
              <span class="badge" style="background-color: var(--color-primary-light); color: var(--color-primary);">
                {{ row.resourceCode }} : {{ row.operationCode }}
              </span>
            }
            @case ('statusCode') {
              <app-status-badge [status]="val"></app-status-badge>
            }
            @case ('actions') {
              <div class="actions-cell">
                <a [routerLink]="['/permissions', row.permissionCode]" class="btn btn-secondary btn-sm">
                  View
                </a>
              </div>
            }
          }
        </ng-template>
      </app-data-table>

      <!-- Create Permission Modal -->
      <app-modal
        [isOpen]="isCreateModalOpen()"
        title="Create New System Permission"
        maxWidth="500px"
        (close)="isCreateModalOpen.set(false)"
      >
        <form [formGroup]="createPermForm" (ngSubmit)="submitCreatePermission()">
          <div class="form-group">
            <label for="permCode" class="form-label">
              Permission Code
              <span class="required">*</span>
            </label>
            <input
              id="permCode"
              type="text"
              class="form-control font-mono"
              placeholder="e.g. ORDER_CANCEL"
              formControlName="permissionCode"
              [class.is-invalid]="f['permissionCode'].touched && f['permissionCode'].invalid"
            />
            @if (f['permissionCode'].touched && f['permissionCode'].errors?.['required']) {
              <span class="form-error">Permission code is required</span>
            }
          </div>

          <div class="form-group">
            <label for="permName" class="form-label">
              Permission Name
              <span class="required">*</span>
            </label>
            <input
              id="permName"
              type="text"
              class="form-control"
              placeholder="e.g. Cancel Customer Order"
              formControlName="permissionName"
              [class.is-invalid]="f['permissionName'].touched && f['permissionName'].invalid"
            />
            @if (f['permissionName'].touched && f['permissionName'].errors?.['required']) {
              <span class="form-error">Permission name is required</span>
            }
          </div>

          <div class="form-grid">
            <div class="form-group">
              <label for="resCode" class="form-label">
                Resource Code
                <span class="required">*</span>
              </label>
              <input
                id="resCode"
                type="text"
                class="form-control"
                placeholder="e.g. ORDER"
                formControlName="resourceCode"
                [class.is-invalid]="f['resourceCode'].touched && f['resourceCode'].invalid"
              />
            </div>

            <div class="form-group">
              <label for="opCode" class="form-label">
                Operation Code
                <span class="required">*</span>
              </label>
              <input
                id="opCode"
                type="text"
                class="form-control"
                placeholder="e.g. CANCEL"
                formControlName="operationCode"
                [class.is-invalid]="f['operationCode'].touched && f['operationCode'].invalid"
              />
            </div>
          </div>

          <div class="form-group">
            <label for="permDesc" class="form-label">Description</label>
            <textarea
              id="permDesc"
              rows="3"
              class="form-control"
              placeholder="Detail what this action authorizes..."
              formControlName="description"
            ></textarea>
          </div>

          <div footer>
            <button type="button" class="btn btn-secondary" (click)="isCreateModalOpen.set(false)">Cancel</button>
            <button type="submit" class="btn btn-primary" [disabled]="submitting() || createPermForm.invalid">
              @if (submitting()) {
                <span class="spinner"></span>
              }
              Create Permission
            </button>
          </div>
        </form>
      </app-modal>
    </div>
  `,
  styles: [`
    .permission-list-page {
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

    .perm-link {
      color: var(--color-primary);
      text-decoration: underline;
      &:hover {
        color: var(--color-primary-hover);
      }
    }

    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-3);
    }

    .actions-cell {
      display: flex;
      justify-content: flex-end;
    }
  `]
})
export class PermissionListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly permissionService = inject(PermissionService);
  private readonly notificationService = inject(NotificationService);

  readonly permissions = signal<PermissionResponse[]>([]);
  readonly loading = signal<boolean>(true);
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);
  readonly searchText = signal<string>('');
  readonly selectedResource = signal<string>('');

  readonly isCreateModalOpen = signal<boolean>(false);
  readonly submitting = signal<boolean>(false);

  readonly createPermForm: FormGroup = this.fb.group({
    permissionCode: ['', [Validators.required]],
    permissionName: ['', [Validators.required]],
    resourceCode: ['', [Validators.required]],
    operationCode: ['', [Validators.required]],
    description: ['']
  });

  get f() {
    return this.createPermForm.controls;
  }

  readonly columns: TableColumn[] = [
    { key: 'permissionCode', label: 'Permission Code', width: '220px' },
    { key: 'permissionName', label: 'Name', width: '220px' },
    { key: 'resourceCode', label: 'Scope (Resource : Op)', width: '180px' },
    { key: 'description', label: 'Description' },
    { key: 'statusCode', label: 'Status', width: '120px', type: 'badge' },
    { key: 'actions', label: 'Actions', width: '100px', align: 'right' }
  ];

  ngOnInit(): void {
    this.loadPermissions();
  }

  loadPermissions(): void {
    this.loading.set(true);

    const req: PermissionSearchRequest = {
      page: this.page(),
      size: this.size(),
      searchText: this.searchText() || undefined,
      resourceCode: this.selectedResource() || undefined
    };

    this.permissionService.searchPermissions(req).subscribe({
      next: (res) => {
        if (res.data) {
          this.permissions.set(res.data.items || []);
          this.totalElements.set(res.data.totalElements);
          this.totalPages.set(res.data.totalPages);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.notificationService.error(err?.error?.message || 'Failed to fetch permissions');
      }
    });
  }

  onSearchChange(term: string): void {
    this.searchText.set(term);
    this.page.set(0);
    this.loadPermissions();
  }

  onResourceFilterChange(res: string): void {
    this.selectedResource.set(res);
    this.page.set(0);
    this.loadPermissions();
  }

  onResetFilters(): void {
    this.searchText.set('');
    this.selectedResource.set('');
    this.page.set(0);
    this.loadPermissions();
  }

  onPageChange(p: number): void {
    this.page.set(p);
    this.loadPermissions();
  }

  onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadPermissions();
  }

  openCreateModal(): void {
    this.createPermForm.reset();
    this.isCreateModalOpen.set(true);
  }

  submitCreatePermission(): void {
    if (this.createPermForm.invalid) return;

    this.submitting.set(true);
    this.permissionService.createPermission(this.createPermForm.value).subscribe({
      next: () => {
        this.submitting.set(false);
        this.isCreateModalOpen.set(false);
        this.notificationService.success('Permission created successfully!');
        this.loadPermissions();
      },
      error: (err) => {
        this.submitting.set(false);
        this.notificationService.error(err?.error?.message || 'Failed to create permission');
      }
    });
  }
}
