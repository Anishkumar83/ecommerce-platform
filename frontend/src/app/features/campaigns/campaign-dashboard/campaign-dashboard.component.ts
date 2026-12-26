import { Component } from '@angular/core';
import {
  PreviewColumn,
  PreviewListComponent,
  PreviewRow,
  PreviewStatus,
  PreviewTrend,
} from '../../shared-preview/preview-list.component';

@Component({
  selector: 'app-campaign-dashboard',
  standalone: true,
  imports: [PreviewListComponent],
  template: `
    <app-preview-list
      title="Campaigns"
      subtitle="Discounts and offers, and when they run."
      service="campaigns"
      searchPlaceholder="Campaign or code"
      [searchKeys]="searchKeys"
      [columns]="columns"
      [statuses]="statuses"
      [rows]="rows"
      [trend]="trend"
    />
  `,
})
export class CampaignDashboardComponent {
  readonly searchKeys = ['name', 'code'];

  readonly trend: PreviewTrend = { title: 'Codes used a day', name: 'Codes', values: [12, 16, 17, 15, 11, 9, 12, 18, 20, 21, 22, 17, 14, 15, 21, 26, 26, 24, 19, 20, 19, 25, 30, 29, 29, 26, 23, 25, 27, 33] };

  readonly columns: PreviewColumn[] = [
    { key: 'name', label: 'Campaign', kind: 'name', subKey: 'code', subIsRef: true },
    { key: 'type', label: 'Type', kind: 'tag' },
    { key: 'offer', label: 'Offer' },
    { key: 'status', label: 'Status', kind: 'status', width: '140px' },
    { key: 'startsAt', label: 'Starts', kind: 'date', width: '180px' },
    { key: 'endsAt', label: 'Ends', kind: 'date', width: '180px' },
  ];

  readonly statuses: PreviewStatus[] = [
    { code: 'SCHEDULED', label: 'Scheduled', tone: 'PENDING' },
    { code: 'ACTIVE', label: 'Active', tone: 'ACTIVE' },
    { code: 'PAUSED', label: 'Paused', tone: 'WARNING' },
    { code: 'EXPIRED', label: 'Expired', tone: 'INACTIVE' },
  ];

  readonly rows: PreviewRow[] = [
    { name: 'Late summer sale', code: 'SUMMER-25', type: 'DISCOUNT', offer: '25% off', status: 'ACTIVE', startsAt: '2026-08-01T00:00', endsAt: '2026-08-31T23:59' },
    { name: 'New partner welcome', code: 'WELCOME-50', type: 'COUPON', offer: '$50 credit', status: 'PAUSED', startsAt: '2026-07-01T00:00', endsAt: '2026-12-31T23:59' },
    { name: 'Weekend electronics sale', code: 'WEEKEND-40', type: 'FLASH_SALE', offer: 'Up to 40% off', status: 'SCHEDULED', startsAt: '2026-08-22T00:00', endsAt: '2026-08-23T23:59' },
    { name: 'Member cashback', code: 'CASHBACK-5', type: 'CASHBACK', offer: '5% back', status: 'EXPIRED', startsAt: '2026-05-01T00:00', endsAt: '2026-06-30T23:59' },
  ];
}
