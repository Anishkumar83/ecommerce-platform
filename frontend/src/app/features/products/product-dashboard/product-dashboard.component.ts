import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { Product, ProductCategory, ProductStats } from '../../../core/models/product.models';
import { AuthService } from '../../../core/services/auth.service';
import { ProductService } from '../../../core/services/product.service';
import { ChartSlice, DonutChartComponent } from '../../../shared/components/charts/donut-chart.component';
import { TrendChartComponent, TrendSeries } from '../../../shared/components/charts/trend-chart.component';
import { DashHeroComponent } from '../../../shared/components/dashboard/dash-hero.component';
import { StatCardComponent } from '../../../shared/components/dashboard/stat-card.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { byMainCategory, productCategoryPath } from '../catalogue';
import { ProductThumbComponent } from '../product-thumb.component';
import { productStatus, stockState } from '../product-labels';

/** What is moving, and what will run out next. */
@Component({
  selector: 'app-product-dashboard',
  standalone: true,
  imports: [
    CurrencyPipe, RouterModule, DashHeroComponent, DonutChartComponent, EmptyStateComponent, IconComponent, SkeletonComponent,
    ProductThumbComponent, StatCardComponent, StatusBadgeComponent, TrendChartComponent,
  ],
  template: `
    <div class="page">
      <app-dash-hero title="Products" [summary]="summary()">
        <ng-container actions>
          @if (canEdit) {
            <a routerLink="/product/list/create" class="btn btn-signal"><app-icon name="plus" />Add product</a>
          }
          <a routerLink="/product/inventory" class="btn btn-on-dark"><app-icon name="inventory" />Check stock</a>
        </ng-container>
        @if (error()) {
          <div role="alert">
            <p>{{ error() }}</p>
            <button type="button" class="btn btn-on-dark btn-sm" (click)="load()">Try again</button>
          </div>
        } @else if (stats()) {
          <app-trend-chart title="Units in and out" [days]="days()" [series]="movement()" />
        } @else {
          <app-skeleton height="250px" />
        }
      </app-dash-hero>

      @if (!error()) {
        <div class="stat-grid">
          <app-stat-card icon="package" label="On sale" tone="success" route="/product/list" [queryParams]="{ status: 'ACTIVE' }" [value]="stats()?.activeProducts" [hint]="stats() ? 'of ' + (stats()!.totalProducts - stats()!.archivedProducts) + ' products' : ''" />
          <app-stat-card icon="edit" label="Drafts" route="/product/list" [queryParams]="{ status: 'DRAFT' }" [value]="stats()?.draftProducts" hint="not on sale yet" />
          <app-stat-card icon="inventory" label="Running low" [tone]="stats()?.lowStock ? 'warning' : 'default'" route="/product/inventory" [queryParams]="{ stock: 'LOW' }" [value]="stats()?.lowStock" hint="order more soon" />
          <app-stat-card icon="alert" label="Out of stock" [tone]="stats()?.outOfStock ? 'danger' : 'default'" route="/product/inventory" [queryParams]="{ stock: 'OUT' }" [value]="stats()?.outOfStock" hint="cannot be bought" />
        </div>

        <div class="dash-grid">
          <section class="panel span-7">
            <div class="panel-head"><h2>Needs restocking</h2><a routerLink="/product/inventory">Open inventory</a></div>
            @if (!stats()) {
              <div class="panel-body"><app-skeleton [lines]="5" height="1.6rem" gap="18px" /></div>
            } @else {
              @for (p of restock(); track p.referenceId) {
                <a class="line" [routerLink]="['/product/list', p.referenceId]">
                  <span class="person"><app-product-thumb [image]="p.imageReferences[0]" /><span><span class="cell-main">{{ p.name }}</span><span class="cell-sub">{{ p.sellerName }}</span></span></span>
                  <app-status-badge [status]="stockState(p.stockState).badge" [customLabel]="p.stockQuantity ? p.stockQuantity + ' left' : 'Out of stock'" />
                </a>
              } @empty {
                <app-empty-state title="Everything is well stocked" description="Products appear here when they run low." />
              }
            }
          </section>
          <section class="panel span-5">
            <div class="panel-head"><h2>By category</h2><a routerLink="/product/categories">Categories</a></div>
            <div class="panel-body">
              @if (stats()) {
                <app-donut-chart unit="products" [slices]="categories()" />
              } @else {
                <app-skeleton height="180px" />
              }
            </div>
          </section>
          <section class="panel span-12">
            <div class="panel-head"><h2>Newest products</h2><a routerLink="/product/list">View all</a></div>
            <div class="newest">
              @for (p of newest(); track p.referenceId) {
                <a class="tile" [routerLink]="['/product/list', p.referenceId]">
                  <app-product-thumb [image]="p.imageReferences[0]" [size]="120" />
                  <span class="cell-main">{{ p.name }}</span>
                  <span class="cell-sub">{{ categoryPath(p) }}, {{ p.sellerName }}</span>
                  <span class="foot"><b>{{ p.price | currency: p.currencyCode : 'symbol' : '1.0-2' }}</b><app-status-badge [status]="productStatus(p.statusCode).badge" [customLabel]="productStatus(p.statusCode).label" /></span>
                </a>
              } @empty {
                @if (stats()) {
                  <app-empty-state title="No products yet" description="Products you add appear here." />
                }
              }
            </div>
          </section>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .line { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); padding: var(--space-3) var(--space-5); color: inherit; transition: background var(--transition-fast); }
      .line + .line { border-top: 1px solid var(--border-subtle); }
      .line:hover { background: var(--bg-surface-hover); color: inherit; }
      .newest { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 240px), 1fr)); gap: var(--space-3); padding: var(--space-4); }
      .tile { display: flex; flex-direction: column; gap: 2px; padding: var(--space-4); border: 1px solid var(--border-subtle); border-radius: var(--radius-lg); color: inherit; transition: border-color var(--transition-fast), box-shadow var(--transition-normal), transform var(--transition-spring); }
      .tile:hover { border-color: var(--color-primary-border); box-shadow: var(--shadow-lift); transform: translateY(-2px); color: inherit; }
      .tile app-product-thumb { margin-bottom: var(--space-3); }
      .foot { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); margin-top: auto; padding-top: var(--space-3); }
    `,
  ],
})
export class ProductDashboardComponent implements OnInit {
  private readonly productService = inject(ProductService);
  readonly canEdit = inject(AuthService).hasPermission('PRODUCT_WRITE');
  readonly categoryPath = productCategoryPath;
  readonly productStatus = productStatus;
  readonly stockState = stockState;

  readonly stats = signal<ProductStats | null>(null);
  private readonly allCategories = signal<ProductCategory[]>([]);
  readonly restock = signal<Product[]>([]);
  readonly newest = signal<Product[]>([]);
  readonly error = signal('');

  readonly days = computed(() => (this.stats()?.dailyStock ?? []).map((d) => d.day));
  readonly movement = computed((): TrendSeries[] => {
    const daily = this.stats()?.dailyStock ?? [];
    return [
      { name: 'Added', color: 'var(--hero-series)', values: daily.map((d) => d.stockIn), area: true },
      { name: 'Removed', color: 'var(--hero-series-2)', values: daily.map((d) => d.stockOut) },
    ];
  });

  readonly categories = computed((): ChartSlice[] => {
    const all = byMainCategory(this.stats()?.byCategory ?? [], this.allCategories());
    const slices = all.slice(0, 5).map((c, i) => ({
      label: c.name, value: c.count, color: `var(--chart-${i + 1})`, route: '/product/list', queryParams: { category: c.referenceId },
    }));
    const other = all.slice(5).reduce((sum, c) => sum + c.count, 0);
    return other ? [...slices, { label: 'Other', value: other, color: 'var(--chart-6)' }] : slices;
  });

  readonly summary = computed(() => {
    const s = this.stats();
    if (!s) return this.error() ? 'The figures are not available right now.' : 'Loading the latest figures.';
    if (!s.totalProducts) return 'Nothing here yet. Add the first product to get started.';
    const trouble = s.lowStock + s.outOfStock;
    return `${s.unitsInStock.toLocaleString()} units in stock. ${trouble ? `${trouble} ${trouble === 1 ? 'product needs' : 'products need'} restocking.` : 'Nothing needs restocking.'}`;
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error.set('');
    forkJoin({
      stats: this.productService.getStats(),
      out: this.productService.search({ stock: 'OUT', page: 0, size: 6 }),
      low: this.productService.search({ stock: 'LOW', page: 0, size: 6 }),
      newest: this.productService.search({ page: 0, size: 4 }),
      // Only groups the chart, so the page does without it if it fails.
      categories: this.productService.getCategories().pipe(map((res) => res.data ?? []), catchError(() => of([]))),
    }).subscribe({
      next: ({ stats, out, low, newest, categories }) => {
        this.allCategories.set(categories);
        this.restock.set([...out.data.items, ...low.data.items].slice(0, 6));
        this.newest.set(newest.data.items);
        this.stats.set(stats.data);
      },
      error: (err) => this.error.set(err?.error?.message || 'The products could not be loaded.'),
    });
  }
}
