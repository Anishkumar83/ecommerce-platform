import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Order, OrderStats, OrderStatus } from '../../../core/models/order.models';
import { OrderService } from '../../../core/services/order.service';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { TrendChartComponent, TrendSeries } from '../../../shared/components/charts/trend-chart.component';
import { DashHeroComponent } from '../../../shared/components/dashboard/dash-hero.component';
import { StatCardComponent } from '../../../shared/components/dashboard/stat-card.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';

/** What has to go out of the door next, and how sales are going. */
@Component({
  selector: 'app-order-dashboard',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, RouterModule, AvatarComponent, DashHeroComponent, EmptyStateComponent, IconComponent, SkeletonComponent, StatCardComponent,
    TrendChartComponent,
  ],
  template: `
    <div class="page">
      <app-dash-hero title="Orders" [summary]="summary()">
        <ng-container actions>
          <a routerLink="/order/list" [queryParams]="{ status: 'PLACED' }" class="btn btn-signal"><app-icon name="package" />Pack new orders</a>
          @if (stats()?.returnsWaiting; as n) { <a routerLink="/order/returns" class="btn btn-on-dark"><app-icon name="returns" />{{ n === 1 ? '1 return needs you' : n + ' returns need you' }}</a> }
        </ng-container>
        @if (error()) {
          <div role="alert">
            <p>{{ error() }}</p>
            <button type="button" class="btn btn-on-dark btn-sm" (click)="load()">Try again</button>
          </div>
        } @else if (stats()) {
          <app-trend-chart title="Orders a day" [days]="days()" [series]="series()" [bars]="true" />
        } @else {
          <app-skeleton height="250px" />
        }
      </app-dash-hero>

      @if (!error()) {
        <div class="stat-grid">
          <app-stat-card icon="shopping-cart" label="New" [tone]="count('PLACED') ? 'warning' : 'default'" route="/order/list" [queryParams]="{ status: 'PLACED' }" [value]="count('PLACED')" hint="waiting to be packed" />
          <app-stat-card icon="package" label="Packed" route="/order/list" [queryParams]="{ status: 'PACKED' }" [value]="count('PACKED')" hint="ready to send" />
          <app-stat-card icon="truck" label="On their way" route="/order/list" [queryParams]="{ status: 'SHIPPED' }" [value]="count('SHIPPED')" hint="with the carrier" />
          <app-stat-card icon="check" label="Delivered" tone="success" route="/order/list" [queryParams]="{ status: 'DELIVERED' }" [value]="count('DELIVERED')" hint="since the shop opened" />
        </div>

        <div class="dash-grid">
          <section class="panel span-7">
            <div class="panel-head"><h2>Waiting to be packed</h2><a routerLink="/order/list" [queryParams]="{ status: 'PLACED' }">View all</a></div>
            @if (!stats()) {
              <div class="panel-body"><app-skeleton [lines]="5" height="1.6rem" gap="18px" /></div>
            } @else {
              <div class="row-list">
                @for (o of waiting(); track o.referenceId) {
                  <a [routerLink]="['/order/list', o.referenceId]">
                    <span class="person">
                      <app-avatar [name]="o.address.recipientName" />
                      <span><span class="cell-main">{{ o.address.recipientName }}</span><span class="cell-sub">{{ o.lines[0].productName }}{{ o.lines.length > 1 ? ' and ' + (o.lines.length - 1) + ' more' : '' }}</span></span>
                    </span>
                    <span class="side"><b>{{ o.totalAmount | currency: o.currencyCode : 'symbol' : '1.0-2' }}</b><span class="cell-sub">{{ o.createdAt | date: 'd MMM, HH:mm' }}</span></span>
                  </a>
                } @empty {
                  <app-empty-state title="Nothing is waiting" description="New orders appear here." />
                }
              </div>
            }
          </section>
          <section class="panel span-5">
            <div class="panel-head"><h2>Best sellers</h2><span class="cell-sub">Last 30 days</span></div>
            <div class="row-list">
              @for (p of stats()?.topProducts ?? []; track p.productReferenceId) {
                <a [routerLink]="['/product/list', p.productReferenceId]"><span class="cell-main">{{ p.name }}</span><b>{{ p.units }}</b></a>
              } @empty {
                @if (stats()) { <app-empty-state title="No sales yet" description="The products bought most appear here." /> }
              }
            </div>
          </section>
        </div>
      }
    </div>
  `,
  styles: [`.side { flex: none; text-align: right; } .side b { font-variant-numeric: tabular-nums; }`],
})
export class OrderDashboardComponent implements OnInit {
  private readonly orderService = inject(OrderService);

  readonly stats = signal<OrderStats | null>(null);
  readonly waiting = signal<Order[]>([]);
  readonly error = signal('');

  readonly days = computed(() => (this.stats()?.daily ?? []).map((d) => d.day));
  readonly series = computed((): TrendSeries[] => [
    { name: 'Orders', color: 'var(--hero-series)', values: (this.stats()?.daily ?? []).map((d) => d.orders) },
  ]);

  readonly summary = computed(() => {
    const s = this.stats();
    if (!s) return this.error() ? 'The figures are not available right now.' : 'Loading the latest figures.';
    if (!Object.keys(s.byStatus).length) return 'No orders yet. They arrive here as soon as somebody buys in the shop.';
    const sales = s.sales.map((c) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: c.currencyCode, minimumFractionDigits: 0 }).format(c.amount)).join(' and ');
    const open = s.byStatus.PLACED ?? 0;
    return `${sales || 'Nothing'} sold in the last 30 days. ${open ? `${open} ${open === 1 ? 'order is' : 'orders are'} waiting to be packed.` : 'Nothing is waiting to be packed.'}`;
  });

  ngOnInit(): void {
    this.load();
  }

  count(status: OrderStatus): number | undefined {
    const stats = this.stats();
    return stats ? (stats.byStatus[status] ?? 0) : undefined;
  }

  load(): void {
    this.error.set('');
    forkJoin({ stats: this.orderService.getStats(), waiting: this.orderService.search({ statusCode: 'PLACED', page: 0, size: 6 }) }).subscribe({
      next: ({ stats, waiting }) => {
        this.waiting.set(waiting.data.items);
        this.stats.set(stats.data);
      },
      error: (err) => this.error.set(err?.error?.message || 'The orders could not be loaded.'),
    });
  }
}
