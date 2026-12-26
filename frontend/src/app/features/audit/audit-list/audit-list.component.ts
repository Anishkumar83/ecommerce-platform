import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { UserResponse } from '../../../core/models/identity.models';
import { UserService } from '../../../core/services/user.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { DrawerComponent } from '../../../shared/components/drawer/drawer.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { deviceLabel } from '../../sessions/device-label';
import { UserFilterComponent } from '../../sessions/user-filter/user-filter.component';
import { AuditEntry, AuditLogService } from '../audit-log.service';

/** Every event identity-service records, in the words people use. */
const EVENTS: Record<string, string> = {
  LOGIN_SUCCESS: 'Signed in',
  LOGOUT: 'Signed out',
  LOGOUT_ALL_SESSIONS: 'Signed out everywhere',
  REFRESH_TOKEN: 'Session renewed',
  SESSION_REVOKED: 'Session ended',
  TOKEN_REUSE_DETECTED: 'Token reuse detected',
  ACCOUNT_LOCKED: 'Account locked',
  PASSWORD_RESET_REQUESTED: 'Password reset requested',
  PASSWORD_RESET_COMPLETED: 'Password reset',
  CREATE_USER: 'User created',
  UPDATE_USER_STATUS: 'User status changed',
  ASSIGN_USER_ROLE: 'Role given to user',
  REVOKE_USER_ROLE: 'Role taken from user',
  CREATE_ROLE: 'Role created',
  CREATE_PERMISSION: 'Permission created',
  ASSIGN_PERMISSION_ROLE: 'Permission added to role',
  REVOKE_PERMISSION_ROLE: 'Permission removed from role',
};

@Component({
  selector: 'app-audit-list',
  standalone: true,
  imports: [
    DatePipe,
    FormsModule,
    RouterModule,
    PageHeaderComponent,
    FilterBarComponent,
    DataTableComponent,
    StatusBadgeComponent,
    DrawerComponent,
    IconComponent,
    LabelPipe,
    UserFilterComponent,
  ],
  template: `
    <div class="page">
      <app-page-header title="Audit logs" subtitle="Sign-ins, password resets and access changes, newest first.">
        <button type="button" class="btn btn-secondary" [disabled]="loading()" (click)="loadAuditLogs()">
          <app-icon name="refresh" />
          Refresh
        </button>
      </app-page-header>

      @if (error()) {
        <div class="notice notice-danger items-center justify-between" role="alert">
          {{ error() }}
          <button type="button" class="btn btn-secondary btn-sm" (click)="loadAuditLogs()">Try again</button>
        </div>
      }

      <app-data-table
        [columns]="columns"
        [data]="logs()"
        [loading]="loading()"
        [rowClickable]="true"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        [emptyTitle]="error() ? 'Nothing to show' : 'No events match'"
        [emptyDescription]="error() ? 'The audit log could not be loaded.' : 'Try another event or clear the filters.'"
        (rowClick)="selected.set($event)"
        (pageChange)="onPageChange($event)"
        (sizeChange)="onSizeChange($event)"
      >
        <app-filter-bar toolbar [hasActiveFilters]="!!user() || !!eventCode()" (reset)="onResetFilters()">
          <ng-container filters>
            <app-user-filter [user]="user()" (userChange)="onUserChange($event)" />
            <select
              class="form-control form-select"
              [ngModel]="eventCode()"
              (ngModelChange)="onEventChange($event)"
              aria-label="Event"
            >
              <option value="">Any event</option>
              @for (event of eventOptions; track event[0]) {
                <option [value]="event[0]">{{ event[1] }}</option>
              }
            </select>
          </ng-container>
        </app-filter-bar>

        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('eventCode') {
              <button type="button" class="open cell-main" (click)="selected.set(row); $event.stopPropagation()">
                {{ events[val] || (val | label) }}
              </button>
              <span class="cell-sub">{{ message(row) }}</span>
            }
            @case ('userReferenceId') {
              @if (val) {
                <a [routerLink]="['/admin/users', val]" (click)="$event.stopPropagation()">{{ names()[val] || val }}</a>
              } @else {
                <span class="text-muted">Not recorded</span>
              }
            }
            @case ('resultCode') {
              <app-status-badge [status]="val" />
            }
            @case ('userAgent') {
              <span class="nowrap">{{ deviceLabel(val) }}</span>
              @if (row.ipAddress) {
                <span class="cell-sub num">{{ row.ipAddress }}</span>
              }
            }
            @case ('createdAt') {
              <span class="nowrap">{{ val | date: 'd MMM y, HH:mm' }}</span>
            }
          }
        </ng-template>
      </app-data-table>

      <app-drawer [isOpen]="!!selected()" [title]="drawerTitle()" width="480px" (close)="selected.set(null)">
        @if (selected(); as entry) {
          <div class="stack">
            @if (message(entry)) {
              <p>{{ message(entry) }}</p>
            }
            <dl class="facts">
              <div>
                <dt>Result</dt>
                <dd><app-status-badge [status]="entry.resultCode" /></dd>
              </div>
              <div>
                <dt>When</dt>
                <dd>{{ entry.createdAt | date: 'd MMM y, HH:mm:ss' }}</dd>
              </div>
              <div>
                <dt>User</dt>
                <dd>
                  @if (entry.userReferenceId; as ref) {
                    <a [routerLink]="['/admin/users', ref]">{{ names()[ref] || ref }}</a>
                  } @else {
                    Not recorded
                  }
                </dd>
              </div>
              <div>
                <dt>IP address</dt>
                <dd>{{ entry.ipAddress || 'Not recorded' }}</dd>
              </div>
              @for (detail of details(entry); track detail[0]) {
                <div>
                  <dt>{{ detail[0] | label }}</dt>
                  <dd>{{ detail[1] }}</dd>
                </div>
              }
              <div class="field-wide">
                <dt>Device</dt>
                <dd>{{ deviceLabel(entry.userAgent) }}</dd>
                @if (entry.userAgent && entry.userAgent !== deviceLabel(entry.userAgent)) {
                  <dd><span class="cell-sub">{{ entry.userAgent }}</span></dd>
                }
              </div>
              <div class="field-wide">
                <dt>Event reference</dt>
                <dd><span class="ref">{{ entry.referenceId }}</span></dd>
              </div>
              @if (entry.correlationId) {
                <div class="field-wide">
                  <dt>Correlation ID</dt>
                  <dd><span class="ref">{{ entry.correlationId }}</span></dd>
                </div>
              }
            </dl>
          </div>
        }
      </app-drawer>
    </div>
  `,
  styles: [`.open { min-width: 200px; padding: 0; border: 0; background: none; font: inherit; font-weight: 550; text-align: left; cursor: pointer; } .nowrap { white-space: nowrap; }`],
})
export class AuditListComponent implements OnInit {
  private readonly auditLog = inject(AuditLogService);
  private readonly userService = inject(UserService);

  readonly logs = signal<AuditEntry[]>([]);
  readonly loading = signal<boolean>(true);
  readonly error = signal<string>('');
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);
  readonly user = signal<UserResponse | null>(null);
  readonly eventCode = signal<string>('');
  readonly selected = signal<AuditEntry | null>(null);
  /** Usernames by reference; entries only carry the reference. */
  readonly names = signal<Record<string, string>>({});
  private readonly requestedNames = new Set<string>();
  private request?: Subscription;

  readonly events = EVENTS;
  readonly eventOptions = Object.entries(EVENTS);
  readonly deviceLabel = deviceLabel;
  readonly drawerTitle = computed(() => {
    const code = this.selected()?.eventCode;
    return code ? EVENTS[code] || new LabelPipe().transform(code) : '';
  });

  readonly columns: TableColumn[] = [
    { key: 'eventCode', label: 'Event' },
    { key: 'userReferenceId', label: 'User', width: '200px' },
    { key: 'resultCode', label: 'Result', width: '130px' },
    { key: 'userAgent', label: 'Device', width: '200px' },
    { key: 'createdAt', label: 'When', width: '180px' },
  ];

  constructor() {
    inject(DestroyRef).onDestroy(() => this.request?.unsubscribe());
  }

  ngOnInit(): void {
    this.loadAuditLogs();
  }

  loadAuditLogs(): void {
    this.request?.unsubscribe();
    this.loading.set(true);
    this.error.set('');
    this.request = this.auditLog
      .search({
        page: this.page(),
        size: this.size(),
        userReferenceId: this.user()?.referenceId,
        eventCode: this.eventCode() || undefined,
      })
      .subscribe({
        next: (res) => {
          this.showLogs(res.data?.items ?? [], res.data?.totalElements ?? 0, res.data?.totalPages ?? 0);
          this.loadNames();
        },
        error: (err) => {
          this.showLogs([], 0, 0);
          this.error.set(err?.error?.message || 'The audit log could not be loaded.');
        },
      });
  }

  message(entry: AuditEntry): string {
    const { message } = this.metadata(entry);
    return typeof message === 'string' ? message : '';
  }

  details(entry: AuditEntry): [string, string][] {
    return Object.entries(this.metadata(entry))
      .filter(([key]) => key !== 'message')
      .map(([key, value]) => [key, typeof value === 'object' ? JSON.stringify(value) : String(value)]);
  }

  onUserChange(user: UserResponse | null): void {
    this.user.set(user);
    this.page.set(0);
    this.loadAuditLogs();
  }

  onEventChange(code: string): void {
    this.eventCode.set(code);
    this.page.set(0);
    this.loadAuditLogs();
  }

  onResetFilters(): void {
    this.eventCode.set('');
    this.onUserChange(null);
  }

  onPageChange(p: number): void {
    this.page.set(p);
    this.loadAuditLogs();
  }

  onSizeChange(s: number): void {
    this.size.set(s);
    this.page.set(0);
    this.loadAuditLogs();
  }

  private metadata(entry: AuditEntry): Record<string, unknown> {
    try {
      const parsed = JSON.parse(entry.metadataJson || '{}');
      return parsed && typeof parsed === 'object' ? parsed : { message: String(parsed) };
    } catch {
      return { message: entry.metadataJson };
    }
  }

  private showLogs(items: AuditEntry[], totalElements: number, totalPages: number): void {
    this.logs.set(items);
    this.totalElements.set(totalElements);
    this.totalPages.set(totalPages);
    this.loading.set(false);
  }

  private loadNames(): void {
    for (const { userReferenceId: ref } of this.logs()) {
      if (!ref || this.requestedNames.has(ref)) continue;
      this.requestedNames.add(ref);
      this.userService.getUserDetail({ referenceId: ref }).subscribe({
        next: (res) => this.names.update((names) => ({ ...names, [ref]: res.data?.username ?? ref })),
        // The reference stays visible; the next load tries again.
        error: () => this.requestedNames.delete(ref),
      });
    }
  }
}
