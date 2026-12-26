import { Component } from '@angular/core';
import { UnavailablePageComponent, UnavailablePages } from '../shared-preview/unavailable-page.component';

@Component({
  selector: 'app-product-feature',
  standalone: true,
  imports: [UnavailablePageComponent],
  template: `<app-unavailable-page [pages]="pages" homeUrl="/product/dashboard" homeLabel="products" />`,
})
export class ProductFeatureComponent {
  readonly pages: UnavailablePages = {
    list: {
      title: 'Product catalog',
      description: 'This page will list every product, with its description, images and variants.',
    },
    categories: {
      title: 'Categories',
      description: 'This page will group products into categories and set the order they appear in.',
    },
    inventory: {
      title: 'Inventory',
      description: 'This page will show stock by warehouse and flag products that need reordering.',
    },
    pricing: {
      title: 'Pricing',
      description: 'This page will set prices by currency, volume prices and markdowns.',
    },
    catalog: {
      title: 'Catalogs',
      description: 'This page will choose which products each sales channel offers.',
    },
  };
}
