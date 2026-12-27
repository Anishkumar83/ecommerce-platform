import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ReturnRequest, ReturnStatus } from '../../../core/models/order.models';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OrderService } from '../../../core/services/order.service';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { sizeLabel } from '../../products/product-labels';
import { ProductThumbComponent } from '../../products/product-thumb.component';
import { returnReason, returnStatus, returnStep } from '../order-labels';

/** One return: what comes back, why, and the next thing to do. */
@Component({
  selector: 'app-return-detail',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, FormsModule, RouterModule, ModalComponent, PageHeaderComponent, ProductThumbComponent, SkeletonComponent, StatusBadgeComponent],
  template: `
    <div class="page">
      @if (request(); as r) {
        <app-page-header [title]="(r.kindCode === 'EXCHANGE' ? 'Exchange for ' : 'Return from ') + r.customerName" [breadcrumbs]="[{ label: 'Returns', url: '/order/returns' }, { label: r.referenceId }]">
          <span meta class="flex flex-wrap items-center gap-3">
            <app-status-badge [status]="status(r.statusCode).badge" [customLabel]="status(r.statusCode).label" />
            <span class="ref">{{ r.referenceId }}</span>
          </span>
          @if (canEdit) {
            @if (r.nextStatuses.includes('REJECTED')) {
              <button type="button" class="btn btn-ghost" (click)="ask('REJECTED')">Refuse</button>
            }
            @if (forward(); as next) {
              <button type="button" class="btn btn-primary" (click)="ask(next)">{{ step(r, next).action }}</button>
            }
          }
        </app-page-header>

        <div class="split">
          <div class="stack">
            <section class="panel">
              <div class="panel-head"><h2>Comes back</h2><span class="cell-sub">Sold by {{ r.sellerName }}</span></div>
              <ul class="row-list">
                @for (line of r.lines; track $index) {
                  <li>
                    <span class="person">
                      <app-product-thumb [image]="line.imageReferenceId" [size]="48" />
                      <span>
                        <a class="cell-main" [routerLink]="['/product/list', line.productReferenceId]">{{ line.productName }}</a>
                        <span class="cell-sub ref">{{ line.sku }}</span>
                        @if (line.newSizeCode) {
                          <span class="swap"><span class="tag">{{ size(line.sizeCode!) }}</span> → <span class="tag new">{{ size(line.newSizeCode) }}</span></span>
                        } @else if (line.sizeCode) {
                          <span class="tag">Size {{ size(line.sizeCode) }}</span>
                        }
                      </span>
                    </span>
                    <span class="amount"><b>{{ line.unitPrice * line.quantity | currency: r.currencyCode : 'symbol' : '1.0-2' }}</b><span class="cell-sub">{{ line.quantity }} × {{ line.unitPrice | currency: r.currencyCode : 'symbol' : '1.0-2' }}</span></span>
                  </li>
                }
              </ul>
              <div class="panel-foot total">
                @if (r.kindCode === 'RETURN') { <span>To pay back</span><b>{{ r.refundAmount | currency: r.currencyCode : 'symbol' : '1.0-2' }}</b> } @else { <span>The customer wants another size. No money changes hands.</span> }
              </div>
            </section>
            <section class="panel">
              <div class="panel-head"><h2>History</h2></div>
              <ul class="row-list">
                @for (e of history(); track $index) {
                  <li>
                    <span><span class="cell-main">{{ status(e.statusCode).label }}</span>@if (e.note) { <span class="cell-sub">{{ e.note }}</span> }</span>
                    <span class="amount cell-sub">{{ e.createdAt | date: 'd MMM y, HH:mm' }}<br />{{ e.createdBy }}</span>
                  </li>
                }
              </ul>
            </section>
          </div>
          <section class="panel">
            <div class="panel-head"><h2>Why</h2></div>
            <div class="panel-body flex flex-col gap-4">
              <p class="why">{{ reason(r.reasonCode) }}</p>
              @if (r.note) { <p class="note">“{{ r.note }}”</p> }
              <dl class="facts">
                <div><dt>From order</dt><dd><a class="ref" [routerLink]="['/order/list', r.orderReferenceId]">{{ r.orderReferenceId }}</a></dd></div>
                @if (r.replacementOrderReferenceId) { <div><dt>New size is sent with</dt><dd><a class="ref" [routerLink]="['/order/list', r.replacementOrderReferenceId]">{{ r.replacementOrderReferenceId }}</a></dd></div> }
              </dl>
            </div>
          </section>
        </div>
      } @else if (error()) {
        <app-page-header title="Return" [breadcrumbs]="[{ label: 'Returns', url: '/order/returns' }, { label: 'Return' }]" />
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else {
        <div class="panel panel-body"><app-skeleton [lines]="8" height="1.6rem" gap="18px" /></div>
      }
    </div>

    <app-modal [isOpen]="!!target()" [title]="target() ? step(request()!, target()!).action : ''" maxWidth="480px" (close)="target.set(null)">
      @if (target(); as t) {
        <form id="returnForm" class="flex flex-col gap-5" (ngSubmit)="save()">
          <p class="lead">{{ step(request()!, t).explain }}</p>
          @if (goodsArrive()) {
            <label class="choice">
              <input type="checkbox" name="sellable" [(ngModel)]="sellable" />
              <span><span class="cell-main">It can be sold again</span><span class="cell-sub">Puts it back into stock. Leave this off if it is damaged or worn.</span></span>
            </label>
          }
          <div class="form-group">
            <label for="returnNote" class="form-label">Note to the customer@if (t === 'REJECTED') {<span class="required">*</span>}</label>
            <input id="returnNote" name="note" class="form-control" maxlength="500" [class.is-invalid]="noteMissing()" [(ngModel)]="note" />
            @if (noteMissing()) { <span class="form-error">Tell the customer why.</span> } @else if (t === 'APPROVED') { <span class="form-hint">For example where to send it, and who pays for the parcel.</span> }
          </div>
        </form>
      }
      <ng-container footer>
        <button type="button" class="btn btn-secondary" (click)="target.set(null)">Back</button>
        <button type="submit" form="returnForm" class="btn" [class.btn-danger]="target() === 'REJECTED'" [class.btn-primary]="target() !== 'REJECTED'" [disabled]="saving()">{{ target() ? step(request()!, target()!).action : '' }}</button>
      </ng-container>
    </app-modal>
  `,
  styles: [`
    .amount { flex: none; text-align: right; } .amount b { font-weight: 620; font-variant-numeric: tabular-nums; }
    .total { display: flex; justify-content: space-between; align-items: baseline; } .total b { font-size: var(--font-size-xl); font-weight: 680; }
    .swap { display: inline-flex; align-items: center; gap: 6px; } .new { background: var(--color-primary-light); color: var(--color-primary); font-weight: 620; }
    .why { margin: 0; font-size: var(--font-size-lg); font-weight: 600; } .note, .lead { margin: 0; }
  `],
})
export class ReturnDetailComponent implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly notification = inject(NotificationService);
  private readonly refId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';

  readonly canEdit = inject(AuthService).hasPermission('ORDER_WRITE');
  readonly status = returnStatus;
  readonly reason = returnReason;
  readonly step = returnStep;
  readonly size = sizeLabel;
  readonly request = signal<ReturnRequest | null>(null);
  readonly error = signal('');
  readonly target = signal<ReturnStatus | null>(null);
  readonly saving = signal(false);
  readonly noteMissing = signal(false);
  note = '';
  sellable = true;

  readonly forward = computed(() => this.request()?.nextStatuses.find((s) => s !== 'REJECTED'));
  readonly history = computed(() => [...(this.request()?.events ?? [])].reverse());
  /** The step in which the goods reach the seller. */
  readonly goodsArrive = computed(() => this.request()?.statusCode === 'APPROVED' && this.target() !== 'REJECTED');

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.error.set('');
    this.orderService.getReturn(this.refId).subscribe({
      next: (res) => this.request.set(res.data),
      error: (err) => this.error.set(err?.error?.message || 'The return could not be loaded.'),
    });
  }

  ask(status: ReturnStatus): void {
    this.note = '';
    this.sellable = this.request()?.reasonCode !== 'DAMAGED';
    this.noteMissing.set(false);
    this.target.set(status);
  }

  save(): void {
    const request = this.request();
    const target = this.target();
    if (!request || !target || this.saving()) return;
    this.noteMissing.set(target === 'REJECTED' && !this.note.trim());
    if (this.noteMissing()) return;
    this.saving.set(true);
    this.orderService.updateReturn(request, target, this.note.trim(), this.goodsArrive() && this.sellable).subscribe({
      next: (res) => {
        this.saving.set(false);
        this.target.set(null);
        this.request.set(res.data);
        this.notification.success(res.data.replacementOrderReferenceId ? 'The new size is ready to pack under New orders' : `The return is now: ${returnStatus(target).label.toLowerCase()}`, 'Return updated');
      },
      error: (err) => {
        this.saving.set(false);
        this.target.set(null);
        this.notification.error(err?.error?.message || 'The return could not be changed');
        this.load();
      },
    });
  }
}
