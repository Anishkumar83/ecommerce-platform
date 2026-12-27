import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartProducts } from '../core/cart-products';
import { CartService } from '../core/cart.service';
import { sizeName } from '../core/models';
import { MessageComponent } from '../parts/message.component';
import { PictureComponent } from '../parts/product-picture.component';
import { QuantityComponent } from '../parts/quantity.component';

@Component({
  selector: 'shop-cart',
  imports: [CurrencyPipe, RouterLink, MessageComponent, PictureComponent, QuantityComponent],
  providers: [CartProducts],
  template: `
    @if (!cart.count()) {
      <shop-message title="Your bag is empty" text="Things you add stay here, on this device."><a routerLink="/search" class="btn btn-primary btn-lg">Start shopping</a></shop-message>
    } @else if (data.failed()) {
      <shop-message title="Your bag did not load" text="Nothing is lost. Check your connection and try again."><button type="button" class="btn btn-primary btn-lg" (click)="data.load()">Try again</button></shop-message>
    } @else if (data.priced(); as c) {
      <div class="page">
        <h1>Your bag</h1>
        <div class="two-col">
          <div class="stack">
            @if (c.missing.length) {
              <div class="notice notice-warning" role="status">
                <span>{{ c.missing.length === 1 ? 'One product is' : c.missing.length + ' products are' }} no longer for sale.</span>
                <button type="button" class="btn btn-secondary" (click)="dropMissing(c.missing)">Remove from bag</button>
              </div>
            }
            @for (parcel of c.parcels; track parcel.sellerName + $index) {
              <section>
                <h2 class="seller">Sold by {{ parcel.sellerName }}</h2>
                <ul class="lines">
                  @for (line of parcel.lines; track line.key) {
                    <li animate.leave="leaving">
                      <a [routerLink]="['/product', line.product.referenceId]" tabindex="-1" aria-hidden="true"><shop-picture [image]="line.product.imageReferences[0]" /></a>
                      <div class="what">
                        <a class="name" [routerLink]="['/product', line.product.referenceId]">{{ line.product.name }}</a>
                        @if (line.sizeCode) { <span>Size {{ size(line.sizeCode) }}</span> }
                        <span class="each">{{ line.product.price | currency: line.product.currencyCode : 'symbol' : '1.0-2' }} each</span>
                        @if (data.refused().includes(line.product.referenceId)) { <span class="gone">Not deliverable to {{ data.answer()?.city }} {{ data.answer()?.pincode }}</span> }
                        @if (!line.limit && !line.sizeCode && line.product.sizes?.length) {
                          <span class="gone">It comes in sizes now. Remove it and <a [routerLink]="['/product', line.product.referenceId]">choose yours</a>.</span>
                        } @else if (!line.limit) {
                          <span class="gone">{{ line.sizeCode ? 'Sold out in this size.' : 'Sold out.' }} Remove it to continue.</span>
                        } @else if (line.quantity > line.limit) {
                          <span class="gone">Only {{ line.limit }} left.
                            <button type="button" class="link" (click)="cart.set(line.product.referenceId, line.limit, line.sizeCode)">Take {{ line.limit }}</button></span>
                        }
                      </div>
                      <div class="how-many">
                        @if (line.limit) { <shop-quantity [value]="line.quantity" [max]="line.limit" [of]="line.product.name" (changed)="cart.set(line.product.referenceId, $event, line.sizeCode)" /> }
                        <button type="button" class="link" [attr.aria-label]="'Remove ' + line.product.name + (line.sizeCode ? ', ' + size(line.sizeCode) : '')" (click)="cart.remove(line.product.referenceId, line.sizeCode)">Remove</button>
                      </div>
                      <span class="price">{{ line.amount | currency: line.product.currencyCode : 'symbol' : '1.0-2' }}</span>
                    </li>
                  }
                </ul>
              </section>
            }
          </div>
          <aside class="sum">
            <h2>Total</h2>
            @for (t of c.totals; track t.currencyCode) { <p class="price">{{ t.amount | currency: t.currencyCode : 'symbol' : '1.0-2' }}</p> }
            <p>You pay when it arrives.{{ c.parcels.length > 1 ? ' Your things come from ' + c.parcels.length + ' sellers, so expect ' + c.parcels.length + ' parcels.' : '' }}</p>
            @if (data.refused().length) { <p class="gone">Some things do not go to {{ data.answer()?.pincode }}. Remove them, or choose another address at checkout.</p> }
            @if (data.ready()) {
              <a routerLink="/checkout" class="btn btn-primary btn-lg">Check out</a>
            } @else {
              <p class="gone">Sort out the items marked in your bag first.</p>
            }
          </aside>
        </div>
      </div>
    } @else {
      <div class="page" aria-busy="true"><div class="skeleton-box" style="height: 320px; "></div></div>
    }
  `,
  styles: [
    `
      .notice { align-items: center; justify-content: space-between; flex-wrap: wrap; }
      .stack { display: grid; gap: var(--space-6); }
      .seller { padding-bottom: var(--space-3); border-bottom: 1px solid var(--text-primary); font: 600 var(--font-size-md) var(--font-family); letter-spacing: 0; }
      li { display: grid; grid-template-columns: 72px minmax(0, 1fr) auto 90px; gap: var(--space-5); align-items: center; padding: var(--space-3) 0; border-bottom: 1px solid var(--border-subtle); }
      li.leaving { animation: away 320ms ease-in forwards; }
      @keyframes away { to { opacity: 0; transform: translateX(-60px); } }
      li > a { overflow: hidden; } li > a shop-picture { transition: scale 700ms var(--swift); } li > a:hover shop-picture { scale: 1.06; }
      .what { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .name { color: var(--text-primary); font-weight: 550; }
      .each { color: var(--text-muted); }
      .how-many { display: flex; flex-direction: column; align-items: center; gap: var(--space-1); }
      li > .price { text-align: right; }
      .sum { position: sticky; top: calc(var(--header) + 24px); display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-6); background: var(--bg-inset); }
      .sum .price { font: 400 1.75rem/1.1 var(--font-display); letter-spacing: -0.02em; }
      @media (max-width: 700px) {
        li { grid-template-columns: 72px minmax(0, 1fr) auto; gap: var(--space-2) var(--space-4); }
        li > a { grid-row: span 2; align-self: start; }
        .what { grid-column: 2 / -1; }
        .how-many { align-items: flex-start; }
        li > .price { align-self: start; padding-top: 14px; }
      }
      @media (max-width: 1000px) { .sum { position: static; } }
    `,
  ],
})
export class CartPage {
  readonly cart = inject(CartService);
  readonly data = inject(CartProducts);
  readonly size = sizeName;

  dropMissing(references: string[]): void {
    this.cart.items().filter((item) => references.includes(item.referenceId)).forEach((item) => this.cart.remove(item.referenceId, item.sizeCode));
  }
}
