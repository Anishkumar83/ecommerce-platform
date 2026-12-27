import { CurrencyPipe } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CartProducts } from '../core/cart-products';
import { PINCODE } from '../../../../../src/app/shared/india';
import { CartService } from '../core/cart.service';
import { DeliveryService } from '../core/delivery.service';
import { problem, SavedAddress, sizeName } from '../core/models';
import { ShopService } from '../core/shop.service';
import { AddressComponent } from '../parts/address.component';
import { AddressFieldsComponent, addressForm, fillAddress, readAddress, showMissing } from '../parts/address-fields.component';
import { MessageComponent } from '../parts/message.component';
import { PictureComponent } from '../parts/product-picture.component';

@Component({
  selector: 'shop-checkout',
  imports: [CurrencyPipe, RouterLink, AddressComponent, AddressFieldsComponent, MessageComponent, PictureComponent],
  providers: [CartProducts],
  template: `
    @if (!cart.count()) {
      <shop-message title="Your bag is empty" text="Add something first, then come back here."><a routerLink="/search" class="btn btn-primary btn-lg">Start shopping</a></shop-message>
    } @else if (data.failed()) {
      <shop-message title="The checkout did not load" text="Nothing was bought. Check your connection and try again."><button type="button" class="btn btn-primary btn-lg" (click)="data.load()">Try again</button></shop-message>
    } @else if (data.priced(); as c) {
      <div class="page">
        <h1>Where should it go?</h1>
        <form class="two-col" (submit)="$event.preventDefault(); place()" novalidate>
          <div>
            @if (book(); as all) {
              @if (all.length) {
                <fieldset class="places">
                  <legend class="sr-only">Delivery address</legend>
                  @for (entry of all; track entry.referenceId) {
                    <label><input type="radio" name="place" [checked]="chosen() === entry" (change)="chosen.set(entry)" /><shop-address [address]="entry.address" /></label>
                  }
                  <label><input type="radio" name="place" [checked]="!chosen()" (change)="chosen.set(null)" /><b>Another address</b></label>
                </fieldset>
              }
              @if (!chosen()) {
                <shop-address-fields [form]="form" />
                @if (canKeep()) { <label class="keep"><input type="checkbox" [checked]="keep()" (change)="keep.set(!keep())" />Keep this address for next time</label> }
              }
            } @else {
              <div class="skeleton-box" aria-busy="true" style="height: 300px"></div>
            }
          </div>
          <aside class="sum">
            <h2>Your order</h2>
            <ul class="lines">
              @for (parcel of c.parcels; track $index) {
                @for (line of parcel.lines; track line.key) {
                  <li><shop-picture [image]="line.product.imageReferences[0]" /><span>{{ line.product.name }}@if (line.sizeCode) {, {{ size(line.sizeCode) }}}@if (line.quantity > 1) { × {{ line.quantity }} }@if (stuck().includes(line.product.referenceId)) { <small class="gone">Not deliverable here</small> }</span><span class="price">{{ line.amount | currency: line.product.currencyCode : 'symbol' : '1.0-2' }}</span></li>
                }
              }
            </ul>
            @for (t of c.totals; track t.currencyCode) { <p class="total"><span>Pay on delivery</span><span class="price">{{ t.amount | currency: t.currencyCode : 'symbol' : '1.0-2' }}</span></p> }
            @if (stuck().length) {
              <div class="notice notice-danger" role="alert"><span>{{ stuck().length === 1 ? 'One product cannot' : stuck().length + ' products cannot' }} be delivered to {{ data.answer()?.city }} {{ data.answer()?.pincode }}. Choose another address, or <button type="button" class="link" (click)="data.dropRefused()">remove {{ stuck().length === 1 ? 'it' : 'them' }} from your bag</button>.</span></div>
            }
            @if (error()) { <div class="notice notice-danger" role="alert">{{ error() }}</div> }
            @if (data.ready()) {
              <button type="submit" class="btn btn-primary btn-lg place" [class.busy]="placing()" [disabled]="placing() || !book() || !!stuck().length">{{ placing() ? 'Placing your order' : 'Place order' }}</button>
            } @else {
              <p class="gone">Something in your bag has changed.</p><a routerLink="/cart" class="btn btn-primary btn-lg">Check your bag</a>
            }
          </aside>
        </form>
      </div>
    } @else {
      <div class="page" aria-busy="true"><div class="skeleton-box" style="height: 420px"></div></div>
    }
  `,
  styles: [
    `
      .places { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: var(--space-3); margin: 0 0 var(--space-5); padding: 0; border: 0; }
      .places label { display: flex; align-items: flex-start; gap: var(--space-3); padding: var(--space-4); border: 1px solid var(--border-default); cursor: pointer; transition: border-color 200ms, background 200ms; }
      .places label:hover { border-color: var(--color-primary); } .places label:has(:checked) { border-color: var(--color-primary); background: var(--bg-inset); } .places label:has(:focus-visible) { outline: 2px solid var(--color-primary); outline-offset: 2px; }
      .places b { font-weight: 600; } .places input, .keep input { flex: none; width: 16px; height: 16px; margin: 3px 0 0; accent-color: var(--color-primary); }
      .keep { display: flex; gap: var(--space-3); margin-top: var(--space-4); cursor: pointer; }
      .sum { position: sticky; top: calc(var(--header) + 24px); display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-6); background: var(--bg-inset); }
      .sum li { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; align-items: center; gap: var(--space-3); padding: var(--space-2) 0; }
      .sum small { display: block; } .notice .link { display: inline; }
      .total { display: flex; align-items: baseline; justify-content: space-between; max-width: none; padding-top: var(--space-4); border-top: 1px solid var(--border-default); }
      .total .price { font: 400 1.75rem/1.1 var(--font-display); }
      /* While the order is on its way, the button fills like a ribbon being pulled. */
      .place.busy { opacity: 1; background: var(--color-primary-active); color: var(--on-primary); }
      .place.busy::before { background: var(--color-primary); transform: translateX(-100%); animation: pull 1.3s var(--drape) infinite; }
      @keyframes pull { 50% { transform: none; } 100% { transform: translateX(100%); } }
      @media (max-width: 1000px) { .sum { position: static; } }
      @media (max-width: 480px) { .sum { padding: var(--space-5); } }
    `,
  ],
})
export class CheckoutPage {
  private readonly shop = inject(ShopService);
  private readonly router = inject(Router);
  readonly cart = inject(CartService);
  readonly data = inject(CartProducts);
  readonly size = sizeName;
  readonly placing = signal(false);
  readonly error = signal('');

  readonly form = addressForm();
  /** Unknown until the server has answered. */
  readonly book = signal<SavedAddress[] | null>(null);
  /** Null for an address that is typed in. */
  readonly chosen = signal<SavedAddress | null>(null);
  readonly keep = signal(true);
  readonly canKeep = signal(false);
  private readonly delivery = inject(DeliveryService);
  private readonly typed = toSignal(this.form.controls.postalCode.valueChanges, { initialValue: '' });
  private readonly pincode = computed(() => this.chosen()?.address.postalCode ?? this.typed());
  /** Products that do not go to the address chosen here. */
  readonly stuck = computed(() => (this.data.answer()?.pincode === this.pincode() ? this.data.refused() : []));

  /** True after an attempt that got no clear answer. */
  private unsure = false;

  constructor() {
    effect(() => {
      if (PINCODE.test(this.pincode())) this.delivery.pincode.set(this.pincode());
    });
    this.shop.addresses().subscribe({
      next: (book) => {
        this.chosen.set(book[0] ?? null);
        this.canKeep.set(book.length < 10);
        this.book.set(book);
      },
      error: () => this.startWithLastOrder(),
    });
  }

  /** Without the address book, most people still send things to the same place as last time. */
  private startWithLastOrder(): void {
    this.book.set([]);
    this.shop.orders(0, 1).subscribe({
      next: ({ items }) => {
        if (items[0] && this.form.pristine) fillAddress(this.form, items[0].address);
      },
      error: () => undefined, // Typing the address works just as well.
    });
  }

  place(): void {
    if (this.placing() || !this.book() || this.stuck().length) return;
    if (!this.chosen() && this.form.invalid) {
      showMissing(this.form);
      return;
    }
    this.placing.set(true);
    this.error.set('');
    this.send();
  }

  private send(): void {
    const address = this.chosen()?.address ?? readAddress(this.form);
    const lines = this.data.priced()!.parcels.flatMap((p) => p.lines).map((l) => ({ productReferenceId: l.product.referenceId, sizeCode: l.sizeCode, quantity: l.quantity, expectedPrice: l.product.price }));
    this.shop.checkout(this.cart.purchaseId(), address, lines).subscribe({
      next: (orders) => {
        this.cart.clear();
        // The order is placed either way, so a failure here is not worth a message.
        if (!this.chosen() && this.canKeep() && this.keep()) this.shop.saveAddress(address).subscribe({ error: () => undefined });
        void this.router.navigate(orders.length === 1 ? ['/orders', orders[0].referenceId] : ['/orders'], { queryParams: { placed: orders.length }, replaceUrl: true });
      },
      error: (err) => {
        // Without a clear answer the order may exist, so the next try repeats this same purchase.
        const unclear = !err.status || err.status >= 500;
        if (unclear) {
          this.unsure = true;
        } else if (err.status !== 401) {
          this.cart.startNewPurchase();
          if (this.unsure && err.status === 409) {
            // The unclear attempt turns out to have failed, so buying again is safe.
            this.unsure = false;
            this.send();
            return;
          }
          this.data.load();
        }
        this.placing.set(false);
        this.error.set(unclear ? 'We could not confirm your order. Press “Place order” again: it will not be ordered twice.' : problem(err, 'Your order could not be placed. Try again.'));
      },
    });
  }
}
