import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuditService } from '../../../core/services/audit.service';
import { AuditLog } from '../../../core/models/identity.models';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { DrawerComponent } from '../../../shared/components/drawer/drawer.component';
import { InfoCardComponent, InfoItem } from '../../../shared/cards/info-card/info-card.component';

@Component({
  selector: 'app-audit-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    PageHeaderComponent,
    DataTableComponent,
    StatusBadgeComponent,
    DrawerComponent,
    InfoCardComponent
  ],
  template: `
    <div class="audit-list-page animate-fade-in">
      <app-page-header
        title="Audit Logs & Security Trail"
        subtitle="Chronological trail of platform authentication attempts, role assignments, and security events"
        [breadcrumbs]="[{ label: 'Dashboard', url: '/dashboard' }, { label: 'Audit Logs' }]"
      >
        <button type="button" class="btn btn-secondary" (click)="loadAuditLogs()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="btn-icon-svg">
            <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
            <path d="M3 3v5h5"/>
            <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>
            <path d="M16 21h5v-5"/>
          </svg>
          Refresh
        </button>
      </app-page-header>

      <!-- Rule 40 Integration Banner -->
      <div class="integration-notice surface-card">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="notice-icon">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="16" x2="12" y2="12"/>
          <line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
        <div class="notice-content">
          <span class="notice-title">Backend Architecture Note</span>
          <p class="notice-desc">
            The backend possesses internal <code>AuditService</code> and <code>iam_auth_audit</code> table.
            When <code>POST /api/v1/audit/search</code> is exposed by the backend team, this screen seamlessly switches from local telemetry to real-time database audit streaming.
          </p>
        </div>
      </div>

      <!-- Data Table -->
      <app-data-table
        [columns]="columns"
        [data]="logs()"
        [loading]="loading()"
        [page]="page()"
        [size]="size()"
        [totalElements]="totalElements()"
        [totalPages]="totalPages()"
        emptyTitle="No audit records"
        emptyDescription="There are no security audit logs recorded."
        (pageChange)="onPageChange($event)"
        (sizeChange)="onSizeChange($event)"
      >
        <ng-template #cellTemplate let-val let-row="row" let-col="column">
          @switch (col.key) {
            @case ('action') {
              <div class="action-cell">
                <span class="font-medium text-primary">{{ row.action.replace('_', ' ') }}</span>
                <span class="text-muted text-truncate" style="font-size: 11px;">{{ row.details }}</span>
              </div>
            }
            @case ('username') {
              <span class="font-mono" style="font-size: 12px;">{{ row.username || 'SYSTEM' }}</span>
            }
            @case ('status') {
              <app-status-badge [status]="val"></app-status-badge>
            }
            @case ('correlationId') {
              <code class="font-mono corr-code">{{ val || '—' }}</code>
            }
            @case ('createdAt') {
              <span class="text-secondary">{{ val | date:'medium' }}</span>
            }
            @case ('actions') {
              <button type="button" class="btn btn-secondary btn-sm" (click)="inspectLog(row)">
                Inspect
              </button>
            }
          }
        </ng-template>
      </app-data-table>

      <!-- Side Drawer for Detailed Event Inspection -->
      <app-drawer
        [isOpen]="isDrawerOpen()"
        title="Security Audit Inspection"
        width="480px"
        (close)="isDrawerOpen.set(false)"
      >
        @if (selectedLog()) {
          <div class="drawer-content">
            <app-info-card
              title="Event Telemetry"
              [items]="drawerItems()"
            ></app-info-card>

            <div class="surface-card raw-details-card">
              <h4 class="raw-title">Details & Metadata</h4>
              <p class="raw-content">{{ selectedLog()!.details }}</p>
            </div>
          </div>
        }
      </app-drawer>
    </div>
  `,
  styles: [`
    .audit-list-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .btn-icon-svg {
      width: 16px;
      height: 16px;
    }

    .integration-notice {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      padding: var(--space-4);
      background-color: var(--color-info-bg);
      border: 1px solid var(--color-info-border);
      border-radius: var(--radius-lg);
    }

    .notice-icon {
      width: 20px;
      height: 20px;
      color: var(--color-info);
      flex-shrink: 0;
      margin-top: 2px;
    }

    .notice-content {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .notice-title {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--color-info);
    }

    .notice-desc {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 0;

      code {
        background-color: var(--bg-surface);
        padding: 1px 4px;
        border-radius: var(--radius-xs);
        border: 1px solid var(--border-default);
      }
    }

    .action-cell {
      display: flex;
      flex-direction: column;
    }

    .corr-code {
      font-size: 11px;
      color: var(--text-secondary);
    }

    .drawer-content {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .raw-details-card {
      padding: var(--space-5);
    }

    .raw-title {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin-bottom: var(--space-2);
    }

    .raw-content {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      line-height: var(--line-height-normal);
      margin: 0;
      word-break: break-word;
    }
  `]
})
export class AuditListComponent implements OnInit {
  private readonly auditService = inject(AuditService);

  readonly logs = signal<AuditLog[]>([]);
  readonly loading = signal<boolean>(true);
  readonly page = signal<number>(0);
  readonly size = signal<number>(20);
  readonly totalElements = signal<number>(0);
  readonly totalPages = signal<number>(0);

  readonly isDrawerOpen = signal<boolean>(false);
  readonly selectedLog = signal<AuditLog | null>(null);
  readonly drawerItems = signal<InfoItem[]>([]);

  readonly columns: TableColumn[] = [
    { key: 'action', label: 'Action Event', width: '220px' },
    { key: 'username', label: 'Actor', width: '130px' },
    { key: 'status', label: 'Status', width: '120px', type: 'badge' },
    { key: 'ipAddress', label: 'IP Address', width: '130px' },
    { key: 'correlationId', label: 'Correlation ID', width: '160px' },
    { key: 'createdAt', label: 'Timestamp', width: '180px' },
    { key: 'actions', label: 'Actions', width: '100px', align: 'right' }
  ];

  ngOnInit(): void {
    this.loadAuditLogs();
  }

  loadAuditLogs(): void {
    this.loading.set(true);
    this.auditService.searchAuditLogs(this.page(), this.size()).subscribe({
      next: (res) => {
        if (res.data) {
          this.logs.set(res.data.items || []);
          this.totalElements.set(res.data.totalElements);
          this.totalPages.set(res.data.totalPages);
        }
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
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

  inspectLog(log: AuditLog): void {
    this.selectedLog.set(log);
    this.drawerItems.set([
      { label: 'Event ID', value: String(log.id || 'N/A') },
      { label: 'Action', value: log.action },
      { label: 'Status', value: log.status, isBadge: true },
      { label: 'Actor Username', value: log.username || 'SYSTEM' },
      { label: 'User Reference ID', value: log.userReferenceId || 'N/A', isCode: true, copyable: true },
      { label: 'IP Address', value: log.ipAddress || 'unknown' },
      { label: 'User Agent / Device', value: log.userAgent || 'unknown' },
      { label: 'Correlation ID', value: log.correlationId || 'N/A', isCode: true, copyable: true },
      { label: 'Recorded At', value: new Date(log.createdAt).toLocaleString() }
    ]);
    this.isDrawerOpen.set(true);
  }
}
