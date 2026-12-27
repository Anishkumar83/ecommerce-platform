import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Product, ProductStatus, StockMovement } from '../../../core/models/product.models';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ProductService } from '../../../core/services/product.service';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { productCategoryPath } from '../catalogue';
import { audienceLabel, productStatus, reasonLabel, stockState, sizeLabel } from '../product-labels';
import { ProductImagesComponent } from '../product-images/product-images.component';
import { StockDialogComponent } from '../stock-dialog/stock-dialog.component';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, RouterModule, ConfirmDialogComponent, DataTableComponent, PageHeaderComponent, SkeletonComponent,
    ProductImagesComponent, StatusBadgeComponent, StockDialogComponent,
  ],
  template: `
    <div class="page">
      @if (product(); as p) {
        <app-page-header [title]="p.name" [breadcrumbs]="[{ label: 'Products', url: '/product/list' }, { label: p.name }]">
          <span meta class="flex flex-wrap items-center gap-3">
            <app-status-badge [status]="productStatus(p.statusCode).badge" [customLabel]="productStatus(p.statusCode).label" />
            <span class="ref">{{ p.sku }}</span>
          </span>
          @if (canEdit) {
            @if (p.statusCode !== 'ARCHIVED') {
              <button type="button" class="btn btn-ghost" [disabled]="busy()" (click)="confirmArchive.set(true)">Archive</button>
              <a [routerLink]="['/product/list', p.referenceId, 'edit']" class="btn btn-secondary">Edit</a>
            }
            @switch (p.statusCode) {
              @case ('DRAFT') {
                <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="setStatus('ACTIVE')">Put on sale</button>
              }
              @case ('ACTIVE') {
                <button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="setStatus('DRAFT')">Take off sale</button>
              }
              @case ('ARCHIVED') {
                <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="setStatus('DRAFT')">Restore as draft</button>
              }
            }
          }
        </app-page-header>

        <div class="split">
          <section class="panel">
            <div class="panel-head"><h2>Details</h2></div>
            <div class="panel-body flex flex-col gap-5">
              <p class="description" [class.text-muted]="!p.description">{{ p.description || 'No description yet.' }}</p>
              <dl class="facts">
                <div><dt>Price</dt><dd class="price">{{ p.price | currency: p.currencyCode : 'symbol' : '1.0-2' }}</dd></div>
                <div><dt>Category</dt><dd>{{ categoryPath(p) }}</dd></div>
                @if (p.audienceCode) {
                  <div><dt>Made for</dt><dd>{{ audience(p.audienceCode) }}</dd></div>
                }
                @for (d of p.details ?? []; track d.attributeReferenceId) {
                  <div>
                    <dt>{{ d.name }}</dt>
                    <dd class="options">
                      @for (o of d.options; track o.referenceId) {
                        <span class="option">
                          @if (o.colorHex) {
                            <span class="swatch" [style.backgroundColor]="o.colorHex" aria-hidden="true"></span>
                          }
                          {{ o.name }}
                        </span>
                      }
                    </dd>
                  </div>
                }
                <div>
                  <dt>Seller</dt>
                  <dd>
                    @if (canSeeParties) {
                      <a [routerLink]="['/party/people', p.sellerPartyReferenceId]">{{ p.sellerName }}</a>
                    } @else {
                      {{ p.sellerName }}
                    }
                  </dd>
                </div>
                <div><dt>Reference</dt><dd class="ref">{{ p.referenceId }}</dd></div>
                <div><dt>Added</dt><dd>{{ p.createdAt | date: 'd MMM y, HH:mm' }}</dd></div>
                <div><dt>Last change</dt><dd>{{ p.updatedAt | date: 'd MMM y, HH:mm' }} by {{ p.updatedBy }}</dd></div>
              </dl>
            </div>
          </section>
          <section class="panel" aria-label="Stock">
            <div class="panel-head"><h2>Stock</h2></div>
            <div class="panel-body flex flex-col gap-4">
              <p class="units"><b>{{ p.stockQuantity }}</b> units</p>
              <app-status-badge [status]="stockState(p.stockState).badge" [customLabel]="stockState(p.stockState).label" />
              @if (p.sizes?.length) {
                <ul class="sizes" aria-label="Stock per size">
                  @for (z of p.sizes; track z.sizeCode) {
                    <li [class.none]="!z.stockQuantity"><b>{{ sizeName(z.sizeCode) }}</b>{{ z.stockQuantity }}</li>
                  }
                </ul>
              }
              <p class="form-hint">Counts as low at {{ p.lowStockThreshold }} or fewer.</p>
              @if (canEdit && p.statusCode !== 'ARCHIVED') {
                <button type="button" class="btn btn-secondary" (click)="adjusting.set(p)">Change stock</button>
              }
            </div>
          </section>
        </div>

        <app-product-images [product]="p" [canEdit]="canEdit && p.statusCode !== 'ARCHIVED'" (changed)="product.set($event)" />

        @if (historyError()) {
          <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
            <span>{{ historyError() }}</span>
            <button type="button" class="btn btn-secondary btn-sm" (click)="loadHistory()">Try again</button>
          </div>
        } @else {
          <app-data-table
            [columns]="columns"
            [data]="history()"
            [loading]="historyLoading()"
            [page]="page()"
            [size]="size()"
            [totalElements]="total()"
            [totalPages]="pages()"
            emptyTitle="No stock changes yet"
            emptyDescription="Deliveries, sales and corrections appear here."
            (pageChange)="page.set($event); loadHistory()"
            (sizeChange)="size.set($event); page.set(0); loadHistory()"
          >
            <div toolbar class="panel-head"><h2>Stock history</h2></div>
            <ng-template #cellTemplate let-val let-row="row" let-col="column">
              @switch (col.key) {
                @case ('reasonCode') {
                  <span class="cell-main">{{ reasonLabel(val) }}@if (row.sizeCode) { <span class="tag">{{ sizeName(row.sizeCode) }}</span> }</span>
                  @if (row.note) {
                    <span class="cell-sub">{{ row.note }}</span>
                  }
                }
                @case ('quantityChange') {
                  <b [class.text-success]="val > 0">{{ val > 0 ? '+' : '−' }}{{ val > 0 ? val : -val }}</b>
                }
                @case ('createdAt') {
                  <span class="nowrap">{{ val | date: 'd MMM y, HH:mm' }}</span>
                }
                @default {
                  {{ val }}
                }
              }
            </ng-template>
          </app-data-table>
        }
      } @else if (error()) {
        <app-page-header title="Product" [breadcrumbs]="[{ label: 'Products', url: '/product/list' }, { label: 'Product' }]" />
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else {
        <div class="panel panel-body"><app-skeleton [lines]="8" height="1.6rem" gap="18px" /></div>
      }
    </div>

    <app-stock-dialog [product]="adjusting()" (closed)="adjusting.set(null)" (changed)="onStockChanged($event)" />
    <app-confirm-dialog
      [isOpen]="confirmArchive()"
      title="Archive this product?"
      message="It goes off sale and leaves the lists. Its stock history is kept, and you can restore it later."
      confirmText="Archive"
      [isDanger]="true"
      [loading]="busy()"
      (confirm)="setStatus('ARCHIVED')"
      (cancel)="confirmArchive.set(false)"
    />
  `,
  styles: [
    `
      .description { margin: 0; max-width: 70ch; white-space: pre-line; }
      .price { font-weight: 620; }
      .units { margin: 0; color: var(--text-secondary); }
      .sizes { display: grid; grid-template-columns: repeat(auto-fill, minmax(48px, 1fr)); gap: 6px; margin: 0; padding: 0; list-style: none; }
      .sizes li { display: grid; justify-items: center; padding: 5px 2px; border-radius: var(--radius-md); background: var(--bg-inset); color: var(--text-secondary); font-size: var(--font-size-sm); font-variant-numeric: tabular-nums; }
      .sizes b { color: var(--text-primary); } .sizes .none { background: var(--color-danger-bg); color: var(--color-danger); }
      .units b { font-size: 2.6rem; font-weight: 680; font-stretch: 84%; line-height: 1; color: var(--text-primary); }
      .options { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-3); }
      .option { display: inline-flex; align-items: center; gap: 6px; }
      .swatch { width: 14px; height: 14px; border: 1px solid var(--border-hover); border-radius: 50%; }
      .nowrap { white-space: nowrap; }
    `,
  ],
})
export class ProductDetailComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly notification = inject(NotificationService);
  private readonly auth = inject(AuthService);
  private readonly refId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly canEdit = this.auth.hasPermission('PRODUCT_WRITE');
  readonly canSeeParties = this.auth.hasPermission('PARTY_READ');
  readonly categoryPath = productCategoryPath;
  readonly audience = audienceLabel;
  readonly sizeName = sizeLabel;
  readonly productStatus = productStatus;
  readonly stockState = stockState;
  readonly reasonLabel = reasonLabel;

  readonly product = signal<Product | null>(null);
  readonly error = signal('');
  readonly busy = signal(false);
  readonly confirmArchive = signal(false);
  readonly adjusting = signal<Product | null>(null);

  readonly history = signal<StockMovement[]>([]);
  readonly historyLoading = signal(true);
  readonly historyError = signal('');
  readonly page = signal(0);
  readonly size = signal(20);
  readonly total = signal(0);
  readonly pages = signal(0);
  readonly columns: TableColumn[] = [
    { key: 'reasonCode', label: 'What happened' },
    { key: 'quantityChange', label: 'Change', width: '110px', align: 'right' },
    { key: 'quantityAfter', label: 'Left', width: '100px', align: 'right' },
    { key: 'createdBy', label: 'By', width: '160px' },
    { key: 'createdAt', label: 'When', width: '180px' },
  ];

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error.set('');
    this.productService.getDetail(this.refId).subscribe({
      next: (res) => this.product.set(res.data),
      error: (err) => this.error.set(err?.error?.message || 'The product could not be loaded.'),
    });
    this.loadHistory();
  }

  loadHistory(): void {
    this.historyLoading.set(true);
    this.historyError.set('');
    this.productService.getStockHistory(this.refId, this.page(), this.size()).subscribe({
      next: (res) => {
        this.history.set(res.data.items ?? []);
        this.total.set(res.data.totalElements);
        this.pages.set(res.data.totalPages);
        this.historyLoading.set(false);
      },
      error: (err) => {
        this.historyLoading.set(false);
        this.historyError.set(err?.error?.message || 'The stock history could not be loaded.');
      },
    });
  }

  onStockChanged(product: Product): void {
    this.adjusting.set(null);
    this.product.set(product);
    this.page.set(0);
    this.loadHistory();
  }

  setStatus(status: ProductStatus): void {
    const product = this.product();
    if (!product) return;
    this.busy.set(true);
    this.productService.updateStatus(product.referenceId, product.version, status).subscribe({
      next: (res) => {
        this.busy.set(false);
        this.confirmArchive.set(false);
        this.product.set(res.data);
        this.notification.success(`${product.name} is now: ${productStatus(status).label}`, 'Status changed');
      },
      error: (err) => {
        this.busy.set(false);
        this.confirmArchive.set(false);
        this.notification.error(err?.error?.message || 'The status could not be changed');
      },
    });
  }
}
