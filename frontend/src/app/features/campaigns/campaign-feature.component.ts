import { Component } from '@angular/core';
import { UnavailablePageComponent, UnavailablePages } from '../shared-preview/unavailable-page.component';

@Component({
  selector: 'app-campaign-feature',
  standalone: true,
  imports: [UnavailablePageComponent],
  template: `<app-unavailable-page [pages]="pages" homeUrl="/campaign/dashboard" homeLabel="campaigns" />`,
})
export class CampaignFeatureComponent {
  readonly pages: UnavailablePages = {
    list: {
      title: 'All campaigns',
      description: 'This page will create campaigns and set when each one starts and ends.',
    },
    discounts: {
      title: 'Discounts and offers',
      description: 'This page will set discount rules for products and whole orders.',
    },
    coupons: {
      title: 'Coupon codes',
      description: 'This page will create coupon codes and limit how often each can be used.',
    },
    promotions: {
      title: 'Promotions',
      description: 'This page will plan sales and choose the products they cover.',
    },
  };
}
