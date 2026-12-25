import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SessionService } from '../../../core/services/session.service';
import { NotificationService } from '../../../core/services/notification.service';
import { SessionResponse, SessionSearchRequest } from '../../../core/models/identity.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-session-list',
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
    ConfirmDialogComponent
  ],
  template: `
    <div class="session-list-page animate-fade-in">
      <app-page-header
        title="Active User Sessions"
        subtitle="Inspect and manage live authenticated client device sessions across the platform"
        [breadcrumbs]="[{ label: 'Dashboard', url: '/dashboard' }, { label: 'Sessions' }]"
      >
        <button type="button" class="btn btn-secondary" (click)="loadSessions()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
            <path d="M16 21h5v-5"/>
          </svg>
          Refresh Sessions
        </button>
      </app-page-header>

      <!-- Filter Bar -->
      <app-filter-bar
        [hasActiveFilters]="!!userRefFilter()"
        (reset)="onResetFilters()"
      >
        <div filters class="filters-group">
          <app-search-bar
            placeholder="Filter by user reference ID..."
            [value]="userRefFilter()"
            (searchChange)="onSearchChange($event)"
          ></app-search-bar>
        </div>
      </app-filter-bar>

      <!-- Data Table -->
      <app-data-table
        [columns]="columns"
        [data]="sessions()"
        [loading]="loading()"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        emptyTitle="No active sessions found"
        emptyDescription="There are currently no active sessions matching your query."
        (pageChange)="onPageChange($event)"
        (sizeChange)="onSizeChange($event)"
      >
        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('sessionReferenceId') {
              <code class="font-mono session-code">{{ val }}</code>
            }
            @case ('userReferenceId') {
              <a [routerLink]="['/users', val]" class="font-mono user-link">
                {{ val }}
              </a>
            }
            @case ('active') {
              <app-status-badge [status]="val ? 'ACTIVE' : 'EXPIRED'"></app-status-badge>
            }
            @case ('lastAccessedAt') {
              <span class="text-secondary">{{ val ? (val | date:'medium') : '—' }}</span>
            }
            @case ('actions') {
              <div class="actions-cell">
                <button
                  type="button"
                  class="btn btn-ghost btn-sm text-danger"
                  [disabled]="!row.active"
                  (click)="confirmRevoke(row)"
                >
                  Revoke
                </button>
              </div>
            }
          }
        </ng-template>
      </app-data-table>

      <!-- Confirm Revoke Dialog -->
      <app-confirm-dialog
        [isOpen]="isRevokeDialogOpen()"
        title="Revoke Session"
        [message]="revokeMessage()"
        [isDanger]="true"
        confirmText="Revoke Session"
        (confirm)="submitRevoke()"
        (cancel)="isRevokeDialogOpen.set(false)"
      ></app-confirm-dialog>
    </div>
  `,
  styles: [`
    .session-list-page {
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

    .session-code {
      font-size: 11px;
      color: var(--text-primary);
    }

    .user-link {
      font-size: var(--font-size-xs);
      color: var(--color-primary);
      text-decoration: underline;
    }

    .text-danger {
      color: var(--color-danger) !important;
    }

    .actions-cell {
      display: flex;
      justify-content: flex-end;
    }
  `]
})
export class SessionListComponent implements OnInit {
  private readonly sessionService = inject(SessionService);
  private readonly notificationService = inject(NotificationService);

  readonly sessions = signal<SessionResponse[]>([]);
  readonly loading = signal<boolean>(true);
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);
  readonly userRefFilter = signal<string>('');

  readonly isRevokeDialogOpen = signal<boolean>(false);
  readonly selectedSession = signal<SessionResponse | null>(null);

  readonly columns: TableColumn[] = [
    { key: 'sessionReferenceId', label: 'Session Reference ID', width: '200px' },
    { key: 'userReferenceId', label: 'User ID', width: '170px' },
    { key: 'ipAddress', label: 'IP Address', width: '130px' },
    { key: 'userAgent', label: 'Client Device' },
    { key: 'active', label: 'State', width: '110px', type: 'badge' },
    { key: 'lastAccessedAt', label: 'Last Active', width: '180px' },
    { key: 'actions', label: 'Actions', width: '110px', align: 'right' }
  ];

  revokeMessage(): string {
    const s = this.selectedSession();
    return s
      ? `Are you sure you want to forcibly terminate session ${s.sessionReferenceId} from IP ${s.ipAddress}?`
      : 'Are you sure you want to revoke this session?';
  }

  ngOnInit(): void {
    this.loadSessions();
  }

  loadSessions(): void {
    this.loading.set(true);

    const req: SessionSearchRequest = {
      page: this.page(),
      size: this.size(),
      userReferenceId: this.userRefFilter() || undefined
    };

    this.sessionService.searchSessions(req).subscribe({
      next: (res) => {
        if (res.data) {
          this.sessions.set(res.data.items || []);
          this.totalElements.set(res.data.totalElements);
          this.totalPages.set(res.data.totalPages);
        }
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.notificationService.error(err?.error?.message || 'Failed to fetch sessions');
      }
    });
  }

  onSearchChange(term: string): void {
    this.userRefFilter.set(term);
    this.page.set(0);
    this.loadSessions();
  }

  onResetFilters(): void {
    this.userRefFilter.set('');
    this.page.set(0);
    this.loadSessions();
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

    this.sessionService.revokeSession({
      sessionReferenceId: s.sessionReferenceId,
      userReferenceId: s.userReferenceId
    }).subscribe({
      next: () => {
        this.isRevokeDialogOpen.set(false);
        this.notificationService.success(`Session ${s.sessionReferenceId} has been revoked`);
        this.loadSessions();
      },
      error: (err) => {
        this.isRevokeDialogOpen.set(false);
        this.notificationService.error(err?.error?.message || 'Failed to revoke session');
      }
    });
  }
}
