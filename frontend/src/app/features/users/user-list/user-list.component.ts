import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../../core/services/user.service';
import { NotificationService } from '../../../core/services/notification.service';
import { UserResponse, UserSearchRequest } from '../../../core/models/identity.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';

@Component({
  selector: 'app-user-list',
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
    <div class="user-list-page animate-fade-in">
      <app-page-header
        title="Users"
        subtitle="Manage platform user accounts, authentication states, and role assignments"
        [breadcrumbs]="[{ label: 'Dashboard', url: '/dashboard' }, { label: 'Users' }]"
      >
        <a routerLink="/users/create" class="btn btn-primary">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
            <line x1="12" y1="5" x2="12" y2="19"></line>
            <line x1="5" y1="12" x2="19" y2="12"></line>
          </svg>
          Create User
        </a>
      </app-page-header>

      <!-- Filter Bar -->
      <app-filter-bar
        [hasActiveFilters]="!!searchText() || !!selectedStatus()"
        (reset)="onResetFilters()"
      >
        <div filters class="filters-group">
          <app-search-bar
            placeholder="Search by username, email, or refId..."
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
            <option value="LOCKED">Locked</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>
      </app-filter-bar>

      <!-- Data Table -->
      <app-data-table
        [columns]="columns"
        [data]="users()"
        [loading]="loading()"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        emptyTitle="No users found"
        emptyDescription="No platform users match your current filter criteria."
        (pageChange)="onPageChange($event)"
        (sizeChange)="onSizeChange($event)"
      >
        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('referenceId') {
              <a [routerLink]="['/users', row.referenceId]" class="font-mono user-ref-link">
                {{ val }}
              </a>
            }
            @case ('username') {
              <div class="user-cell">
                <span class="user-display-name">{{ row.username }}</span>
                <span class="user-email-text">{{ row.email }}</span>
              </div>
            }
            @case ('statusCode') {
              <app-status-badge [status]="val"></app-status-badge>
            }
            @case ('roles') {
              <div class="roles-cell">
                @if (row.roles && row.roles.length > 0) {
                  @for (role of row.roles; track role) {
                    <span class="role-tag">{{ role }}</span>
                  }
                } @else {
                  <span class="text-muted">—</span>
                }
              </div>
            }
            @case ('lastLoginAt') {
              <span class="text-secondary">{{ val ? (val | date:'medium') : 'Never' }}</span>
            }
            @case ('actions') {
              <div class="actions-cell">
                <a [routerLink]="['/users', row.referenceId]" class="btn btn-secondary btn-sm" title="View details">
                  View
                </a>
                <button
                  type="button"
                  class="btn btn-ghost btn-sm"
                  (click)="openStatusModal(row)"
                  title="Change status"
                >
                  Status
                </button>
              </div>
            }
          }
        </ng-template>
      </app-data-table>

      <!-- Update Status Modal -->
      <app-modal
        [isOpen]="isStatusModalOpen()"
        title="Update User Status"
        maxWidth="440px"
        (close)="isStatusModalOpen.set(false)"
      >
        @if (selectedUser()) {
          <div class="modal-form">
            <p class="modal-instruction">
              Update account status for user
              <strong class="text-primary">{{ selectedUser()!.username }}</strong>
              (<code>{{ selectedUser()!.referenceId }}</code>).
            </p>

            <div class="form-group">
              <label for="newStatus" class="form-label">Account Status</label>
              <select id="newStatus" class="form-control form-select" [(ngModel)]="newStatusCode">
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="LOCKED">LOCKED</option>
                <option value="SUSPENDED">SUSPENDED</option>
              </select>
            </div>
          </div>
        }

        <div footer>
          <button type="button" class="btn btn-secondary" (click)="isStatusModalOpen.set(false)">Cancel</button>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="updatingStatus()"
            (click)="submitStatusUpdate()"
          >
            @if (updatingStatus()) {
              <span class="spinner"></span>
            }
            Save Changes
          </button>
        </div>
      </app-modal>
    </div>
  `,
  styles: [`
    .user-list-page {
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
      flex-wrap: wrap;
    }

    .filter-select {
      width: 160px;
    }

    .user-ref-link {
      font-size: var(--font-size-xs);
      color: var(--color-primary);
      text-decoration: underline;
      &:hover {
        color: var(--color-primary-hover);
      }
    }

    .user-cell {
      display: flex;
      flex-direction: column;
    }

    .user-display-name {
      font-weight: var(--font-weight-medium);
      color: var(--text-primary);
    }

    .user-email-text {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
    }

    .roles-cell {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .role-tag {
      font-size: 11px;
      padding: 1px 6px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-inset);
      border: 1px solid var(--border-default);
      color: var(--text-secondary);
    }

    .actions-cell {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .modal-instruction {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      margin-bottom: var(--space-4);
    }
  `]
})
export class UserListComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly notificationService = inject(NotificationService);

  readonly users = signal<UserResponse[]>([]);
  readonly loading = signal<boolean>(true);
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);
  readonly searchText = signal<string>('');
  readonly selectedStatus = signal<string>('');

  readonly isStatusModalOpen = signal<boolean>(false);
  readonly selectedUser = signal<UserResponse | null>(null);
  newStatusCode: string = 'ACTIVE';
  readonly updatingStatus = signal<boolean>(false);

  readonly columns: TableColumn[] = [
    { key: 'referenceId', label: 'Reference ID', width: '150px' },
    { key: 'username', label: 'User Details', width: '220px' },
    { key: 'statusCode', label: 'Status', width: '130px', type: 'badge' },
    { key: 'roles', label: 'Assigned Roles', width: '220px' },
    { key: 'lastLoginAt', label: 'Last Login', width: '180px' },
    { key: 'actions', label: 'Actions', width: '130px', align: 'right' }
  ];

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);

    const req: UserSearchRequest = {
      page: this.page(),
      size: this.size(),
      searchText: this.searchText() || undefined,
      statusCode: this.selectedStatus() || undefined
    };

    this.userService.searchUsers(req).subscribe({
      next: (res) => {
        if (res.data) {
          this.users.set(res.data.items || []);
          this.totalElements.set(res.data.totalElements);
          this.totalPages.set(res.data.totalPages);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.notificationService.error(err?.error?.message || 'Failed to fetch users');
      }
    });
  }

  onSearchChange(term: string): void {
    this.searchText.set(term);
    this.page.set(0);
    this.loadUsers();
  }

  onStatusFilterChange(status: string): void {
    this.selectedStatus.set(status);
    this.page.set(0);
    this.loadUsers();
  }

  onResetFilters(): void {
    this.searchText.set('');
    this.selectedStatus.set('');
    this.page.set(0);
    this.loadUsers();
  }

  onPageChange(p: number): void {
    this.page.set(p);
    this.loadUsers();
  }

  onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadUsers();
  }

  openStatusModal(user: UserResponse): void {
    this.selectedUser.set(user);
    this.newStatusCode = user.statusCode || 'ACTIVE';
    this.isStatusModalOpen.set(true);
  }

  submitStatusUpdate(): void {
    const user = this.selectedUser();
    if (!user) return;

    this.updatingStatus.set(true);
    this.userService.updateUserStatus({
      referenceId: user.referenceId,
      statusCode: this.newStatusCode,
      expectedVersion: user.version
    }).subscribe({
      next: () => {
        this.updatingStatus.set(false);
        this.isStatusModalOpen.set(false);
        this.notificationService.success(`User ${user.username} status updated to ${this.newStatusCode}`);
        this.loadUsers();
      },
      error: (err) => {
        this.updatingStatus.set(false);
        this.notificationService.error(err?.error?.message || 'Failed to update user status');
      }
    });
  }
}
