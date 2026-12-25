import { Component, inject, OnInit, signal, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../../core/services/user.service';
import { RoleService } from '../../../core/services/role.service';
import { SessionService } from '../../../core/services/session.service';
import { NotificationService } from '../../../core/services/notification.service';
import {
  UserResponse,
  RoleResponse,
  SessionResponse,
  AuditLog
} from '../../../core/models/identity.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { TabsComponent, TabItem } from '../../../shared/components/tabs/tabs.component';
import { InfoCardComponent, InfoItem } from '../../../shared/cards/info-card/info-card.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-user-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    TabsComponent,
    InfoCardComponent,
    DataTableComponent,
    ModalComponent,
    ConfirmDialogComponent
  ],
  template: `
    <div class="user-detail-page animate-fade-in">
      <app-page-header
        [title]="user()?.username || 'User Details'"
        [subtitle]="'Reference ID: ' + (user()?.referenceId || '')"
        [breadcrumbs]="[
          { label: 'Dashboard', url: '/dashboard' },
          { label: 'Users', url: '/users' },
          { label: user()?.username || 'Details' }
        ]"
      >
        <button type="button" class="btn btn-secondary" (click)="openStatusModal()">
          Update Status
        </button>
      </app-page-header>

      <!-- Profile Banner -->
      <div class="surface-card profile-banner">
        <div class="profile-avatar">
          {{ userInitials() }}
        </div>
        <div class="profile-meta">
          <div class="profile-title-row">
            <h2 class="profile-name">{{ user()?.username }}</h2>
            @if (user()?.statusCode) {
              <app-status-badge [status]="user()!.statusCode"></app-status-badge>
            }
          </div>
          <span class="profile-email">{{ user()?.email }}</span>
        </div>
      </div>

      <!-- Detail Tabs -->
      <app-tabs
        [tabs]="tabs"
        [activeTab]="activeTab()"
        (tabChange)="activeTab.set($event)"
      ></app-tabs>

      <!-- TAB 1: Overview -->
      @if (activeTab() === 'overview') {
        <div class="tab-pane animate-fade-in">
          <app-info-card
            title="Account & Security Metadata"
            [items]="overviewItems()"
          ></app-info-card>
        </div>
      }

      <!-- TAB 2: Assigned Roles -->
      @if (activeTab() === 'roles') {
        <div class="tab-pane animate-fade-in">
          <div class="tab-action-bar">
            <h3 class="pane-title">Assigned Roles</h3>
            <button type="button" class="btn btn-primary btn-sm" (click)="isAssignRoleModalOpen.set(true)">
              + Assign Role
            </button>
          </div>

          <app-data-table
            [columns]="roleColumns"
            [data]="userRoles()"
            [loading]="loadingRoles()"
            [showPagination]="false"
            emptyTitle="No roles assigned"
            emptyDescription="This user does not currently have any assigned platform roles."
          >
            <ng-template #cellTemplate let-val let-row="row" let-col="column">
              @if (col.key === 'actions') {
                <button
                  type="button"
                  class="btn btn-ghost btn-sm text-danger"
                  (click)="confirmRevokeRole(row.roleCode)"
                >
                  Revoke
                </button>
              }
            </ng-template>
          </app-data-table>
        </div>
      }

      <!-- TAB 3: Effective Permissions -->
      @if (activeTab() === 'permissions') {
        <div class="tab-pane animate-fade-in">
          <div class="permissions-card surface-card">
            <h3 class="pane-title">Effective Platform Permissions</h3>
            <p class="text-secondary" style="font-size: 13px; margin-bottom: var(--space-4);">
              Permissions inherited through assigned roles.
            </p>

            <div class="permissions-tags-grid">
              @for (perm of effectivePermissions(); track perm) {
                <span class="perm-tag">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="perm-icon">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  {{ perm }}
                </span>
              }
              @if (effectivePermissions().length === 0) {
                <span class="text-muted">No specific permissions granted yet.</span>
              }
            </div>
          </div>
        </div>
      }

      <!-- TAB 4: Active Sessions -->
      @if (activeTab() === 'sessions') {
        <div class="tab-pane animate-fade-in">
          <div class="tab-action-bar">
            <h3 class="pane-title">User Device Sessions</h3>
          </div>

          <app-data-table
            [columns]="sessionColumns"
            [data]="userSessions()"
            [loading]="loadingSessions()"
            [showPagination]="false"
            emptyTitle="No active sessions"
            emptyDescription="User currently has no active device sessions."
          >
            <ng-template #cellTemplate let-val let-row="row" let-col="column">
              @if (col.key === 'actions') {
                <button
                  type="button"
                  class="btn btn-ghost btn-sm text-danger"
                  (click)="confirmRevokeSession(row.sessionReferenceId)"
                >
                  Revoke Session
                </button>
              }
            </ng-template>
          </app-data-table>
        </div>
      }

      <!-- Modal: Update User Status -->
      <app-modal
        [isOpen]="isStatusModalOpen()"
        title="Update Account Status"
        maxWidth="440px"
        (close)="isStatusModalOpen.set(false)"
      >
        <div class="form-group">
          <label for="statusCode" class="form-label">New Status</label>
          <select id="statusCode" class="form-control form-select" [(ngModel)]="newStatusCode">
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="LOCKED">LOCKED</option>
            <option value="SUSPENDED">SUSPENDED</option>
          </select>
        </div>

        <div footer>
          <button type="button" class="btn btn-secondary" (click)="isStatusModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" (click)="submitStatusUpdate()">Save</button>
        </div>
      </app-modal>

      <!-- Modal: Assign Role -->
      <app-modal
        [isOpen]="isAssignRoleModalOpen()"
        title="Assign Role to User"
        maxWidth="480px"
        (close)="isAssignRoleModalOpen.set(false)"
      >
        <div class="form-group">
          <label for="assignRoleCode" class="form-label">Select Role</label>
          <select id="assignRoleCode" class="form-control form-select" [(ngModel)]="selectedRoleToAssign">
            @for (r of allRoles(); track r.roleCode) {
              <option [value]="r.roleCode">{{ r.roleName }} ({{ r.roleCode }})</option>
            }
          </select>
        </div>

        <div footer>
          <button type="button" class="btn btn-secondary" (click)="isAssignRoleModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" (click)="submitAssignRole()">Assign</button>
        </div>
      </app-modal>

      <!-- Confirm Dialog: Revoke Role / Session -->
      <app-confirm-dialog
        [isOpen]="isConfirmDialogOpen()"
        [title]="confirmTitle()"
        [message]="confirmMessage()"
        [isDanger]="true"
        (confirm)="onConfirmedAction()"
        (cancel)="isConfirmDialogOpen.set(false)"
      ></app-confirm-dialog>
    </div>
  `,
  styles: [`
    .user-detail-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .profile-banner {
      display: flex;
      align-items: center;
      gap: var(--space-5);
      padding: var(--space-6);
    }

    .profile-avatar {
      width: 64px;
      height: 64px;
      border-radius: var(--radius-full);
      background: var(--color-primary-gradient);
      color: #ffffff;
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px -2px rgba(79, 70, 229, 0.4);
    }

    .profile-meta {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .profile-title-row {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .profile-name {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin: 0;
    }

    .profile-email {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
    }

    .tab-pane {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .tab-action-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .pane-title {
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }

    .text-danger {
      color: var(--color-danger) !important;
      &:hover {
        background-color: var(--color-danger-bg) !important;
      }
    }

    .permissions-card {
      padding: var(--space-6);
    }

    .permissions-tags-grid {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2);
    }

    .perm-tag {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: var(--radius-md);
      background-color: var(--bg-inset);
      border: 1px solid var(--border-default);
      font-size: var(--font-size-xs);
      font-family: var(--font-mono);
      color: var(--text-primary);
    }

    .perm-icon {
      width: 12px;
      height: 12px;
      color: var(--color-success);
    }
  `]
})
export class UserDetailComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly roleService = inject(RoleService);
  private readonly sessionService = inject(SessionService);
  private readonly notificationService = inject(NotificationService);

  readonly id = input.required<string>(); // Route param

  readonly user = signal<UserResponse | null>(null);
  readonly userRoles = signal<RoleResponse[]>([]);
  readonly allRoles = signal<RoleResponse[]>([]);
  readonly userSessions = signal<SessionResponse[]>([]);
  readonly effectivePermissions = signal<string[]>([]);

  readonly loadingRoles = signal<boolean>(false);
  readonly loadingSessions = signal<boolean>(false);

  readonly activeTab = signal<string>('overview');

  readonly isStatusModalOpen = signal<boolean>(false);
  newStatusCode = 'ACTIVE';

  readonly isAssignRoleModalOpen = signal<boolean>(false);
  selectedRoleToAssign = '';

  readonly isConfirmDialogOpen = signal<boolean>(false);
  readonly confirmTitle = signal<string>('');
  readonly confirmMessage = signal<string>('');
  private pendingAction: (() => void) | null = null;

  readonly tabs: TabItem[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'roles', label: 'Roles' },
    { id: 'permissions', label: 'Effective Permissions' },
    { id: 'sessions', label: 'Sessions' }
  ];

  readonly roleColumns: TableColumn[] = [
    { key: 'roleCode', label: 'Role Code', width: '180px', type: 'code' },
    { key: 'roleName', label: 'Role Name', width: '220px' },
    { key: 'description', label: 'Description' },
    { key: 'actions', label: 'Actions', width: '100px', align: 'right' }
  ];

  readonly sessionColumns: TableColumn[] = [
    { key: 'sessionReferenceId', label: 'Session ID', width: '180px', type: 'code' },
    { key: 'ipAddress', label: 'IP Address', width: '140px' },
    { key: 'userAgent', label: 'Client Device' },
    { key: 'createdAt', label: 'Created At', width: '180px', type: 'date' },
    { key: 'actions', label: 'Actions', width: '140px', align: 'right' }
  ];

  overviewItems = signal<InfoItem[]>([]);

  userInitials(): string {
    return (this.user()?.username || 'U').substring(0, 2).toUpperCase();
  }

  ngOnInit(): void {
    this.loadUser();
  }

  loadUser(): void {
    this.userService.getUserDetail({ referenceId: this.id() }).subscribe({
      next: (res) => {
        if (res.data) {
          const u = res.data;
          this.user.set(u);
          this.newStatusCode = u.statusCode;
          this.overviewItems.set([
            { label: 'User Reference ID', value: u.referenceId, isCode: true, copyable: true },
            { label: 'Username', value: u.username },
            { label: 'Email', value: u.email, copyable: true },
            { label: 'Status', value: u.statusCode, isBadge: true },
            { label: 'Email Verified', value: u.emailVerified ? 'YES' : 'NO' },
            { label: 'Failed Login Count', value: String(u.failedLoginCount) },
            { label: 'Locked Until', value: u.lockedUntil ? new Date(u.lockedUntil).toLocaleString() : 'Not locked' },
            { label: 'Last Login', value: u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never' },
            { label: 'Version', value: String(u.version) },
            { label: 'Created At', value: new Date(u.createdAt).toLocaleString() }
          ]);

          this.loadRoles();
          this.loadSessions();
        }
      },
      error: (err) => {
        this.notificationService.error(err?.error?.message || 'Failed to load user details');
      }
    });
  }

  loadRoles(): void {
    this.loadingRoles.set(true);
    this.userService.getUserRoles({ userReferenceId: this.id() }).subscribe({
      next: (res) => {
        const roles = res.data || [];
        this.userRoles.set(roles);

        // Compute effective permissions
        const perms = new Set<string>();
        roles.forEach(r => {
          (r.permissions || []).forEach(p => perms.add(p));
        });
        this.effectivePermissions.set(Array.from(perms));
        this.loadingRoles.set(false);
      },
      error: () => this.loadingRoles.set(false)
    });

    this.roleService.searchRoles({ size: 50 }).subscribe({
      next: (res) => {
        this.allRoles.set(res.data?.items || []);
        if (this.allRoles().length > 0) {
          this.selectedRoleToAssign = this.allRoles()[0].roleCode;
        }
      }
    });
  }

  loadSessions(): void {
    this.loadingSessions.set(true);
    this.sessionService.searchSessions({ userReferenceId: this.id(), size: 50 }).subscribe({
      next: (res) => {
        this.userSessions.set(res.data?.items || []);
        this.loadingSessions.set(false);
      },
      error: () => this.loadingSessions.set(false)
    });
  }

  openStatusModal(): void {
    this.isStatusModalOpen.set(true);
  }

  submitStatusUpdate(): void {
    const u = this.user();
    if (!u) return;

    this.userService.updateUserStatus({
      referenceId: u.referenceId,
      statusCode: this.newStatusCode,
      expectedVersion: u.version
    }).subscribe({
      next: () => {
        this.isStatusModalOpen.set(false);
        this.notificationService.success('User status updated');
        this.loadUser();
      },
      error: (err) => {
        this.notificationService.error(err?.error?.message || 'Status update failed');
      }
    });
  }

  submitAssignRole(): void {
    if (!this.selectedRoleToAssign) return;

    this.userService.assignRole({
      userReferenceId: this.id(),
      roleCode: this.selectedRoleToAssign
    }).subscribe({
      next: () => {
        this.isAssignRoleModalOpen.set(false);
        this.notificationService.success(`Assigned role ${this.selectedRoleToAssign}`);
        this.loadRoles();
      },
      error: (err) => {
        this.notificationService.error(err?.error?.message || 'Role assignment failed');
      }
    });
  }

  confirmRevokeRole(roleCode: string): void {
    this.confirmTitle.set('Revoke Role');
    this.confirmMessage.set(`Are you sure you want to revoke the role ${roleCode} from this user?`);
    this.pendingAction = () => {
      this.userService.revokeRole({ userReferenceId: this.id(), roleCode }).subscribe({
        next: () => {
          this.notificationService.success(`Role ${roleCode} revoked`);
          this.loadRoles();
        },
        error: (err) => this.notificationService.error(err?.error?.message || 'Failed to revoke role')
      });
    };
    this.isConfirmDialogOpen.set(true);
  }

  confirmRevokeSession(sessionRefId: string): void {
    this.confirmTitle.set('Revoke Session');
    this.confirmMessage.set(`Are you sure you want to terminate this active user session?`);
    this.pendingAction = () => {
      this.sessionService.revokeSession({ sessionReferenceId: sessionRefId, userReferenceId: this.id() }).subscribe({
        next: () => {
          this.notificationService.success('Session terminated');
          this.loadSessions();
        },
        error: (err) => this.notificationService.error(err?.error?.message || 'Failed to revoke session')
      });
    };
    this.isConfirmDialogOpen.set(true);
  }

  onConfirmedAction(): void {
    this.isConfirmDialogOpen.set(false);
    if (this.pendingAction) {
      this.pendingAction();
      this.pendingAction = null;
    }
  }
}
