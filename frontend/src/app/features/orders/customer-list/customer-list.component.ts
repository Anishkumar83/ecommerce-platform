import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { catchError, map, of, switchMap } from 'rxjs';
import { UserResponse } from '../../../core/models/identity.models';
import { CustomerSummary } from '../../../core/models/order.models';
import { OrderService } from '../../../core/services/order.service';
import { UserService } from '../../../core/services/user.service';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { DataTableComponent, TableColumn } from '../../../shared/components/data-table/data-table.component';
import { FilterBarComponent } from '../../../shared/components/filter-bar/filter-bar.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

/** An account in the shop, with what its orders say. Somebody who never ordered has no summary. */
interface Customer extends UserResponse { summary?: CustomerSummary }

/** Everybody with a shop account. Accounts come from identity-service, everything about buying from order-service. */
@Component({
  selector: 'app-customer-list',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterModule, AvatarComponent, DataTableComponent, FilterBarComponent, PageHeaderComponent, SearchBarComponent, StatusBadgeComponent],
  template: `
    <div class="page">
      <app-page-header title="Customers" subtitle="Everybody with an account in the shop, newest first." />
      @if (found().length) {
        <section class="best" [attr.aria-label]="query() ? 'Customers found in orders' : 'Customers with most orders'">
          @for (c of found(); track c.userReferenceId) {
            <a class="panel" [routerLink]="['/order/customers', c.userReferenceId]" [style.animationDelay.ms]="$index * 60">
              <app-avatar [name]="c.name" />
              <span><span class="cell-main text-truncate">{{ c.name }}</span><span class="cell-sub">{{ c.orders }} {{ c.orders === 1 ? 'order' : 'orders' }}</span></span>
              @for (s of c.spent.slice(0, 1); track s.currencyCode) { <b>{{ s.amount | currency: s.currencyCode : 'symbol' : '1.0-0' }}</b> }
            </a>
          }
        </section>
      }
      @if (error()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else {
        <app-data-table
          [columns]="columns"
          [data]="customers()"
          [loading]="loading()"
          [rowClickable]="true"
          [page]="page()"
          [size]="size()"
          [totalElements]="total()"
          [totalPages]="pages()"
          [emptyTitle]="found().length ? 'No email address matches' : 'Nobody matches'"
          [emptyDescription]="found().length ? 'The people above were found by the name or phone number on their orders.' : 'People who create an account in the shop appear here.'"
          (rowClick)="open($event)"
          (pageChange)="page.set($event); load()"
          (sizeChange)="size.set($event); reload()"
        >
          <app-filter-bar toolbar [hasActiveFilters]="!!query()" (reset)="query.set(''); reload(); find()">
            <ng-container filters>
              <app-search-bar placeholder="Name, phone or email" [value]="query()" (searchChange)="query.set($event); reload(); find()" />
            </ng-container>
          </app-filter-bar>
          <ng-template #cellTemplate let-val let-row="row" let-col="column">
            @switch (col.key) {
              @case ('email') {
                <span class="person">
                  <app-avatar [name]="row.summary?.name ?? val" />
                  <span>
                    <a class="cell-main" [routerLink]="['/order/customers', row.referenceId]" (click)="$event.stopPropagation()">{{ row.summary?.name ?? val }}</a>
                    <span class="cell-sub">{{ row.summary ? val : 'No orders yet' }}</span>
                  </span>
                </span>
              }
              @case ('orders') {
                {{ row.summary?.orders ?? 0 }}
                @if (row.summary?.returns) { <span class="cell-sub">{{ row.summary.returns }} sent back</span> }
              }
              @case ('spent') {
                @for (s of row.summary?.spent ?? []; track s.currencyCode) { <span class="nowrap">{{ s.amount | currency: s.currencyCode : 'symbol' : '1.0-2' }}</span> } @empty { <span class="text-muted">–</span> }
              }
              @case ('last') {
                @if (row.summary) { <span class="nowrap">{{ row.summary.lastOrderAt | date: 'd MMM y' }}</span> } @else { <span class="text-muted">–</span> }
              }
              @case ('createdAt') {
                <span class="nowrap">{{ val | date: 'd MMM y' }}</span>
              }
              @case ('statusCode') {
                <app-status-badge [status]="val" />
              }
            }
          </ng-template>
        </app-data-table>
      }
    </div>
  `,
  styles: [`
    .best { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--space-4); }
    .best a { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-4); color: inherit; animation: riseIn 320ms var(--ease-out) backwards; transition: transform var(--transition-fast), box-shadow var(--transition-normal); }
    .best a:hover { transform: translateY(-2px); box-shadow: var(--shadow-lift); }
    .best a > span { min-width: 0; } .best b { margin-left: auto; font-size: var(--font-size-lg); font-weight: 680; font-stretch: 88%; font-variant-numeric: tabular-nums; }
    .nowrap { white-space: nowrap; }
  `],
})
export class CustomerListComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);

  readonly customers = signal<Customer[]>([]);
  readonly found = signal<CustomerSummary[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly page = signal(0);
  readonly size = signal(20);
  readonly total = signal(0);
  readonly pages = signal(0);
  readonly query = signal('');

  readonly columns: TableColumn[] = [
    { key: 'email', label: 'Customer' },
    { key: 'orders', label: 'Orders', width: '110px', align: 'right' },
    { key: 'spent', label: 'Spent', width: '130px', align: 'right' },
    { key: 'last', label: 'Last order', width: '130px' },
    { key: 'createdAt', label: 'Joined', width: '130px' },
    { key: 'statusCode', label: 'Account', width: '120px' },
  ];

  private request = 0;

  ngOnInit(): void {
    this.load();
    this.find();
  }

  /** Names and phone numbers are only on orders, so they are looked up there. */
  find(): void {
    const query = this.query();
    this.orderService.findCustomers(query || undefined).subscribe({
      next: (res) => query === this.query() && this.found.set(res.data),
      error: () => this.found.set([]), // The list below still works.
    });
  }

  load(): void {
    const request = ++this.request;
    this.loading.set(true);
    this.error.set('');
    this.userService
      .searchUsers({ roleCode: 'CUSTOMER', searchText: this.query() || undefined, page: this.page(), size: this.size() })
      .pipe(
        switchMap(({ data }) => {
          const people = data?.items ?? [];
          // Without the orders, the accounts are still worth showing.
          const summaries = people.length ? this.orderService.getCustomers(people.map((p) => p.referenceId)).pipe(map((res) => res.data), catchError(() => of([]))) : of([]);
          return summaries.pipe(map((all) => ({ data, customers: people.map((p) => ({ ...p, summary: all.find((s) => s.userReferenceId === p.referenceId) })) })));
        }),
      )
      .subscribe({
        next: ({ data, customers }) => {
          if (request !== this.request) return;
          this.customers.set(customers);
          this.total.set(data?.totalElements ?? 0);
          this.pages.set(data?.totalPages ?? 0);
          this.loading.set(false);
        },
        error: (err) => {
          if (request !== this.request) return;
          this.loading.set(false);
          this.error.set(err?.error?.message || 'The customers could not be loaded.');
        },
      });
  }

  reload(): void {
    this.page.set(0);
    this.load();
  }

  open(customer: Customer): void {
    this.router.navigate(['/order/customers', customer.referenceId]);
  }
}
