import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { UserResponse, UserSearchRequest } from '../../../core/models/identity.models';
import { NotificationService } from '../../../core/services/notification.service';
import { UserService } from '../../../core/services/user.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';

@Component({
  selector: 'app-user-list',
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
      <app-page-header title="Users" subtitle="People who can sign in, and the roles they hold.">
        <a routerLink="/admin/users/create" class="btn btn-primary">
          <app-icon name="plus" />
          Create user
        </a>
      </app-page-header>

      <app-data-table
        [columns]="columns"
        [data]="users()"
        [loading]="loading()"
        [rowClickable]="true"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        emptyTitle="No users match"
        emptyDescription="Try a different name or clear the filters."
        (rowClick)="open($event)"
        (pageChange)="onPageChange($event)"
        (sizeChange)="onSizeChange($event)"
      >
        <app-filter-bar
          toolbar
          [hasActiveFilters]="!!searchText() || !!selectedStatus()"
          (reset)="onResetFilters()"
        >
          <ng-container filters>
            <app-search-bar
              placeholder="Username or email"
              [value]="searchText()"
              (searchChange)="onSearchChange($event)"
            />
            <select
              class="form-control form-select"
              [ngModel]="selectedStatus()"
              (ngModelChange)="onStatusFilterChange($event)"
              aria-label="Status"
            >
              <option value="">Any status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="LOCKED">Locked</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </ng-container>
        </app-filter-bar>

        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('username') {
              <span class="person">
                <app-avatar [name]="row.username" />
                <span>
                  <a
                    class="cell-main"
                    [routerLink]="['/admin/users', row.referenceId]"
                    (click)="$event.stopPropagation()"
                    >{{ row.username }}</a
                  >
                  <span class="cell-sub">{{ row.email }}</span>
                </span>
              </span>
            }
            @case ('roles') {
              <span class="flex flex-wrap gap-1">
                @for (role of row.roles; track role) {
                  <span class="tag">{{ role | label }}</span>
                } @empty {
                  <span class="text-muted">No roles</span>
                }
              </span>
            }
            @case ('statusCode') {
              <app-status-badge [status]="val" />
            }
            @case ('lastLoginAt') {
              @if (val) {
                {{ val | date: 'd MMM y, HH:mm' }}
              } @else {
                <span class="text-muted">Never</span>
              }
            }
            @case ('actions') {
              <button
                type="button"
                class="btn-icon"
                (click)="openStatusModal(row); $event.stopPropagation()"
                [attr.aria-label]="'Change status of ' + row.username"
                title="Change status"
              >
                <app-icon name="lock" />
              </button>
            }
          }
        </ng-template>
      </app-data-table>

      <app-modal
        [isOpen]="isStatusModalOpen()"
        title="Change status"
        maxWidth="440px"
        (close)="isStatusModalOpen.set(false)"
      >
        @if (selectedUser(); as user) {
          <div class="form-group">
            <label for="newStatus" class="form-label">Status for {{ user.username }}</label>
            <select id="newStatus" class="form-control form-select" [(ngModel)]="newStatusCode">
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="LOCKED">Locked</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          </div>
        }
        <ng-container footer>
          <button type="button" class="btn btn-secondary" (click)="isStatusModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" [disabled]="updatingStatus()" (click)="submitStatusUpdate()">
            @if (updatingStatus()) {
              <span class="spinner"></span>
            }
            Change status
          </button>
        </ng-container>
      </app-modal>
    </div>
  `,
})
export class UserListComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);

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
    { key: 'username', label: 'User' },
    { key: 'roles', label: 'Roles' },
    { key: 'statusCode', label: 'Status', width: '140px' },
    { key: 'lastLoginAt', label: 'Last sign-in', width: '180px' },
    { key: 'actions', label: '', width: '64px', align: 'right' },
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

  open(user: UserResponse): void {
    this.router.navigate(['/admin/users', user.referenceId]);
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
