import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Order, STATUS_WORDS } from '../core/models';
import { ShopService } from '../core/shop.service';
import { MessageComponent } from '../parts/message.component';
import { ParcelComponent } from '../parts/parcel.component';
import { PictureComponent } from '../parts/product-picture.component';

@Component({
  selector: 'shop-orders',
  imports: [CurrencyPipe, DatePipe, RouterLink, MessageComponent, ParcelComponent, PictureComponent],
  template: `
    @if (failed() && !orders().length) {
      <shop-message title="Your orders did not load" text="Check your connection and try again."><button type="button" class="btn btn-primary btn-lg" (click)="load()">Try again</button></shop-message>
    } @else if (loaded() && !orders().length) {
      <shop-message title="No orders yet" text="When you buy something, you can follow it here."><a routerLink="/search" class="btn btn-primary btn-lg">Start shopping</a></shop-message>
    } @else {
      <div class="page">
        @if (placed()) {
          <div class="thanks" role="status"><shop-parcel /><div><h1>Thank you, it is all in</h1><p>Your things come from {{ placed() }} sellers, so there are {{ placed() }} orders to follow.</p></div></div>
        } @else {
          <h1>Your orders</h1>
        }
        <ul class="lines">
          @for (o of orders(); track o.referenceId) {
            <li>
              <div class="pics">@for (line of o.lines.slice(0, 3); track line.productReferenceId) { <shop-picture [image]="line.imageReferenceId" /> }</div>
              <div class="what">
                <a [class]="o.statusCode.toLowerCase()" [routerLink]="['/orders', o.referenceId]">{{ words[o.statusCode] }}</a>
                <span>{{ o.lines[0].productName }}{{ o.lines.length > 1 ? ' and ' + (o.lines.length - 1) + ' more' : '' }}</span>
                <span class="when">Ordered {{ o.createdAt | date: 'd MMMM y' }} from {{ o.sellerName }}</span>
              </div>
              <span class="price">{{ o.totalAmount | currency: o.currencyCode }}</span>
            </li>
          }
        </ul>
        @if (more()) { <div><button type="button" class="btn btn-secondary btn-lg" [disabled]="!loaded()" (click)="load()">{{ failed() ? 'Try again' : 'Show older orders' }}</button></div> }
      </div>
    }
  `,
  styles: [
    `
      .thanks { display: flex; align-items: center; flex-wrap: wrap; gap: var(--space-8) var(--space-10); padding: var(--space-10); background: var(--bg-inset); }
      .thanks p { margin-top: var(--space-3); font-size: 1.1rem; }
      li { position: relative; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: var(--space-6); align-items: center; padding: var(--space-5) 0; border-bottom: 1px solid var(--border-default); transition: padding-left 460ms var(--swift); }
      li:hover { padding-left: var(--space-3); }
      .pics { display: flex; }
      .pics shop-picture { width: 92px; box-shadow: 0 0 0 3px var(--bg-surface); }
      .pics shop-picture + shop-picture { margin-left: -52px; transition: margin-left 460ms var(--swift); }
      li:hover .pics shop-picture + shop-picture { margin-left: -28px; }
      .what { display: flex; flex-direction: column; gap: 2px; }
      .what a { color: var(--text-primary); font: 400 1.6rem/1.2 var(--font-display); }
      .what a.cancelled { color: var(--text-muted); }
      .what a::after { content: ''; position: absolute; inset: 0; }
      li:hover .what a { color: var(--color-primary); }
      .when { color: var(--text-muted); font-size: var(--font-size-md); }
      .price { font-size: 1.15rem; }
      @media (max-width: 640px) { li { gap: var(--space-4); } .pics shop-picture + shop-picture { display: none; } .price { grid-column: 2; } .thanks { padding: var(--space-6); } }
    `,
  ],
})
export class OrdersPage {
  private readonly shop = inject(ShopService);
  readonly placed = input<string>();
  readonly words = STATUS_WORDS;
  readonly orders = signal<Order[]>([]);
  readonly loaded = signal(false);
  readonly failed = signal(false);
  readonly more = signal(false);
  private page = 0;

  constructor() {
    this.load();
  }

  load(): void {
    this.loaded.set(false);
    this.failed.set(false);
    this.shop.orders(this.page).subscribe({
      next: (result) => {
        this.orders.update((known) => [...known, ...result.items.filter((o) => !known.some((k) => k.referenceId === o.referenceId))]);
        this.page++;
        this.more.set(this.page < result.totalPages);
        this.loaded.set(true);
      },
      error: () => {
        this.failed.set(true);
        this.loaded.set(true);
      },
    });
  }
}
