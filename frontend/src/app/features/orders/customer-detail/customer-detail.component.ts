import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { UserResponse } from '../../../core/models/identity.models';
import { CustomerSummary, Order, ReturnRequest } from '../../../core/models/order.models';
import { AuthService } from '../../../core/services/auth.service';
import { OrderService } from '../../../core/services/order.service';
import { UserService } from '../../../core/services/user.service';
import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ProductThumbComponent } from '../../products/product-thumb.component';
import { orderStatus, returnReason, returnStatus } from '../order-labels';

const FEW = 10;

/** One customer, for when they call: who they are, what they bought, what came back. */
@Component({
  selector: 'app-customer-detail',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterModule, AvatarComponent, PageHeaderComponent, ProductThumbComponent, SkeletonComponent, StatusBadgeComponent],
  template: `
    <div class="page">
      @if (user(); as u) {
        <app-page-header [title]="summary()?.name ?? u.email" [breadcrumbs]="[{ label: 'Customers', url: '/order/customers' }, { label: summary()?.name ?? u.email }]">
          <span meta class="flex flex-wrap items-center gap-3"><app-status-badge [status]="u.statusCode" /><span class="cell-sub">Customer since {{ u.createdAt | date: 'd MMMM y' }}</span></span>
          @if (seesActivity) { <a routerLink="/admin/activity" [queryParams]="{ actor: u.username, name: summary()?.name ?? u.email }" class="btn btn-secondary">Activity</a> }
          <a [routerLink]="['/admin/users', u.referenceId]" class="btn btn-secondary">Account settings</a>
        </app-page-header>

        <dl class="figures">
          <div class="panel"><dt>Spent</dt><dd>@for (s of summary()?.spent ?? []; track s.currencyCode) { <span>{{ s.amount | currency: s.currencyCode : 'symbol' : '1.0-2' }}</span> } @empty { 0 }</dd></div>
          <div class="panel"><dt>Orders</dt><dd>{{ summary()?.orders ?? 0 }}</dd></div>
          <div class="panel"><dt>Cancelled</dt><dd [class.many]="many(summary()?.cancelled)">{{ summary()?.cancelled ?? 0 }}</dd></div>
          <div class="panel"><dt>Sent back</dt><dd [class.many]="many(summary()?.returns)">{{ summary()?.returns ?? 0 }}</dd></div>
        </dl>

        <div class="split">
          <div class="stack">
            <section class="panel">
              <div class="panel-head"><h2>Orders</h2>@if (total() > orders().length) { <a routerLink="/order/list" [queryParams]="{ customer: u.referenceId }">All {{ total() }}</a> }</div>
              <div class="row-list">
                @for (o of orders(); track o.referenceId) {
                  <a [routerLink]="['/order/list', o.referenceId]">
                    <span class="person">
                      <app-product-thumb [image]="o.lines[0].imageReferenceId" [size]="44" />
                      <span><span class="cell-main">{{ o.lines[0].productName }}{{ o.lines.length > 1 ? ' and ' + (o.lines.length - 1) + ' more' : '' }}</span><span class="cell-sub">{{ o.createdAt | date: 'd MMM y' }}, {{ o.sellerName }}</span></span>
                    </span>
                    <span class="side"><b>{{ o.exchange ? 'Exchange' : (o.totalAmount | currency: o.currencyCode : 'symbol' : '1.0-2') }}</b><app-status-badge [status]="orderStatus(o.statusCode).badge" [customLabel]="orderStatus(o.statusCode).label" /></span>
                  </a>
                } @empty {
                  <p class="none">No orders yet.</p>
                }
              </div>
            </section>
            @if (returns().length) {
              <section class="panel">
                <div class="panel-head"><h2>Returns</h2></div>
                <div class="row-list">
                  @for (r of returns(); track r.referenceId) {
                    <a [routerLink]="['/order/returns', r.referenceId]">
                      <span><span class="cell-main">{{ r.lines[0].productName }}</span><span class="cell-sub">{{ reason(r.reasonCode) }}, {{ r.createdAt | date: 'd MMM y' }}</span></span>
                      <span class="side"><b>{{ r.kindCode === 'EXCHANGE' ? 'Another size' : (r.refundAmount | currency: r.currencyCode : 'symbol' : '1.0-2') }}</b><app-status-badge [status]="returnStatus(r.statusCode).badge" [customLabel]="returnStatus(r.statusCode).label" /></span>
                    </a>
                  }
                </div>
              </section>
            }
          </div>
          <section class="panel">
            <div class="panel-head"><h2>Contact</h2></div>
            <div class="panel-body flex flex-col gap-4">
              <app-avatar [name]="summary()?.name ?? u.email" />
              <dl class="facts">
                <div><dt>Email</dt><dd><a [href]="'mailto:' + u.email">{{ u.email }}</a><span class="cell-sub">{{ u.emailVerified ? 'Confirmed' : 'Not confirmed' }}</span></dd></div>
                @if (summary()?.address; as a) {
                  <div><dt>Phone</dt><dd>{{ a.phone }}</dd></div>
                  <div><dt>Latest delivery address</dt><dd>{{ a.recipientName }}<br />{{ a.line1 }}<br />@if (a.line2) { {{ a.line2 }}<br /> }{{ a.city }} {{ a.postalCode }}@if (a.state) {<br />{{ a.state }}}</dd></div>
                }
                <div><dt>Last signed in</dt><dd>{{ u.lastLoginAt ? (u.lastLoginAt | date: 'd MMM y, HH:mm') : 'Never' }}</dd></div>
              </dl>
            </div>
          </section>
        </div>
      } @else if (error()) {
        <app-page-header title="Customer" [breadcrumbs]="[{ label: 'Customers', url: '/order/customers' }, { label: 'Customer' }]" />
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else {
        <div class="panel panel-body"><app-skeleton [lines]="8" height="1.6rem" gap="18px" /></div>
      }
    </div>
  `,
  styles: [`
    .figures { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: var(--space-4); margin: 0; }
    .figures > div { padding: var(--space-4) var(--space-5); } .figures dt { color: var(--text-muted); }
    .figures dd { display: grid; margin: 4px 0 0; font-size: 1.7rem; font-weight: 680; font-stretch: 84%; line-height: 1.15; font-variant-numeric: tabular-nums; } .figures .many { color: var(--color-warning); }
    .side { display: grid; justify-items: end; gap: 4px; flex: none; } .side b { font-weight: 620; font-variant-numeric: tabular-nums; }
    .none { margin: 0; padding: var(--space-5); color: var(--text-muted); }
  `],
})
export class CustomerDetailComponent implements OnInit {
  private readonly userService = inject(UserService);
  private readonly orderService = inject(OrderService);
  private readonly refId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly seesActivity = inject(AuthService).hasPermission('ACTIVITY_READ');
  readonly orderStatus = orderStatus;
  readonly returnStatus = returnStatus;
  readonly reason = returnReason;
  readonly user = signal<UserResponse | null>(null);
  readonly summary = signal<CustomerSummary | undefined>(undefined);
  readonly orders = signal<Order[]>([]);
  readonly total = signal(0);
  readonly returns = signal<ReturnRequest[]>([]);
  readonly error = signal('');
  private readonly count = computed(() => (this.summary()?.orders ?? 0) + (this.summary()?.cancelled ?? 0));

  ngOnInit(): void {
    this.load();
  }

  /** Every third order or more, once there are enough to tell. */
  many(units?: number): boolean {
    return this.count() >= 3 && (units ?? 0) * 3 >= this.count();
  }

  load(): void {
    this.error.set('');
    const mine = { customerUserReferenceId: this.refId, page: 0, size: FEW };
    forkJoin({
      user: this.userService.getUserDetail({ referenceId: this.refId }),
      summary: this.orderService.getCustomers([this.refId]),
      orders: this.orderService.search(mine),
      returns: this.orderService.searchReturns(mine),
    }).subscribe({
      next: ({ user, summary, orders, returns }) => {
        this.summary.set(summary.data[0]);
        this.orders.set(orders.data.items);
        this.total.set(orders.data.totalElements);
        this.returns.set(returns.data.items);
        this.user.set(user.data);
      },
      error: (err) => this.error.set(err?.error?.message || 'The customer could not be loaded.'),
    });
  }
}
