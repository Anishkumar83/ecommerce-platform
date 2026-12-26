import { Component } from '@angular/core';
import { UnavailablePageComponent, UnavailablePages } from '../shared-preview/unavailable-page.component';

@Component({
  selector: 'app-payment-feature',
  standalone: true,
  imports: [UnavailablePageComponent],
  template: `<app-unavailable-page [pages]="pages" homeUrl="/payment/dashboard" homeLabel="payments" />`,
})
export class PaymentFeatureComponent {
  readonly pages: UnavailablePages = {
    transactions: {
      title: 'Transactions',
      description: 'This page will list every payment, with its order and settlement history.',
    },
    methods: {
      title: 'Payment methods',
      description: 'This page will set which payment methods customers can use at checkout.',
    },
    refunds: {
      title: 'Refunds and disputes',
      description: 'This page will issue refunds and track disputed payments.',
    },
    operations: {
      title: 'Payment operations',
      description: 'This page will match settlements to orders and show payments that need a manual check.',
    },
  };
}
