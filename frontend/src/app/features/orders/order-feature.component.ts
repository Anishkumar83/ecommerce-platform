import { Component } from '@angular/core';
import { UnavailablePageComponent, UnavailablePages } from '../shared-preview/unavailable-page.component';

@Component({
  selector: 'app-order-feature',
  standalone: true,
  imports: [UnavailablePageComponent],
  template: `<app-unavailable-page [pages]="pages" homeUrl="/order/dashboard" homeLabel="orders" />`,
})
export class OrderFeatureComponent {
  readonly pages: UnavailablePages = {
    list: {
      title: 'All orders',
      description: 'This page will list every order, with its items, payment and delivery history.',
    },
    fulfillment: {
      title: 'Fulfillment and shipping',
      description: 'This page will show orders to pick, pack and hand to a carrier.',
    },
    returns: {
      title: 'Returns and claims',
      description: 'This page will track return requests from approval to refund.',
    },
  };
}
