import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { SessionResponse, UserResponse } from '../../../core/models/identity.models';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SessionService } from '../../../core/services/session.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { deviceLabel } from '../device-label';
import { UserFilterComponent } from '../user-filter/user-filter.component';

@Component({
  selector: 'app-session-list',
  standalone: true,
  imports: [
    DatePipe,
    RouterModule,
    FormsModule,
    PageHeaderComponent,
    FilterBarComponent,
    DataTableComponent,
    StatusBadgeComponent,
    ConfirmDialogComponent,
    IconComponent,
    UserFilterComponent,
  ],
  template: `
    <div class="page">
      <app-page-header title="Sessions" subtitle="Where a user is signed in. End a session to sign that device out.">
          @if (user(); as selected) {
            <a class="btn btn-ghost" [routerLink]="['/admin/users', selected.referenceId]">View {{ selected.username }}</a>
          }
        <button type="button" class="btn btn-secondary" [disabled]="loading()" (click)="loadSessions()">
          <app-icon name="refresh" />
          Refresh
        </button>
      </app-page-header>

      @if (error()) {
        <div class="notice notice-danger items-center justify-between" role="alert">
          {{ error() }}
          <button type="button" class="btn btn-secondary btn-sm" (click)="loadSessions()">Try again</button>
        </div>
      }

      <app-data-table
        [columns]="columns"
        [data]="sessions()"
        [loading]="loading()"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        [emptyTitle]="emptyTitle()"
        [emptyDescription]="emptyDescription()"
        (pageChange)="onPageChange($event)"
        (sizeChange)="onSizeChange($event)"
      >
        <app-filter-bar toolbar [hasActiveFilters]="hasActiveFilters()" (reset)="onResetFilters()">
          <ng-container filters>
            <app-user-filter [user]="user()" (userChange)="onUserChange($event)" />
            <select
              class="form-control form-select"
              [ngModel]="status()"
              (ngModelChange)="onStatusChange($event)"
              aria-label="Status"
            >
              <option value="">Any status</option>
              <option value="ACTIVE">Active</option>
            </select>
          </ng-container>
        </app-filter-bar>

        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('userAgent') {
              <span class="cell-main nowrap" [title]="val || ''">{{ deviceLabel(val) }}</span>
              <span class="cell-sub ref nowrap">{{ row.sessionReferenceId }}</span>
            }
            @case ('ipAddress') {
              @if (val) {
                <span class="num">{{ val }}</span>
              } @else {
                <span class="text-muted">Not recorded</span>
              }
            }
            @case ('active') {
              @if (!val) {
                <app-status-badge status="INACTIVE" customLabel="Ended" />
              } @else if (isExpired(row)) {
                <app-status-badge status="EXPIRED" />
              } @else {
                <app-status-badge status="ACTIVE" />
              }
            }
            @case ('actions') {
              @if (row.active && !isExpired(row)) {
                <button
                  type="button"
                  class="btn-icon"
                  (click)="confirmRevoke(row)"
                  [attr.aria-label]="'End session on ' + deviceLabel(row.userAgent)"
                  title="End session"
                >
                  <app-icon name="logout" />
                </button>
              }
            }
            @default {
              <span class="nowrap">{{ val | date: 'd MMM y, HH:mm' }}</span>
            }
          }
        </ng-template>
      </app-data-table>

      <app-confirm-dialog
        [isOpen]="isRevokeDialogOpen()"
        title="End session"
        [message]="revokeMessage()"
        [isDanger]="true"
        [loading]="revoking()"
        confirmText="End session"
        (confirm)="submitRevoke()"
        (cancel)="isRevokeDialogOpen.set(false)"
      />
    </div>
  `,
  styles: [`.nowrap { white-space: nowrap; }`],
})
export class SessionListComponent implements OnInit {
  private readonly sessionService = inject(SessionService);
  private readonly notificationService = inject(NotificationService);
  private readonly me = inject(AuthService).currentUser;

  readonly sessions = signal<SessionResponse[]>([]);
  readonly loading = signal<boolean>(true);
  readonly error = signal<string>('');
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);
  /** The API lists sessions one user at a time, so start with the signed-in user. */
  readonly user = signal<UserResponse | null>(this.me());
  readonly status = signal<string>('');

  readonly isRevokeDialogOpen = signal<boolean>(false);
  readonly revoking = signal<boolean>(false);
  readonly selectedSession = signal<SessionResponse | null>(null);
  private request?: Subscription;

  readonly deviceLabel = deviceLabel;
  readonly columns: TableColumn[] = [
    { key: 'userAgent', label: 'Device' },
    { key: 'ipAddress', label: 'IP address', width: '180px' },
    { key: 'active', label: 'Status', width: '140px' },
    { key: 'createdAt', label: 'Signed in', width: '180px' },
    { key: 'lastAccessedAt', label: 'Last active', width: '180px' },
    { key: 'actions', label: '', width: '64px', align: 'right' },
  ];

  readonly hasActiveFilters = computed(
    () => !!this.status() || this.user()?.referenceId !== this.me()?.referenceId,
  );
  readonly emptyTitle = computed(() =>
    this.error() ? 'Nothing to show' : this.user() ? 'No sessions' : 'Choose a user',
  );
  readonly emptyDescription = computed(() => {
    const user = this.user();
    if (this.error()) return 'Sessions could not be loaded.';
    if (!user) return 'Enter a username, email or reference to see where they are signed in.';
    return `${user.username} has no ${this.status() ? 'active ' : ''}sessions.`;
  });
  readonly revokeMessage = computed(() => {
    const session = this.selectedSession();
    if (!session) return '';
    const place = session.ipAddress ? ` at ${session.ipAddress}` : '';
    return `${this.user()?.username ?? 'The user'} will have to sign in again on ${deviceLabel(session.userAgent)}${place}.`;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.request?.unsubscribe());
  }

  ngOnInit(): void {
    this.loadSessions();
  }

  loadSessions(): void {
    this.request?.unsubscribe();
    this.error.set('');
    const user = this.user();
    if (!user) {
      this.showSessions([], 0, 0);
      return;
    }

    this.loading.set(true);
    this.request = this.sessionService
      .searchSessions({
        page: this.page(),
        size: this.size(),
        userReferenceId: user.referenceId,
        statusCode: this.status() || undefined,
      })
      .subscribe({
        next: (res) =>
          this.showSessions(res.data?.items ?? [], res.data?.totalElements ?? 0, res.data?.totalPages ?? 0),
        error: (err) => {
          this.showSessions([], 0, 0);
          this.error.set(err?.error?.message || 'Sessions could not be loaded.');
        },
      });
  }

  isExpired(session: SessionResponse): boolean {
    return new Date(session.expiresAt).getTime() < Date.now();
  }

  onUserChange(user: UserResponse | null): void {
    this.user.set(user);
    this.page.set(0);
    this.loadSessions();
  }

  onStatusChange(status: string): void {
    this.status.set(status);
    this.page.set(0);
    this.loadSessions();
  }

  onResetFilters(): void {
    this.status.set('');
    this.onUserChange(this.me());
  }

  onPageChange(p: number): void {
    this.page.set(p);
    this.loadSessions();
  }

  onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadSessions();
  }

  confirmRevoke(session: SessionResponse): void {
    this.selectedSession.set(session);
    this.isRevokeDialogOpen.set(true);
  }

  submitRevoke(): void {
    const s = this.selectedSession();
    if (!s) return;

    this.revoking.set(true);
    this.sessionService
      .revokeSession({ sessionReferenceId: s.sessionReferenceId, userReferenceId: s.userReferenceId })
      .subscribe({
        next: () => {
          this.revoking.set(false);
          this.isRevokeDialogOpen.set(false);
          this.notificationService.success(`Session ended on ${deviceLabel(s.userAgent)}`);
          this.loadSessions();
        },
        error: (err) => {
          this.revoking.set(false);
          this.isRevokeDialogOpen.set(false);
          this.notificationService.error(err?.error?.message || 'The session could not be ended');
        },
      });
  }

  private showSessions(items: SessionResponse[], totalElements: number, totalPages: number): void {
    this.sessions.set(items);
    this.totalElements.set(totalElements);
    this.totalPages.set(totalPages);
    this.loading.set(false);
  }
}
