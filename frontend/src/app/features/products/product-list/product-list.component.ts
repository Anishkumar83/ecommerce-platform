import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Product, ProductCategory } from '../../../core/models/product.models';
import { AuthService } from '../../../core/services/auth.service';
import { ProductService } from '../../../core/services/product.service';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { categoryPaths, detailSummary, productCategoryPath } from '../catalogue';
import { PRODUCT_STATUSES, productStatus, stockState } from '../product-labels';
import { ProductThumbComponent } from '../product-thumb.component';
import { StockDialogComponent } from '../stock-dialog/stock-dialog.component';

/** The product list. /product/inventory is the same list with stock in the foreground. */
@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, FormsModule, RouterModule, DataTableComponent, FilterBarComponent, IconComponent, PageHeaderComponent,
    ProductThumbComponent, SearchBarComponent, StatusBadgeComponent, StockDialogComponent,
  ],
  template: `
    <div class="page">
      <app-page-header
        [title]="inventory ? 'Inventory' : 'Products'"
        [subtitle]="inventory ? 'How much of everything is left, and what needs ordering.' : 'Everything for sale, with its price and seller.'"
      >
        @if (!inventory && canEdit) {
          <a routerLink="/product/list/create" class="btn btn-primary"><app-icon name="plus" />Add product</a>
        }
      </app-page-header>

      @if (error()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else {
        <app-data-table
          [columns]="columns"
          [data]="products()"
          [loading]="loading()"
          [rowClickable]="true"
          [page]="page()"
          [size]="size()"
          [totalElements]="total()"
          [totalPages]="pages()"
          emptyTitle="No products match"
          emptyDescription="Try a different name or clear the filters."
          (rowClick)="open($event)"
          (pageChange)="page.set($event); load()"
          (sizeChange)="size.set($event); reload()"
        >
          <app-filter-bar toolbar [hasActiveFilters]="hasFilters()" (reset)="reset()">
            <ng-container filters>
              <app-search-bar placeholder="Name, SKU or seller" [value]="query()" (searchChange)="query.set($event); reload()" />
              <select class="form-control form-select" aria-label="Category" [ngModel]="category()" (ngModelChange)="category.set($event); reload()">
                <option value="">Any category</option>
                @for (c of categoryOptions(); track c.referenceId) {
                  <option [value]="c.referenceId">{{ c.label }}</option>
                }
              </select>
              <select class="form-control form-select" aria-label="Stock" [ngModel]="stock()" (ngModelChange)="stock.set($event); reload()">
                <option value="">Any stock level</option>
                <option value="LOW">Running low</option>
                <option value="OUT">Out of stock</option>
              </select>
              <select class="form-control form-select" aria-label="Status" [ngModel]="status()" (ngModelChange)="status.set($event); reload()">
                <option value="">Any status except archived</option>
                @for (s of statuses; track s.value) {
                  <option [value]="s.value">{{ s.label }}</option>
                }
              </select>
            </ng-container>
          </app-filter-bar>

          <ng-template #cellTemplate let-val let-row="row" let-col="column">
            @switch (col.key) {
              @case ('name') {
                <span class="person">
                  <app-product-thumb [image]="row.imageReferences?.[0]" />
                  <span>
                    <a class="cell-main" [routerLink]="['/product/list', row.referenceId]" (click)="$event.stopPropagation()">{{ val }}</a>
                    <span class="cell-sub ref">{{ row.sku }}</span>
                  </span>
                </span>
              }
              @case ('categoryName') {
                {{ categoryPath(row) }}
                @if (detailSummary(row); as summary) {
                  <span class="cell-sub">{{ summary }}</span>
                }
              }
              @case ('price') {
                <span class="nowrap">{{ val | currency: row.currencyCode : 'symbol' : '1.0-2' }}</span>
              }
              @case ('stockQuantity') {
                @if (inventory) {
                  <span class="level" [class]="'level level-' + row.stockState">
                    <b>{{ val }}</b>
                    <span class="track" aria-hidden="true"><span [style.width.%]="fill(row)"></span></span>
                  </span>
                } @else {
                  <span class="nowrap">{{ val }}</span>
                }
              }
              @case ('stockState') {
                <app-status-badge [status]="stockState(val).badge" [customLabel]="stockState(val).label" />
              }
              @case ('statusCode') {
                <app-status-badge [status]="productStatus(val).badge" [customLabel]="productStatus(val).label" />
              }
              @case ('updatedAt') {
                <span class="nowrap">{{ val | date: 'd MMM y, HH:mm' }}</span>
              }
              @case ('actions') {
                <button type="button" class="btn btn-secondary btn-sm nowrap" [attr.aria-label]="'Change stock of ' + row.name" (click)="$event.stopPropagation(); adjusting.set(row)">
                  Change stock
                </button>
              }
              @default {
                {{ val }}
              }
            }
          </ng-template>
        </app-data-table>
      }
    </div>
    <app-stock-dialog [product]="adjusting()" (closed)="adjusting.set(null)" (changed)="adjusting.set(null); load()" />
  `,
  styles: [
    `
      .nowrap { white-space: nowrap; }
      .cell-main { min-width: 180px; }
      .level { --level: var(--color-success); display: grid; grid-template-columns: 48px minmax(60px, 1fr); align-items: center; gap: var(--space-3); }
      .level-LOW { --level: var(--color-warning); }
      .level-OUT { --level: var(--color-danger); }
      .level b { text-align: right; font-weight: 620; font-variant-numeric: tabular-nums; }
      .track { height: 6px; border-radius: 3px; background: var(--bg-inset); overflow: hidden; }
      .track span { display: block; height: 100%; border-radius: 3px; background: var(--level); transition: width var(--transition-normal); }
    `,
  ],
})
export class ProductListComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly canEdit = inject(AuthService).hasPermission('PRODUCT_WRITE');
  readonly inventory = this.route.snapshot.routeConfig?.path === 'inventory';
  readonly statuses = PRODUCT_STATUSES;
  readonly categoryPath = productCategoryPath;
  readonly detailSummary = detailSummary;
  readonly productStatus = productStatus;
  readonly stockState = stockState;

  readonly products = signal<Product[]>([]);
  readonly categories = signal<ProductCategory[]>([]);
  /** A main category also finds the products of its subcategories. */
  readonly categoryOptions = computed(() => categoryPaths(this.categories()));
  readonly loading = signal(true);
  readonly error = signal('');
  readonly page = signal(0);
  readonly size = signal(20);
  readonly total = signal(0);
  readonly pages = signal(0);
  readonly adjusting = signal<Product | null>(null);

  readonly query = signal('');
  readonly category = signal('');
  readonly stock = signal('');
  readonly status = signal('');
  readonly hasFilters = computed(() => !!(this.query() || this.category() || this.stock() || this.status()));

  readonly columns: TableColumn[] = this.inventory
    ? [
        { key: 'name', label: 'Product' },
        { key: 'sellerName', label: 'Seller' },
        { key: 'stockQuantity', label: 'In stock', width: '220px' },
        { key: 'lowStockThreshold', label: 'Low at', width: '90px', align: 'right' },
        { key: 'stockState', label: 'Level', width: '150px' },
        ...(this.canEdit ? [{ key: 'actions', label: '', width: '150px', align: 'right' } as TableColumn] : []),
      ]
    : [
        { key: 'name', label: 'Product' },
        { key: 'categoryName', label: 'Category', width: '190px' },
        { key: 'sellerName', label: 'Seller' },
        { key: 'price', label: 'Price', width: '120px', align: 'right' },
        { key: 'stockQuantity', label: 'In stock', width: '100px', align: 'right' },
        { key: 'statusCode', label: 'Status', width: '130px' },
        { key: 'updatedAt', label: 'Last change', width: '170px' },
      ];

  private request = 0;

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    this.category.set(params.get('category') ?? '');
    this.stock.set(params.get('stock') ?? '');
    this.status.set(params.get('status') ?? '');
    this.productService.getCategories().subscribe({ next: (res) => this.categories.set(res.data), error: () => this.categories.set([]) });
    this.load();
  }

  load(): void {
    const request = ++this.request;
    this.loading.set(true);
    this.error.set('');
    this.productService
      .search({
        query: this.query() || undefined,
        categoryReferenceId: this.category() || undefined,
        stock: this.stock() || undefined,
        statusCode: this.status() || undefined,
        page: this.page(),
        size: this.size(),
      })
      .subscribe({
        next: (res) => {
          if (request !== this.request) return;
          this.products.set(res.data.items ?? []);
          this.total.set(res.data.totalElements);
          this.pages.set(res.data.totalPages);
          this.loading.set(false);
        },
        error: (err) => {
          if (request !== this.request) return;
          this.loading.set(false);
          this.error.set(err?.error?.message || 'The products could not be loaded.');
        },
      });
  }

  reload(): void {
    this.page.set(0);
    this.load();
  }

  reset(): void {
    for (const filter of [this.query, this.category, this.stock, this.status]) filter.set('');
    this.reload();
  }

  open(product: Product): void {
    this.router.navigate(['/product/list', product.referenceId]);
  }

  /** Four times the low level counts as full. */
  fill(p: Product): number {
    return Math.min(100, (p.stockQuantity / Math.max(1, p.lowStockThreshold * 4)) * 100);
  }
}
