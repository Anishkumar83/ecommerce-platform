import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Order } from '../../../core/models/order.models';
import { OrderService } from '../../../core/services/order.service';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ORDER_STATUSES, orderStatus } from '../order-labels';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, RouterModule, AvatarComponent, DataTableComponent, FilterBarComponent, PageHeaderComponent, SearchBarComponent,
    StatusBadgeComponent,
  ],
  template: `
    <div class="page">
      <app-page-header title="Orders" subtitle="What customers bought, and where each order is." />
      @if (error()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else {
        <app-data-table
          [columns]="columns"
          [data]="orders()"
          [loading]="loading()"
          [rowClickable]="true"
          [page]="page()"
          [size]="size()"
          [totalElements]="total()"
          [totalPages]="pages()"
          emptyTitle="No orders match"
          emptyDescription="Orders placed in the shop appear here."
          (rowClick)="open($event)"
          (pageChange)="page.set($event); load()"
          (sizeChange)="size.set($event); reload()"
        >
          <app-filter-bar toolbar [hasActiveFilters]="hasFilters()" (reset)="reset()">
            <ng-container filters>
              <app-search-bar placeholder="Order, customer or seller" [value]="query()" (searchChange)="query.set($event); reload()" />
              <div class="segmented" role="group" aria-label="Status">
                <button type="button" [attr.aria-pressed]="!status()" (click)="status.set(''); reload()">All</button>
                @for (s of statuses; track s.value) {
                  <button type="button" [attr.aria-pressed]="status() === s.value" (click)="status.set(s.value); reload()">{{ s.label }}</button>
                }
              </div>
            </ng-container>
          </app-filter-bar>
          <ng-template #cellTemplate let-val let-row="row" let-col="column">
            @switch (col.key) {
              @case ('customerLogin') {
                <span class="person">
                  <app-avatar [name]="row.address.recipientName" />
                  <span>
                    <a class="cell-main" [routerLink]="['/order/list', row.referenceId]" (click)="$event.stopPropagation()">{{ row.address.recipientName }}</a>
                    <span class="cell-sub ref">{{ row.referenceId }}</span>
                  </span>
                </span>
              }
              @case ('lines') {
                <span class="cell-main">{{ val[0].productName }}</span>
                <span class="cell-sub">{{ units(row) }} {{ units(row) === 1 ? 'item' : 'items' }}{{ val.length > 1 ? ', ' + val.length + ' products' : '' }}</span>
              }
              @case ('totalAmount') {
                <span class="nowrap">{{ row.exchange ? 'Exchange' : (val | currency: row.currencyCode : 'symbol' : '1.0-2') }}</span>
              }
              @case ('statusCode') {
                <app-status-badge [status]="orderStatus(val).badge" [customLabel]="orderStatus(val).label" />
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
    </div>
  `,
  styles: [`.nowrap { white-space: nowrap; } .segmented { max-width: 100%; overflow-x: auto; }`],
})
export class OrderListComponent implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly statuses = ORDER_STATUSES;
  readonly orderStatus = orderStatus;
  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly page = signal(0);
  readonly size = signal(20);
  readonly total = signal(0);
  readonly pages = signal(0);
  readonly query = signal('');
  readonly status = signal('');
  /** Set by the link from a customer's page. */
  readonly customer = signal('');
  readonly hasFilters = computed(() => !!(this.query() || this.status() || this.customer()));

  readonly columns: TableColumn[] = [
    { key: 'customerLogin', label: 'Customer' },
    { key: 'lines', label: 'Bought' },
    { key: 'sellerName', label: 'Seller', width: '150px' },
    { key: 'totalAmount', label: 'Total', width: '120px', align: 'right' },
    { key: 'statusCode', label: 'Status', width: '130px' },
    { key: 'createdAt', label: 'Ordered', width: '170px' },
  ];

  private request = 0;

  ngOnInit(): void {
    this.status.set(this.route.snapshot.queryParamMap.get('status') ?? '');
    this.customer.set(this.route.snapshot.queryParamMap.get('customer') ?? '');
    this.load();
  }

  load(): void {
    const request = ++this.request;
    this.loading.set(true);
    this.error.set('');
    this.orderService
      .search({ query: this.query() || undefined, statusCode: this.status() || undefined, customerUserReferenceId: this.customer() || undefined, page: this.page(), size: this.size() })
      .subscribe({
        next: (res) => {
          if (request !== this.request) return;
          this.orders.set(res.data.items ?? []);
          this.total.set(res.data.totalElements);
          this.pages.set(res.data.totalPages);
          this.loading.set(false);
        },
        error: (err) => {
          if (request !== this.request) return;
          this.loading.set(false);
          this.error.set(err?.error?.message || 'The orders could not be loaded.');
        },
      });
  }

  reload(): void {
    this.page.set(0);
    this.load();
  }

  reset(): void {
    this.query.set('');
    this.status.set('');
    this.customer.set('');
    this.reload();
  }

  open(order: Order): void {
    this.router.navigate(['/order/list', order.referenceId]);
  }

  units(order: Order): number {
    return order.lines.reduce((sum, line) => sum + line.quantity, 0);
  }
}
