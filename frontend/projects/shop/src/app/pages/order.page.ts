import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { countryName } from '../core/countries';
import { Order, OrderStatus, problem, Return, sizeName, STATUS_WORDS } from '../core/models';
import { ShopService } from '../core/shop.service';
import { MessageComponent } from '../parts/message.component';
import { SendBackComponent } from '../parts/send-back.component';
import { ParcelComponent } from '../parts/parcel.component';
import { PictureComponent } from '../parts/product-picture.component';

const STEPS: OrderStatus[] = ['PLACED', 'PACKED', 'SHIPPED', 'DELIVERED'];

@Component({
  selector: 'shop-order',
  imports: [CurrencyPipe, DatePipe, RouterLink, MessageComponent, ParcelComponent, PictureComponent, SendBackComponent],
  template: `
    @if (missing()) {
      <shop-message title="We could not find this order" text="It may belong to another account."><a routerLink="/orders" class="btn btn-primary btn-lg">Your orders</a></shop-message>
    } @else if (failed()) {
      <shop-message title="Your order did not load" text="Check your connection and try again."><button type="button" class="btn btn-primary btn-lg" (click)="load(id())">Try again</button></shop-message>
    } @else if (order(); as o) {
      <div class="page">
        @if (placed() && o.statusCode === 'PLACED') { <shop-parcel /> }
        <div class="head">
          <a routerLink="/orders">Your orders</a>
          <h1>{{ placed() && o.statusCode === 'PLACED' ? 'Thank you, your order is in' : words[o.statusCode] }}</h1>
          <p>Ordered {{ o.createdAt | date: 'd MMMM y, HH:mm' }} from {{ o.sellerName }} <span class="ref">{{ o.referenceId }}</span></p>
        </div>
        @if (o.statusCode !== 'CANCELLED') {
          <ol class="track" aria-label="Progress">
            @for (s of steps(); track s.status) {
              <li [style.--i]="$index" [class.done]="s.event" [attr.aria-current]="s.status === o.statusCode ? 'step' : null">
                <i aria-hidden="true"></i>
                <span><b>{{ words[s.status] }}</b><small>{{ s.event ? (s.event.createdAt | date: 'd MMM, HH:mm') : 'Not yet' }}</small></span>
              </li>
            }
          </ol>
        }
        @if (o.trackingNumber) { <p>Tracking number <b class="font-mono">{{ o.trackingNumber }}</b></p> }
        @if (note()) { <div class="notice notice-info">{{ note() }}</div> }
        @for (r of o.returns ?? []; track r.referenceId) {
          <section class="back" [class.over]="r.statusCode === 'REJECTED' || r.statusCode === 'CANCELLED'">
            <div>
              <h2>{{ backWords(r) }}</h2>
              <p>@for (l of r.lines; track $index) { {{ $index ? ', ' : '' }}{{ l.quantity > 1 ? l.quantity + ' × ' : '' }}{{ l.productName }}@if (l.newSizeCode) {, {{ size(l.sizeCode!) }} for {{ size(l.newSizeCode) }}} }</p>
              @if (r.events.at(-1)?.note && r.events.at(-1)?.statusCode !== 'REQUESTED') { <p>The seller says: “{{ r.events.at(-1)!.note }}”</p> }
              @if (r.replacementOrderReferenceId) { <a class="link" [routerLink]="['/orders', r.replacementOrderReferenceId]">Follow your new size</a> }
            </div>
            <div class="side">
              @if (r.kindCode === 'RETURN' && r.statusCode !== 'REJECTED' && r.statusCode !== 'CANCELLED') { <span class="price">{{ r.refundAmount | currency: o.currencyCode }}</span> }
              @if (r.statusCode === 'REQUESTED' || r.statusCode === 'APPROVED') { <button type="button" class="link" [disabled]="busy()" (click)="keep(r)">Keep it after all</button> }
            </div>
          </section>
        }
        @if (sendingBack()) { <shop-send-back [order]="o" (closed)="sendingBack.set(false)" (sent)="sendingBack.set(false); load(id())" /> }
        <div class="two-col">
          <section>
            <ul class="lines">
              @for (line of o.lines; track $index) {
                <li class="line">
                  <shop-picture [image]="line.imageReferenceId" />
                  <span><a [routerLink]="['/product', line.productReferenceId]">{{ line.productName }}</a><small>@if (line.sizeCode) {Size {{ size(line.sizeCode) }}, }{{ line.quantity }} × {{ line.unitPrice | currency: o.currencyCode }}</small></span>
                  <span class="price">{{ line.unitPrice * line.quantity | currency: o.currencyCode }}</span>
                </li>
              }
            </ul>
            <p class="total"><span>{{ o.exchange ? 'Exchange, nothing to pay' : o.statusCode === 'CANCELLED' ? 'Nothing to pay' : o.statusCode === 'DELIVERED' ? 'Paid on delivery' : 'To pay on delivery' }}</span>@if (o.statusCode !== 'CANCELLED' && !o.exchange) {<span class="price">{{ o.totalAmount | currency: o.currencyCode }}</span>}</p>
          </section>
          <aside>
            <h2>Delivery address</h2>
            <address>{{ o.address.recipientName }}<br />{{ o.address.line1 }}<br />@if (o.address.line2) { {{ o.address.line2 }}<br /> }{{ o.address.postalCode }} {{ o.address.city }}<br />@if (o.address.state) { {{ o.address.state }}<br /> }{{ country(o.address.countryCode) }}<br />{{ o.address.phone }}</address>
            @if (canSendBack() && !sendingBack()) {
              <button type="button" class="btn btn-secondary btn-lg" (click)="sendingBack.set(true)">Return or exchange</button>
              <p>Possible until {{ o.returnableUntil | date: 'd MMMM y' }}.</p>
            }
            @if (o.statusCode === 'PLACED' && !o.exchange) {
              @if (asking()) {
                <p>Cancel this order? This cannot be undone.</p>
                <div class="ask">
                  <button type="button" class="btn btn-danger btn-lg" [disabled]="busy()" (click)="cancel()">Yes, cancel it</button>
                  <button type="button" class="btn btn-secondary btn-lg" [disabled]="busy()" (click)="asking.set(false)">Keep it</button>
                </div>
              } @else {
                <button type="button" class="btn btn-secondary btn-lg" (click)="asking.set(true)">Cancel order</button>
              }
            }
            @if (error()) { <div class="notice notice-danger" role="alert">{{ error() }}</div> }
          </aside>
        </div>
      </div>
    } @else {
      <div class="page" aria-busy="true"><div class="skeleton-box" style="height: 360px"></div></div>
    }
  `,
  styles: [
    `
      .head { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-2); }
      .head a { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 5px; }
      .head .ref { margin-left: var(--space-2); }
      .track { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(4, 1fr); }
      .track li { position: relative; padding-top: 28px; color: var(--text-muted); }
      .track li::before, .track li.done::after { content: ''; position: absolute; top: 6px; left: 0; right: 0; height: 2px; background: var(--border-default); }
      .track li.done::after { background: var(--color-primary); transform-origin: left; animation: run 520ms calc(300ms + var(--i) * 420ms) ease-out backwards; }
      .track li[aria-current]::after { display: none; }
      .track li:last-child::before { display: none; }
      .track i { position: absolute; top: 0; left: 0; z-index: 1; width: 14px; height: 14px; border: 2px solid var(--border-default); border-radius: 50%; background: var(--bg-surface); }
      .track li.done i { border-color: var(--color-primary); background: var(--color-primary); animation: dot 420ms calc(200ms + var(--i) * 420ms) var(--swift) backwards; }
      .track li[aria-current] i::after { content: ''; position: absolute; inset: -7px; border: 2px solid var(--color-primary); border-radius: 50%; animation: ping 2s 1.8s ease-out infinite backwards; opacity: 0; }
      @keyframes run { from { transform: scaleX(0); } } @keyframes dot { from { scale: 0; } }
      @keyframes ping { from { opacity: 0.7; scale: 0.6; } to { opacity: 0; scale: 1.25; } }
      .track li.done { color: var(--text-primary); }
      .track b { display: block; font-weight: 600; }
      small { display: block; color: var(--text-muted); font-size: var(--font-size-sm); }
      .line { display: grid; grid-template-columns: 60px minmax(0, 1fr) auto; gap: var(--space-4); align-items: center; padding: var(--space-3) 0; border-bottom: 1px solid var(--border-subtle); }
      .line a { color: var(--text-primary); font-weight: 550; }
      .total { display: flex; align-items: baseline; justify-content: space-between; max-width: none; padding-top: var(--space-5); }
      .total .price { font: 400 1.75rem/1.1 var(--font-display); }
      .back { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: var(--space-4) var(--space-8); padding: var(--space-4) var(--space-5); border-left: 3px solid var(--color-primary); background: var(--color-primary-light); }
      .back h2 { margin-bottom: var(--space-1); font-size: 1.125rem; } .back.over { border-color: var(--border-strong); background: var(--bg-inset); }
      .side { display: grid; justify-items: end; gap: var(--space-2); } .side .price { font: 400 1.4rem/1.1 var(--font-display); }
      aside { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-3); padding: var(--space-6); background: var(--bg-inset); }
      aside h2 { font-size: 1.125rem; }
      address { font-style: normal; line-height: 1.65; }
      .ask { display: flex; flex-wrap: wrap; gap: var(--space-3); }
      @media (max-width: 640px) {
        .track { grid-template-columns: 1fr; }
        .track li { padding: 0 0 var(--space-5) 32px; }
        .track li::before, .track li.done::after { top: 0; bottom: 0; left: 6px; right: auto; width: 2px; height: auto; transform-origin: top; animation-name: fall; }
        @keyframes fall { from { transform: scaleY(0); } }
      }
    `,
  ],
})
export class OrderPage {
  private readonly shop = inject(ShopService);
  readonly id = input.required<string>();
  readonly placed = input<string>();
  readonly words = STATUS_WORDS;
  readonly country = countryName;
  readonly size = sizeName;

  readonly order = signal<Order | null>(null);
  readonly missing = signal(false);
  readonly failed = signal(false);
  readonly asking = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly steps = computed(() => STEPS.map((status) => ({ status, event: this.order()?.events.find((e) => e.statusCode === status) })));
  /** What the seller said last. */
  readonly note = computed(() => {
    const note = this.order()?.events.at(-1)?.note ?? '';
    return note === 'Cancelled by the customer' ? 'You cancelled this order.' : note;
  });

  constructor() {
    effect(() => this.load(this.id()));
  }

  load(id: string): void {
    this.missing.set(false);
    this.failed.set(false);
    this.shop.order(id).subscribe({
      next: (order) => this.order.set(order),
      error: (err) => (err.status === 404 ? this.missing.set(true) : this.failed.set(true)),
    });
  }

  readonly sendingBack = signal(false);
  readonly canSendBack = computed(() => {
    const o = this.order();
    return !!o?.returnableUntil && new Date(o.returnableUntil) > new Date() && o.lines.some((l) => l.returnable);
  });

  backWords(r: Return): string {
    const exchange = r.kindCode === 'EXCHANGE';
    switch (r.statusCode) {
      case 'REQUESTED': return exchange ? 'You asked for another size' : 'You asked to send this back';
      case 'APPROVED': return exchange ? 'Your new size is set aside. Send yours back' : 'The seller agrees. Send it back';
      case 'RECEIVED': return 'It has arrived. Your money is on its way';
      case 'COMPLETED': return exchange ? 'Exchanged' : 'You got your money back';
      case 'REJECTED': return exchange ? 'The seller cannot exchange this' : 'The seller cannot take this back';
      case 'CANCELLED': return 'You decided to keep this';
    }
  }

  keep(r: Return): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.shop.cancelReturn(r.referenceId).subscribe({
      next: () => this.busy.set(false),
      error: (err) => {
        this.busy.set(false);
        this.error.set(problem(err, 'That did not work. Try again.'));
      },
    }).add(() => this.load(this.id()));
  }

  cancel(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.shop.cancel(this.id()).subscribe({
      next: (order) => {
        this.busy.set(false);
        this.asking.set(false);
        this.order.set(order);
      },
      error: (err) => {
        this.busy.set(false);
        this.asking.set(false);
        this.error.set(problem(err, 'The order could not be cancelled. Try again.'));
        this.load(this.id());
      },
    });
  }
}
