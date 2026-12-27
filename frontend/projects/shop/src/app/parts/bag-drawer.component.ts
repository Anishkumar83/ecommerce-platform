import { CurrencyPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartProducts } from '../core/cart-products';
import { CartService } from '../core/cart.service';
import { sizeName } from '../core/models';
import { PictureComponent } from './product-picture.component';
import { QuantityComponent } from './quantity.component';

/** The bag at a glance. Created anew each time it opens, so prices and stock are current. */
@Component({
  selector: 'shop-bag-drawer',
  imports: [CurrencyPipe, RouterLink, PictureComponent, QuantityComponent],
  providers: [CartProducts],
  template: `
    @if (!cart.count()) {
      <div class="empty"><p>Nothing in here yet.</p><a routerLink="/search" class="btn btn-primary btn-lg">Start shopping</a></div>
    } @else if (data.failed()) {
      <div class="empty"><p>Your bag did not load. Nothing is lost.</p><button type="button" class="btn btn-primary btn-lg" (click)="data.load()">Try again</button></div>
    } @else if (data.priced(); as c) {
      <ul class="lines">
        @for (parcel of c.parcels; track parcel.sellerName + $index) {
          @for (line of parcel.lines; track line.key) {
            <li animate.leave="leaving">
              <a [routerLink]="['/product', line.product.referenceId]" tabindex="-1" aria-hidden="true"><shop-picture [image]="line.product.imageReferences[0]" /></a>
              <div>
                <a class="name" [routerLink]="['/product', line.product.referenceId]">{{ line.product.name }}</a>
                @if (line.sizeCode) { <span class="size">Size {{ size(line.sizeCode) }}</span> }
                @if (data.refused().includes(line.product.referenceId)) { <span class="gone">Not deliverable to {{ data.answer()?.city }} {{ data.answer()?.pincode }}</span> }
                <span class="price">{{ line.amount | currency: line.product.currencyCode : 'symbol' : '1.0-2' }}</span>
                <div class="act">
                  <shop-quantity [value]="line.quantity" [max]="line.limit" [of]="line.product.name" (changed)="cart.set(line.product.referenceId, $event, line.sizeCode)" />
                  <button type="button" class="link" [attr.aria-label]="'Remove ' + line.product.name + (line.sizeCode ? ', ' + size(line.sizeCode) : '')" (click)="cart.remove(line.product.referenceId, line.sizeCode)">Remove</button>
                </div>
              </div>
            </li>
          }
        }
      </ul>
      <div class="foot">
        @for (t of c.totals; track t.currencyCode) { <p><span>Total</span><span class="price">{{ t.amount | currency: t.currencyCode : 'symbol' : '1.0-2' }}</span></p> }
        @if (data.ready()) { <a routerLink="/checkout" class="btn btn-primary btn-lg">Check out</a> } @else { <p class="gone">Something in your bag has changed.</p> }
        <a routerLink="/cart" class="btn btn-secondary btn-lg">View bag</a>
      </div>
    } @else {
      <div class="empty" aria-busy="true"><div class="skeleton-box" style="height: 130px; width: 100%"></div></div>
    }
  `,
  styles: [
    `
      :host { display: flex; flex: 1; flex-direction: column; min-height: 0; }
      .lines { flex: 1; overflow-y: auto; padding-inline: var(--space-5); }
      li { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: var(--space-2); padding-block: var(--space-4); border-bottom: 1px solid var(--border-subtle); animation: line-in 480ms var(--swift) backwards; }
      li:nth-child(2) { animation-delay: 60ms; } li:nth-child(3) { animation-delay: 120ms; } li:nth-child(n + 4) { animation-delay: 180ms; }
      li.leaving { animation: line-out 280ms ease-in forwards; }
      li > div { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-1); }
      .name { color: var(--text-primary); font-weight: 550; }
      .size { color: var(--text-secondary); font-size: var(--font-size-md); }
      .act { display: flex; align-items: center; gap: var(--space-4); margin-top: auto; }
      .act shop-quantity { zoom: 0.8; }
      .foot { display: grid; gap: var(--space-3); padding: var(--space-4) var(--space-5) var(--space-5); border-top: 1px solid var(--border-default); }
      .foot p { display: flex; align-items: baseline; justify-content: space-between; max-width: none; }
      .foot .price { font-size: 1.125rem; }
      .empty { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-5); padding: var(--space-6); }
      @keyframes line-in { from { opacity: 0; transform: translateX(24px); } }
      @keyframes line-out { to { opacity: 0; transform: translateX(60px); } }
    `,
  ],
})
export class BagDrawerComponent {
  readonly cart = inject(CartService);
  readonly data = inject(CartProducts);
  readonly size = sizeName;
}
