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
  selector: 'app-payment-dashboard',
  standalone: true,
  imports: [PreviewListComponent],
  template: `
    <app-preview-list
      title="Payments"
      subtitle="Money received for orders, and whether it has settled."
      service="payments"
      searchPlaceholder="Payer or reference"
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
export class PaymentDashboardComponent {
  readonly searchKeys = ['payer', 'reference'];

  readonly trend: PreviewTrend = { title: 'Payments a day', name: 'Payments', values: [24, 30, 29, 28, 21, 18, 18, 27, 32, 35, 31, 22, 19, 20, 26, 31, 34, 32, 24, 24, 24, 30, 38, 38, 34, 29, 27, 25, 35, 37] };
  readonly ranking: PreviewRanking = { title: 'Largest payments', labelKey: 'payer', valueKey: 'amount', prefix: '$' };

  readonly columns: PreviewColumn[] = [
    { key: 'payer', label: 'Payer', kind: 'name', subKey: 'reference', subIsRef: true },
    { key: 'method', label: 'Method', kind: 'tag' },
    { key: 'amount', label: 'Amount', kind: 'money', width: '130px', align: 'right' },
    { key: 'status', label: 'Status', kind: 'status', width: '140px' },
    { key: 'paidAt', label: 'Received', kind: 'date', width: '180px' },
  ];

  readonly statuses: PreviewStatus[] = [
    { code: 'PENDING', label: 'Pending', tone: 'PENDING' },
    { code: 'SETTLED', label: 'Settled', tone: 'ACTIVE' },
    { code: 'REFUNDED', label: 'Refunded', tone: 'INACTIVE' },
    { code: 'FAILED', label: 'Failed', tone: 'FAILED' },
  ];

  readonly rows: PreviewRow[] = [
    { payer: 'Starlight Retailers', reference: 'PAY-2026-881', method: 'CARD', amount: 1420, status: 'SETTLED', paidAt: '2026-08-14T10:47' },
    { payer: 'Kavita Patel', reference: 'PAY-2026-882', method: 'CARD', amount: 84.5, status: 'SETTLED', paidAt: '2026-08-14T10:40' },
    { payer: 'Nordic Goods', reference: 'PAY-2026-883', method: 'BANK_TRANSFER', amount: 3200, status: 'PENDING', paidAt: '2026-08-14T10:18' },
    { payer: 'Liam O’Connor', reference: 'PAY-2026-884', method: 'WALLET', amount: 65, status: 'FAILED', paidAt: '2026-08-14T09:52' },
    { payer: 'Apex Studio Design', reference: 'PAY-2026-885', method: 'CARD', amount: 450, status: 'REFUNDED', paidAt: '2026-08-12T14:30' },
  ];
}
