import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { DatePipe, formatDate } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { RoleResponse, SessionResponse, UserResponse } from '../../../core/models/identity.models';
import { NotificationService } from '../../../core/services/notification.service';
import { RoleService } from '../../../core/services/role.service';
import { SessionService } from '../../../core/services/session.service';
import { UserService } from '../../../core/services/user.service';
import { InfoCardComponent, InfoItem } from '../../../shared/cards/info-card/info-card.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { TabItem, TabsComponent } from '../../../shared/components/tabs/tabs.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { groupCodes } from '../../permissions/permission-groups.component';
import { deviceName } from './device-name';

interface PendingConfirm {
  title: string;
  message: string;
  action: string;
  run: () => void;
}
import { AuthService } from '../../../core/services/auth.service';
import { ActivityListComponent } from '../../activity/activity-list.component';

@Component({
  selector: 'app-user-detail',
  standalone: true,
  imports: [
    ActivityListComponent, AvatarComponent,
    DatePipe,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    TabsComponent,
    InfoCardComponent,
    DataTableComponent,
    ModalComponent,
    ConfirmDialogComponent,
    EmptyStateComponent,
    SkeletonComponent,
    LabelPipe,
  ],
  template: `
    <div class="page">
      <app-page-header
        [title]="user()?.username || 'User'"
        [subtitle]="user()?.email"
        [breadcrumbs]="[{ label: 'Users', url: '/admin/users' }, { label: user()?.username || id() }]"
      >
        @if (user(); as u) {
          <app-avatar lead [name]="u.username" [size]="52" />
        }
        @if (user(); as u) {
          <app-status-badge meta [status]="u.statusCode" />
        }
        @if (user()) {
          <button type="button" class="btn btn-secondary" (click)="openStatusModal()">Change status</button>
        }
      </app-page-header>

      @if (loadError()) {
        <div class="panel">
          <app-empty-state title="This user could not be loaded" [description]="loadError()">
            <button type="button" class="btn btn-secondary" (click)="loadUser()">Try again</button>
          </app-empty-state>
        </div>
      } @else if (!user()) {
        <div class="panel panel-body"><app-skeleton [lines]="4" gap="16px" /></div>
      } @else {
        @if (lockedUntil(); as until) {
          <div class="notice notice-warning">
            Sign-in is blocked until {{ until | date: 'd MMM y, HH:mm' }} after too many wrong passwords.
          </div>
        }

        <app-info-card title="Account" [items]="facts()" />

        <app-tabs [tabs]="tabs()" [activeTab]="activeTab()" (tabChange)="activeTab.set($event)" />

        @if (activeTab() === 'roles') {
          <section class="panel">
            <div class="panel-head">
              <h2 class="h3">Roles</h2>
              <button type="button" class="btn btn-secondary btn-sm" (click)="openAssignRoleModal()">Assign role</button>
            </div>
            @if (rolesError()) {
              <app-empty-state title="Roles could not be loaded" [description]="rolesError()">
                <button type="button" class="btn btn-secondary" (click)="loadRoles()">Try again</button>
              </app-empty-state>
            } @else if (!userRoles()) {
              <div class="panel-body"><app-skeleton [lines]="2" gap="12px" /></div>
            } @else {
              <ul class="row-list">
                @for (role of userRoles(); track role.roleCode) {
                  <li>
                    <div>
                      <a class="cell-main" [routerLink]="['/admin/roles', role.roleCode]">{{ role.roleName }}</a>
                      <span class="cell-sub">{{ role.description }}</span>
                    </div>
                    <button
                      type="button"
                      class="btn btn-danger btn-sm"
                      [attr.aria-label]="'Remove role ' + role.roleName"
                      (click)="confirmRevokeRole(role)"
                    >
                      Remove
                    </button>
                  </li>
                } @empty {
                  <li class="text-muted">No roles yet, so this user has no access to anything.</li>
                }
              </ul>
            }
          </section>

          @if (permissionGroups().length) {
            <section class="panel">
              <div class="panel-head"><h2 class="h3">What these roles allow</h2></div>
              <dl class="facts panel-body">
                @for (group of permissionGroups(); track group.resource) {
                  <div>
                    <dt>{{ group.resource | label }}</dt>
                    <dd class="flex flex-wrap gap-1">
                      @for (operation of group.operations; track operation) {
                        <span class="tag">{{ operation | label }}</span>
                      }
                    </dd>
                  </div>
                }
              </dl>
            </section>
          }
        } @else if (activeTab() === 'activity') {
          <app-activity-list [filters]="activityFilters()" emptyText="What this user does on the platform appears here." />
        } @else {
          <app-data-table
            [columns]="sessionColumns"
            [data]="visibleSessions()"
            [loading]="loadingSessions()"
            [page]="sessionPage()"
            [size]="sessionSize()"
            [totalElements]="sessions().length"
            [totalPages]="sessionPages()"
            [emptyTitle]="sessionsError() ? 'Sessions could not be loaded' : 'No sessions'"
            [emptyDescription]="sessionsError() || 'This user is not signed in anywhere.'"
            (pageChange)="sessionPage.set($event)"
            (sizeChange)="sessionSize.set($event); sessionPage.set(0)"
          >
            <div toolbar class="panel-head">
              <h2 class="h3">Sessions</h2>
              <div class="segmented" role="group" aria-label="Sessions to show">
                <button type="button" [attr.aria-pressed]="activeOnly()" (click)="showSessions(true)">Active</button>
                <button type="button" [attr.aria-pressed]="!activeOnly()" (click)="showSessions(false)">All</button>
              </div>
            </div>
            @if (sessionsError()) {
              <button emptyAction type="button" class="btn btn-secondary" (click)="loadSessions()">Try again</button>
            }

            <ng-template #cellTemplate let-val let-row="row" let-col="column">
              @switch (col.key) {
                @case ('userAgent') {
                  <span class="cell-main" [title]="val ?? ''">{{ deviceName(val) }}</span>
                  <span class="cell-sub ref">{{ row.sessionReferenceId }}</span>
                }
                @case ('ipAddress') {
                  {{ val || 'Unknown' }}
                }
                @case ('active') {
                  <app-status-badge [status]="isOpen(row) ? 'ACTIVE' : 'EXPIRED'" [customLabel]="isOpen(row) ? null : 'Ended'" />
                }
                @case ('actions') {
                  @if (isOpen(row)) {
                    <button type="button" class="btn btn-danger btn-sm" (click)="confirmRevokeSession(row)">End</button>
                  }
                }
                @default {
                  {{ val | date: 'd MMM y, HH:mm' }}
                }
              }
            </ng-template>
          </app-data-table>
        }
      }

      <app-modal
        [isOpen]="isStatusModalOpen()"
        title="Change status"
        maxWidth="440px"
        (close)="isStatusModalOpen.set(false)"
      >
        <div class="form-group">
          <label for="statusCode" class="form-label">Status for {{ user()?.username }}</label>
          <select id="statusCode" class="form-control form-select" [(ngModel)]="newStatusCode">
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="LOCKED">Locked</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
          <span class="form-hint">Only active users can sign in.</span>
        </div>
        <ng-container footer>
          <button type="button" class="btn btn-secondary" (click)="isStatusModalOpen.set(false)">Cancel</button>
          <button type="button" class="btn btn-primary" [disabled]="saving()" (click)="submitStatusUpdate()">
            @if (saving()) {
              <span class="spinner"></span>
            }
            Change status
          </button>
        </ng-container>
      </app-modal>

      <app-modal
        [isOpen]="isAssignRoleModalOpen()"
        title="Assign role"
        maxWidth="480px"
        (close)="isAssignRoleModalOpen.set(false)"
      >
        @if (assignableRoles().length) {
          <div class="form-group">
            <label for="assignRoleCode" class="form-label">Role</label>
            <select
              id="assignRoleCode"
              class="form-control form-select"
              [ngModel]="selectedRoleToAssign()"
              (ngModelChange)="selectedRoleToAssign.set($event)"
            >
              @for (r of assignableRoles(); track r.roleCode) {
                <option [value]="r.roleCode">{{ r.roleName }}</option>
              }
            </select>
            <span class="form-hint">{{ selectedRole()?.description }}</span>
          </div>
        } @else {
          <p>{{ allRolesError() || 'This user already has every role.' }}</p>
        }
        <ng-container footer>
          <button type="button" class="btn btn-secondary" (click)="isAssignRoleModalOpen.set(false)">Cancel</button>
          <button
            type="button"
            class="btn btn-primary"
            [disabled]="saving() || !assignableRoles().length"
            (click)="submitAssignRole()"
          >
            @if (saving()) {
              <span class="spinner"></span>
            }
            Assign role
          </button>
        </ng-container>
      </app-modal>

      <app-confirm-dialog
        [isOpen]="!!pending()"
        [title]="pending()?.title ?? ''"
        [message]="pending()?.message ?? ''"
        [confirmText]="pending()?.action ?? ''"
        [isDanger]="true"
        (confirm)="onConfirmedAction()"
        (cancel)="pending.set(null)"
      />
    </div>
  `,
  // Emails, references and session cells stay on one line; on a phone the table scrolls.
  styles: [
    `
      app-info-card ::ng-deep .info-grid { grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
      app-data-table ::ng-deep td { white-space: nowrap; }
    `,
  ],
})
export class UserDetailComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly roleService = inject(RoleService);
  private readonly sessionService = inject(SessionService);
  private readonly notificationService = inject(NotificationService);

  readonly id = input.required<string>(); // Route param
  readonly deviceName = deviceName;

  readonly user = signal<UserResponse | null>(null);
  readonly loadError = signal<string>('');
  readonly userRoles = signal<RoleResponse[] | null>(null);
  readonly rolesError = signal<string>('');
  readonly allRoles = signal<RoleResponse[]>([]);
  readonly allRolesError = signal<string>('');
  readonly sessions = signal<SessionResponse[]>([]);
  readonly loadingSessions = signal<boolean>(true);
  readonly sessionsError = signal<string>('');
  readonly activeOnly = signal<boolean>(true);
  readonly sessionPage = signal<number>(0);
  readonly sessionSize = signal<number>(10);

  readonly activeTab = signal<string>('roles');
  readonly saving = signal<boolean>(false);
  readonly isStatusModalOpen = signal<boolean>(false);
  newStatusCode = 'ACTIVE';
  readonly isAssignRoleModalOpen = signal<boolean>(false);
  readonly selectedRoleToAssign = signal<string>('');
  readonly pending = signal<PendingConfirm | null>(null);

  readonly seesActivity = inject(AuthService).hasPermission('ACTIVITY_READ');
  readonly activityFilters = computed(() => [{ actor: this.user()?.username, signIns: true }]);

  readonly tabs = computed<TabItem[]>(() => [
    { id: 'roles', label: 'Roles and access', count: this.userRoles()?.length },
    ...(this.seesActivity ? [{ id: 'activity', label: 'Activity' }] : []),
    { id: 'sessions', label: 'Sessions' },
  ]);

  readonly sessionColumns: TableColumn[] = [
    { key: 'userAgent', label: 'Device' },
    { key: 'ipAddress', label: 'IP address', width: '160px' },
    { key: 'createdAt', label: 'Signed in', width: '180px' },
    { key: 'lastAccessedAt', label: 'Last used', width: '180px' },
    { key: 'active', label: 'Status', width: '120px' },
    { key: 'actions', label: '', width: '80px', align: 'right' },
  ];

  readonly lockedUntil = computed(() => {
    const until = this.user()?.lockedUntil;
    return until && new Date(until) > new Date() ? until : null;
  });

  readonly facts = computed<InfoItem[]>(() => {
    const u = this.user();
    if (!u) return [];
    const date = (value: string) => formatDate(value, 'd MMM y, HH:mm', 'en-US');
    return [
      { label: 'Email', value: u.email, copyable: true },
      { label: 'Email verified', value: u.emailVerified ? 'Yes' : 'No' },
      { label: 'Last sign-in', value: u.lastLoginAt ? date(u.lastLoginAt) : 'Never' },
      { label: 'Wrong passwords since last sign-in', value: String(u.failedLoginCount) },
      { label: 'Created', value: date(u.createdAt) },
      { label: 'Reference', value: u.referenceId, isCode: true, copyable: true },
    ];
  });

  readonly permissionGroups = computed(() =>
    groupCodes((this.userRoles() ?? []).flatMap((role) => role.permissions ?? [])),
  );

  readonly assignableRoles = computed(() => {
    const held = new Set((this.userRoles() ?? []).map((r) => r.roleCode));
    return this.allRoles().filter((r) => !held.has(r.roleCode));
  });
  readonly selectedRole = computed(() => this.allRoles().find((r) => r.roleCode === this.selectedRoleToAssign()));

  readonly sessionPages = computed(() => Math.ceil(this.sessions().length / this.sessionSize()));
  readonly visibleSessions = computed(() => {
    const start = this.sessionPage() * this.sessionSize();
    return this.sessions().slice(start, start + this.sessionSize());
  });

  ngOnInit(): void {
    this.loadUser();
    this.loadRoles();
    this.loadAllRoles();
    this.loadSessions();
  }

  loadUser(): void {
    this.loadError.set('');
    this.userService.getUserDetail({ referenceId: this.id() }).subscribe({
      next: (res) => this.user.set(res.data),
      error: (err) => this.loadError.set(err?.error?.message || 'The server did not respond.'),
    });
  }

  loadRoles(): void {
    this.rolesError.set('');
    this.userService.getUserRoles({ userReferenceId: this.id() }).subscribe({
      next: (res) => this.userRoles.set(res.data ?? []),
      error: (err) => this.rolesError.set(err?.error?.message || 'The server did not respond.'),
    });
  }

  private loadAllRoles(): void {
    this.allRolesError.set('');
    this.roleService.searchRoles({ size: 100 }).subscribe({
      next: (res) => {
        this.allRoles.set(res.data?.items ?? []);
        this.selectedRoleToAssign.set(this.assignableRoles()[0]?.roleCode ?? '');
      },
      error: () => this.allRolesError.set('The list of roles could not be loaded. Close this and try again.'),
    });
  }

  loadSessions(): void {
    this.loadingSessions.set(true);
    this.sessionsError.set('');
    this.sessionService
      .searchSessions({ userReferenceId: this.id(), statusCode: this.activeOnly() ? 'ACTIVE' : undefined, size: 100 })
      .subscribe({
        next: (res) => {
          // The API returns sessions in no particular order.
          const newestFirst = [...(res.data?.items ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          this.sessions.set(newestFirst);
          this.sessionPage.set(0);
          this.loadingSessions.set(false);
        },
        error: (err) => {
          this.sessions.set([]);
          this.sessionsError.set(err?.error?.message || 'The server did not respond.');
          this.loadingSessions.set(false);
        },
      });
  }

  showSessions(activeOnly: boolean): void {
    this.activeOnly.set(activeOnly);
    this.loadSessions();
  }

  isOpen(session: SessionResponse): boolean {
    return session.active && new Date(session.expiresAt) > new Date();
  }

  openStatusModal(): void {
    this.newStatusCode = this.user()?.statusCode ?? 'ACTIVE';
    this.isStatusModalOpen.set(true);
  }

  submitStatusUpdate(): void {
    const u = this.user();
    if (!u) return;

    this.saving.set(true);
    this.userService
      .updateUserStatus({ referenceId: u.referenceId, statusCode: this.newStatusCode, expectedVersion: u.version })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.isStatusModalOpen.set(false);
          this.notificationService.success(
            `${u.username} is now ${this.newStatusCode.toLowerCase()}`,
            'Status changed',
          );
          this.loadUser();
        },
        error: (err) => {
          this.saving.set(false);
          this.notificationService.error(err?.error?.message || 'The status could not be changed');
        },
      });
  }

  openAssignRoleModal(): void {
    if (this.allRolesError()) this.loadAllRoles();
    this.selectedRoleToAssign.set(this.assignableRoles()[0]?.roleCode ?? '');
    this.isAssignRoleModalOpen.set(true);
  }

  submitAssignRole(): void {
    const role = this.selectedRole();
    if (!role) return;

    this.saving.set(true);
    this.userService.assignRole({ userReferenceId: this.id(), roleCode: role.roleCode }).subscribe({
      next: () => {
        this.saving.set(false);
        this.isAssignRoleModalOpen.set(false);
        this.notificationService.success(role.roleName, 'Role assigned');
        this.loadRoles();
      },
      error: (err) => {
        this.saving.set(false);
        this.notificationService.error(err?.error?.message || 'The role could not be assigned');
      },
    });
  }

  confirmRevokeRole(role: RoleResponse): void {
    this.pending.set({
      title: 'Remove role',
      message: `${this.user()?.username} will lose everything that only ${role.roleName} allows.`,
      action: 'Remove role',
      run: () =>
        this.userService.revokeRole({ userReferenceId: this.id(), roleCode: role.roleCode }).subscribe({
          next: () => {
            this.notificationService.success(role.roleName, 'Role removed');
            this.loadRoles();
          },
          error: (err) => this.notificationService.error(err?.error?.message || 'The role could not be removed'),
        }),
    });
  }

  confirmRevokeSession(session: SessionResponse): void {
    this.pending.set({
      title: 'End session',
      message: `${this.user()?.username} will have to sign in again on ${deviceName(session.userAgent)}.`,
      action: 'End session',
      run: () =>
        this.sessionService
          .revokeSession({ sessionReferenceId: session.sessionReferenceId, userReferenceId: this.id() })
          .subscribe({
            next: () => {
              this.notificationService.success(deviceName(session.userAgent), 'Session ended');
              this.loadSessions();
            },
            error: (err) => this.notificationService.error(err?.error?.message || 'The session could not be ended'),
          }),
    });
  }

  onConfirmedAction(): void {
    const pending = this.pending();
    this.pending.set(null);
    pending?.run();
  }
}
