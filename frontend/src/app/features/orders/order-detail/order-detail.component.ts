import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Order, OrderStatus } from '../../../core/models/order.models';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OrderService } from '../../../core/services/order.service';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { ProductThumbComponent } from '../../products/product-thumb.component';
import { orderStatus, returnReason, returnStatus } from '../order-labels';

const STEPS: OrderStatus[] = ['PLACED', 'PACKED', 'SHIPPED', 'DELIVERED'];
import { sizeLabel } from '../../products/product-labels';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [
    CurrencyPipe, DatePipe, FormsModule, RouterModule, ModalComponent, PageHeaderComponent, ProductThumbComponent, SkeletonComponent, StatusBadgeComponent,
  ],
  template: `
    <div class="page">
      @if (order(); as o) {
        <app-page-header [title]="'Order from ' + o.address.recipientName" [breadcrumbs]="[{ label: 'Orders', url: '/order/list' }, { label: o.referenceId }]">
          <span meta class="flex flex-wrap items-center gap-3">
            <app-status-badge [status]="orderStatus(o.statusCode).badge" [customLabel]="orderStatus(o.statusCode).label" />
            <span class="ref">{{ o.referenceId }}</span>
          </span>
          @if (canEdit) {
            @if (o.nextStatuses.includes('CANCELLED')) {
              <button type="button" class="btn btn-ghost" (click)="ask('CANCELLED')">Cancel order</button>
            }
            @if (forward(); as next) {
              <button type="button" class="btn btn-primary" (click)="ask(next)">{{ orderStatus(next).action }}</button>
            }
          }
        </app-page-header>

        @if (o.statusCode !== 'CANCELLED') {
          <ol class="steps panel" aria-label="Progress">
            @for (step of steps(); track step.status) {
              <li [class.done]="step.at" [attr.aria-current]="step.status === o.statusCode ? 'step' : null">
                <b>{{ orderStatus(step.status).label }}</b>
                <span class="cell-sub">{{ step.at ? (step.at | date: 'd MMM, HH:mm') : 'Not yet' }}</span>
              </li>
            }
          </ol>
        }

        <div class="split">
          <div class="stack">
            <section class="panel">
              <div class="panel-head"><h2>Items</h2><span class="cell-sub">Sold by {{ o.sellerName }}</span></div>
              <ul class="row-list">
                @for (line of o.lines; track $index) {
                  <li>
                    <span class="person">
                      <app-product-thumb [image]="line.imageReferenceId" [size]="48" />
                      <span><a class="cell-main" [routerLink]="['/product/list', line.productReferenceId]">{{ line.productName }}</a><span class="cell-sub ref">{{ line.sku }}</span>@if (line.sizeCode) { <span class="tag">Size {{ size(line.sizeCode) }}</span> }</span>
                    </span>
                    <span class="amount"><b>{{ line.unitPrice * line.quantity | currency: o.currencyCode : 'symbol' : '1.0-2' }}</b><span class="cell-sub">{{ line.quantity }} × {{ line.unitPrice | currency: o.currencyCode : 'symbol' : '1.0-2' }}</span></span>
                  </li>
                }
              </ul>
              <div class="panel-foot total"><span>{{ o.exchange ? 'Replaces what the customer sent back. Nothing to collect.' : 'To collect on delivery' }}</span>@if (!o.exchange) { <b>{{ o.totalAmount | currency: o.currencyCode : 'symbol' : '1.0-2' }}</b> }</div>
            </section>
            @if (o.returns?.length) {
              <section class="panel">
                <div class="panel-head"><h2>Returns</h2></div>
                <div class="row-list">
                  @for (r of o.returns; track r.referenceId) {
                    <a [routerLink]="['/order/returns', r.referenceId]">
                      <span><span class="cell-main">{{ r.lines[0].productName }}{{ r.lines.length > 1 ? ' and ' + (r.lines.length - 1) + ' more' : '' }}</span><span class="cell-sub">{{ reason(r.reasonCode) }}</span></span>
                      <app-status-badge [status]="returnStatus(r.statusCode).badge" [customLabel]="returnStatus(r.statusCode).label" />
                    </a>
                  }
                </div>
              </section>
            }
            <section class="panel">
              <div class="panel-head"><h2>History</h2></div>
              <ul class="row-list">
                @for (e of history(); track e.createdAt) {
                  <li>
                    <span><span class="cell-main">{{ orderStatus(e.statusCode).label }}</span>@if (e.note) { <span class="cell-sub">{{ e.note }}</span> }</span>
                    <span class="amount cell-sub">{{ e.createdAt | date: 'd MMM y, HH:mm' }}<br />{{ e.createdBy }}</span>
                  </li>
                }
              </ul>
            </section>
          </div>
          <section class="panel">
            <div class="panel-head"><h2>Deliver to</h2></div>
            <div class="panel-body flex flex-col gap-4">
              <address>
                <b>{{ o.address.recipientName }}</b><br />{{ o.address.line1 }}<br />
                @if (o.address.line2) { {{ o.address.line2 }}<br /> }
                {{ o.address.city }} {{ o.address.postalCode }}<br />
                {{ o.address.state }}
              </address>
              <dl class="facts">
                <div><dt>Phone</dt><dd>{{ o.address.phone }}</dd></div>
                <div><dt>Account</dt><dd>@if (o.customerUserReferenceId) { <a [routerLink]="['/order/customers', o.customerUserReferenceId]">{{ o.customerLogin }}</a> } @else { {{ o.customerLogin }} }</dd></div>
                @if (o.trackingNumber) { <div><dt>Tracking number</dt><dd class="ref">{{ o.trackingNumber }}</dd></div> }
              </dl>
            </div>
          </section>
        </div>
      } @else if (error()) {
        <app-page-header title="Order" [breadcrumbs]="[{ label: 'Orders', url: '/order/list' }, { label: 'Order' }]" />
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else {
        <div class="panel panel-body"><app-skeleton [lines]="8" height="1.6rem" gap="18px" /></div>
      }
    </div>

    <app-modal [isOpen]="!!target()" [title]="target() ? orderStatus(target()!).action : ''" maxWidth="460px" (close)="target.set(null)">
      @if (target(); as t) {
        <form id="statusForm" class="flex flex-col gap-5" (ngSubmit)="save()">
          <p class="lead">{{ explain(t) }}</p>
          @if (t === 'SHIPPED') {
            <div class="form-group">
              <label for="tracking" class="form-label">Tracking number</label>
              <input id="tracking" name="tracking" class="form-control" maxlength="100" [(ngModel)]="tracking" />
              <span class="form-hint">Optional. The customer sees it on their order.</span>
            </div>
          }
          <div class="form-group">
            <label for="statusNote" class="form-label">Note to the customer</label>
            <input id="statusNote" name="note" class="form-control" maxlength="500" [(ngModel)]="note" />
          </div>
        </form>
      }
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="target.set(null)">Back</button>
        <button type="submit" form="statusForm" class="btn" [class.btn-danger]="target() === 'CANCELLED'" [class.btn-primary]="target() !== 'CANCELLED'" [disabled]="saving()">{{ target() ? orderStatus(target()!).action : '' }}</button>
      </ng-container>
    </app-modal>
  `,
  styles: [
    `
      .steps { list-style: none; margin: 0; padding: var(--space-5); display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--space-3); }
      .steps li { padding-top: var(--space-3); border-top: 4px solid var(--border-default); color: var(--text-muted); }
      .steps li.done { border-color: var(--color-primary); color: var(--text-primary); }
      .steps li[aria-current] { border-color: var(--color-signal); }
      .steps b { font-weight: 620; }
      .amount { flex: none; text-align: right; }
      .amount b { font-weight: 620; font-variant-numeric: tabular-nums; }
      .total { display: flex; justify-content: space-between; align-items: baseline; }
      .total b { font-size: var(--font-size-xl); font-weight: 680; }
      address { font-style: normal; line-height: 1.6; }
      .lead { margin: 0; }
    `,
  ],
})
export class OrderDetailComponent implements OnInit {
  readonly size = sizeLabel;
  private readonly orderService = inject(OrderService);
  private readonly notification = inject(NotificationService);
  private readonly refId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly canEdit = inject(AuthService).hasPermission('ORDER_WRITE');
  readonly orderStatus = orderStatus;
  readonly returnStatus = returnStatus;
  readonly reason = returnReason;
  readonly order = signal<Order | null>(null);
  readonly error = signal('');
  readonly target = signal<OrderStatus | null>(null);
  readonly saving = signal(false);
  tracking = '';
  note = '';

  readonly forward = computed(() => this.order()?.nextStatuses.find((s) => s !== 'CANCELLED'));
  readonly history = computed(() => [...(this.order()?.events ?? [])].reverse());
  readonly steps = computed(() =>
    STEPS.map((status) => ({ status, at: this.order()?.events.find((e) => e.statusCode === status)?.createdAt })),
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error.set('');
    this.orderService.getDetail(this.refId).subscribe({
      next: (res) => this.order.set(res.data),
      error: (err) => this.error.set(err?.error?.message || 'The order could not be loaded.'),
    });
  }

  ask(status: OrderStatus): void {
    this.tracking = '';
    this.note = '';
    this.target.set(status);
  }

  explain(status: OrderStatus): string {
    switch (status) {
      case 'PACKED': return 'From here on the customer can no longer cancel the order.';
      case 'SHIPPED': return 'The customer sees that the parcel is on its way.';
      case 'DELIVERED': return 'This closes the order. From now on the customer has 30 days to send something back.';
      default: return 'The items go back into stock. This cannot be undone.';
    }
  }

  save(): void {
    const order = this.order();
    const target = this.target();
    if (!order || !target || this.saving()) return;
    this.saving.set(true);
    this.orderService.updateStatus(order, target, this.tracking.trim(), this.note.trim()).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.target.set(null);
        this.order.set(res.data);
        this.notification.success(`The order is now: ${orderStatus(target).label.toLowerCase()}`, 'Order updated');
      },
      error: (err) => {
        this.saving.set(false);
        this.target.set(null);
        this.notification.error(err?.error?.message || 'The order could not be changed');
        this.load();
      },
    });
  }
}
