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
  selector: 'app-product-dashboard',
  standalone: true,
  imports: [PreviewListComponent],
  template: `
    <app-preview-list
      title="Products"
      subtitle="What you sell, with its price and stock."
      service="products"
      searchPlaceholder="Product, SKU or category"
      [searchKeys]="searchKeys"
      [columns]="columns"
      [statuses]="statuses"
      [rows]="rows"
      [trend]="trend"
      [ranking]="ranking"
    />
  `,
})
export class ProductDashboardComponent {
  readonly searchKeys = ['name', 'sku', 'category'];

  readonly trend: PreviewTrend = { title: 'Units sold a day', name: 'Units', values: [42, 53, 50, 50, 37, 33, 32, 43, 54, 63, 52, 47, 43, 46, 51, 62, 66, 63, 48, 47, 51, 62, 65, 76, 64, 56, 53, 58, 64, 79] };
  readonly ranking: PreviewRanking = { title: 'Units in stock', labelKey: 'name', valueKey: 'stock' };

  readonly columns: PreviewColumn[] = [
    { key: 'name', label: 'Product', kind: 'name', subKey: 'sku', subIsRef: true },
    { key: 'category', label: 'Category', kind: 'tag' },
    { key: 'price', label: 'Price', kind: 'money', width: '120px', align: 'right' },
    { key: 'stock', label: 'In stock', width: '110px', align: 'right' },
    { key: 'status', label: 'Status', kind: 'status', width: '140px' },
  ];

  readonly statuses: PreviewStatus[] = [
    { code: 'ACTIVE', label: 'Active', tone: 'ACTIVE' },
    { code: 'LOW_STOCK', label: 'Low stock', tone: 'WARNING' },
    { code: 'OUT_OF_STOCK', label: 'Out of stock', tone: 'FAILED' },
    { code: 'DRAFT', label: 'Draft', tone: 'INACTIVE' },
  ];

  readonly rows: PreviewRow[] = [
    { name: 'Aurora noise-cancelling headphones', sku: 'SKU-AUR-01', category: 'Audio', price: 249.99, stock: 84, status: 'ACTIVE' },
    { name: 'Lumina standing desk', sku: 'SKU-LUM-02', category: 'Office', price: 599, stock: 12, status: 'ACTIVE' },
    { name: 'Vortex mechanical keyboard', sku: 'SKU-VRT-03', category: 'Computers', price: 129.5, stock: 4, status: 'LOW_STOCK' },
    { name: 'Solaris air purifier', sku: 'SKU-SOL-04', category: 'Home', price: 189.99, stock: 0, status: 'OUT_OF_STOCK' },
    { name: 'Zenith 4K monitor', sku: 'SKU-ZEN-05', category: 'Computers', price: 799, stock: 35, status: 'ACTIVE' },
    { name: 'HydroFlow insulated tumbler', sku: 'SKU-HYD-06', category: 'Home', price: 44.95, stock: 0, status: 'DRAFT' },
  ];
}
