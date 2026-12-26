import { Component } from '@angular/core';
import {
  PreviewColumn,
  PreviewListComponent,
  PreviewRanking,
  PreviewRow,
  PreviewStatus,
  PreviewTrend,
} from '../../shared-preview/preview-list.component';

@Component({
  selector: 'app-order-dashboard',
  standalone: true,
  imports: [PreviewListComponent],
  template: `
    <app-preview-list
      title="Orders"
      subtitle="What customers have bought, and where each order is."
      service="orders"
      searchPlaceholder="Customer, email or order number"
      [searchKeys]="searchKeys"
      [columns]="columns"
      [statuses]="statuses"
      [rows]="rows"
      [trend]="trend"
      [ranking]="ranking"
      [people]="true"
    />
  `,
})
export class OrderDashboardComponent {
  readonly searchKeys = ['customer', 'email', 'orderNumber'];

  readonly trend: PreviewTrend = { title: 'Orders a day', name: 'Orders', values: [18, 24, 26, 24, 18, 16, 14, 21, 28, 29, 27, 19, 18, 19, 25, 30, 30, 28, 24, 23, 24, 27, 35, 34, 33, 26, 23, 28, 31, 36] };
  readonly ranking: PreviewRanking = { title: 'Largest orders', labelKey: 'customer', valueKey: 'total', prefix: '$' };

  readonly columns: PreviewColumn[] = [
    { key: 'customer', label: 'Customer', kind: 'name', subKey: 'email' },
    { key: 'orderNumber', label: 'Order', kind: 'ref' },
    { key: 'items', label: 'Items', width: '90px', align: 'right' },
    { key: 'total', label: 'Total', kind: 'money', width: '120px', align: 'right' },
    { key: 'status', label: 'Status', kind: 'status', width: '140px' },
    { key: 'placedAt', label: 'Placed', kind: 'date', width: '180px' },
  ];

  readonly statuses: PreviewStatus[] = [
    { code: 'PENDING', label: 'Pending', tone: 'PENDING' },
    { code: 'PROCESSING', label: 'Processing', tone: 'PENDING' },
    { code: 'SHIPPED', label: 'Shipped', tone: 'ACTIVE' },
    { code: 'DELIVERED', label: 'Delivered', tone: 'ACTIVE' },
    { code: 'RETURNED', label: 'Returned', tone: 'INACTIVE' },
  ];

  readonly rows: PreviewRow[] = [
    { customer: 'Sophia Montgomery', email: 'sophia.m@example.com', orderNumber: 'ORD-2026-901', items: 2, total: 429.5, status: 'SHIPPED', placedAt: '2026-08-14T10:42' },
    { customer: 'Lucas Vance', email: 'lucas.vance@example.com', orderNumber: 'ORD-2026-902', items: 1, total: 119, status: 'PROCESSING', placedAt: '2026-08-14T10:24' },
    { customer: 'Amara Okafor', email: 'amara.o@example.com', orderNumber: 'ORD-2026-903', items: 4, total: 789.9, status: 'DELIVERED', placedAt: '2026-08-11T16:05' },
    { customer: 'Daniel Hernandez', email: 'daniel.h@example.com', orderNumber: 'ORD-2026-904', items: 1, total: 54, status: 'PENDING', placedAt: '2026-08-14T07:51' },
    { customer: 'Chloe Dupont', email: 'chloe.dupont@example.com', orderNumber: 'ORD-2026-905', items: 3, total: 265.4, status: 'RETURNED', placedAt: '2026-08-03T13:18' },
  ];
}
