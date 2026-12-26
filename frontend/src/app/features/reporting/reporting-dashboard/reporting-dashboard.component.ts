import { Component } from '@angular/core';
import {
  PreviewColumn,
  PreviewListComponent,
  PreviewRow,
  PreviewStatus,
  PreviewTrend,
} from '../../shared-preview/preview-list.component';

@Component({
  selector: 'app-reporting-dashboard',
  standalone: true,
  imports: [PreviewListComponent],
  template: `
    <app-preview-list
      title="Reports"
      subtitle="Reports you can run, and when each last ran."
      service="reports"
      searchPlaceholder="Report or category"
      [searchKeys]="searchKeys"
      [columns]="columns"
      [statuses]="statuses"
      [rows]="rows"
      [trend]="trend"
    />
  `,
})
export class ReportingDashboardComponent {
  readonly searchKeys = ['name', 'category'];

  readonly trend: PreviewTrend = { title: 'Reports run a day', name: 'Reports', values: [25, 29, 29, 28, 26, 24, 25, 27, 29, 30, 28, 25, 24, 24, 27, 31, 31, 29, 26, 25, 25, 28, 31, 32, 29, 28, 26, 27, 29, 32] };

  readonly columns: PreviewColumn[] = [
    { key: 'name', label: 'Report', kind: 'name' },
    { key: 'category', label: 'Category', kind: 'tag' },
    { key: 'schedule', label: 'Schedule' },
    { key: 'format', label: 'Format', width: '100px' },
    { key: 'status', label: 'Last result', kind: 'status', width: '140px' },
    { key: 'lastRunAt', label: 'Last run', kind: 'date', width: '180px' },
  ];

  readonly statuses: PreviewStatus[] = [
    { code: 'COMPLETED', label: 'Completed', tone: 'ACTIVE' },
    { code: 'RUNNING', label: 'Running', tone: 'PENDING' },
    { code: 'FAILED', label: 'Failed', tone: 'FAILED' },
  ];

  readonly rows: PreviewRow[] = [
    { name: 'Sales by day', category: 'FINANCE', schedule: 'Daily', format: 'CSV', status: 'COMPLETED', lastRunAt: '2026-08-14T06:00' },
    { name: 'Late shipments', category: 'ORDERS', schedule: 'Weekly', format: 'PDF', status: 'COMPLETED', lastRunAt: '2026-08-10T08:30' },
    { name: 'Partners in onboarding', category: 'PARTNERS', schedule: 'Daily', format: 'CSV', status: 'FAILED', lastRunAt: '2026-08-14T07:15' },
    { name: 'Sign-in history', category: 'ACCESS', schedule: 'Hourly', format: 'CSV', status: 'RUNNING', lastRunAt: '2026-08-14T10:00' },
  ];
}
