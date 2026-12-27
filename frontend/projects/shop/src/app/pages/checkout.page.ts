import { CurrencyPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartProducts } from '../core/cart-products';
import { CartService } from '../core/cart.service';
import { COUNTRIES, homeCountry } from '../core/countries';
import { Address, problem, sizeName } from '../core/models';
import { ShopService } from '../core/shop.service';
import { MessageComponent } from '../parts/message.component';
import { PictureComponent } from '../parts/product-picture.component';

const text = (max: number) => ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(max)]] as [string, any[]];

@Component({
  selector: 'shop-checkout',
  imports: [CurrencyPipe, ReactiveFormsModule, RouterLink, MessageComponent, PictureComponent],
  providers: [CartProducts],
  template: `
    @if (!cart.count()) {
      <shop-message title="Your bag is empty" text="Add something first, then come back here."><a routerLink="/search" class="btn btn-primary btn-lg">Start shopping</a></shop-message>
    } @else if (data.failed()) {
      <shop-message title="The checkout did not load" text="Nothing was bought. Check your connection and try again."><button type="button" class="btn btn-primary btn-lg" (click)="data.load()">Try again</button></shop-message>
    } @else if (data.priced(); as c) {
      <div class="page">
        <h1>Where should it go?</h1>
        <form class="two-col" [formGroup]="form" (ngSubmit)="place()" novalidate>
          <div class="fields">
            @for (f of fields; track f.key) {
              <div class="form-group" [class.wide]="f.wide">
                <label class="form-label" [for]="f.key">{{ f.label }}@if (f.error) {<span class="required" aria-hidden="true">*</span>}</label>
                <input class="form-control" [id]="f.key" [formControlName]="f.key" [type]="f.type ?? 'text'" [attr.autocomplete]="f.auto" [attr.maxlength]="f.max" [class.is-invalid]="wrong(f.key)" [attr.aria-invalid]="wrong(f.key)" [attr.aria-describedby]="wrong(f.key) ? f.key + '-error' : null" />
                @if (wrong(f.key)) { <span class="form-error" [id]="f.key + '-error'">{{ f.error }}</span> }
              </div>
            }
            <div class="form-group wide">
              <label class="form-label" for="countryCode">Country</label>
              <select class="form-control form-select" id="countryCode" formControlName="countryCode" autocomplete="country">
                @for (country of countries; track country.code) { <option [value]="country.code">{{ country.name }}</option> }
              </select>
            </div>
          </div>
          <aside class="sum">
            <h2>Your order</h2>
            <ul class="lines">
              @for (parcel of c.parcels; track $index) {
                @for (line of parcel.lines; track line.key) {
                  <li><shop-picture [image]="line.product.imageReferences[0]" /><span>{{ line.product.name }}@if (line.sizeCode) {, {{ size(line.sizeCode) }}}@if (line.quantity > 1) { × {{ line.quantity }} }</span><span class="price">{{ line.amount | currency: line.product.currencyCode }}</span></li>
                }
              }
            </ul>
            @for (t of c.totals; track t.currencyCode) { <p class="total"><span>Pay on delivery</span><span class="price">{{ t.amount | currency: t.currencyCode }}</span></p> }
            @if (error()) { <div class="notice notice-danger" role="alert">{{ error() }}</div> }
            @if (data.ready()) {
              <button type="submit" class="btn btn-primary btn-lg place" [class.busy]="placing()" [disabled]="placing()">{{ placing() ? 'Placing your order' : 'Place order' }}</button>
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
      .fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); }
      .wide { grid-column: 1 / -1; }
      .required { color: var(--color-danger); margin-left: 2px; }
      .form-error { animation: tell 360ms var(--swift); }
      @keyframes tell { from { opacity: 0; transform: translateX(-10px); } }
      .sum { position: sticky; top: calc(var(--header) + 24px); display: flex; flex-direction: column; gap: var(--space-3); padding: var(--space-6); background: var(--bg-inset); }
      .sum li { display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; align-items: center; gap: var(--space-3); padding: var(--space-2) 0; }
      .total { display: flex; align-items: baseline; justify-content: space-between; max-width: none; padding-top: var(--space-4); border-top: 1px solid var(--border-default); }
      .total .price { font: 400 1.75rem/1.1 var(--font-display); }
      /* While the order is on its way, the button fills like a ribbon being pulled. */
      .place.busy { opacity: 1; background: var(--color-primary-active); color: var(--on-primary); }
      .place.busy::before { background: var(--color-primary); transform: translateX(-100%); animation: pull 1.3s var(--drape) infinite; }
      @keyframes pull { 50% { transform: none; } 100% { transform: translateX(100%); } }
      @media (max-width: 1000px) { .sum { position: static; } }
      @media (max-width: 480px) { .fields > * { grid-column: 1 / -1; } .sum { padding: var(--space-5); } }
    `,
  ],
})
export class CheckoutPage {
  private readonly shop = inject(ShopService);
  private readonly router = inject(Router);
  readonly cart = inject(CartService);
  readonly data = inject(CartProducts);
  readonly countries = COUNTRIES;
  readonly size = sizeName;
  readonly placing = signal(false);
  readonly error = signal('');

  readonly fields = [
    { key: 'recipientName', label: 'Full name', auto: 'name', max: 150, wide: true, error: 'Enter the name of the person receiving it' },
    { key: 'line1', label: 'Street and number', auto: 'address-line1', max: 200, wide: true, error: 'Enter the street and number' },
    { key: 'line2', label: 'Apartment, floor or company', auto: 'address-line2', max: 200, wide: true, error: '' },
    { key: 'postalCode', label: 'Postal code', auto: 'postal-code', max: 20, wide: false, error: 'Enter the postal code' },
    { key: 'city', label: 'City', auto: 'address-level2', max: 100, wide: false, error: 'Enter the city' },
    { key: 'state', label: 'State or region', auto: 'address-level1', max: 100, wide: false, error: '' },
    { key: 'phone', label: 'Phone', auto: 'tel', type: 'tel', max: 40, wide: false, error: 'Enter a phone number for the delivery' },
  ];
  readonly form = inject(FormBuilder).nonNullable.group({
    recipientName: text(150), line1: text(200), line2: '', postalCode: text(20), city: text(100), state: '', phone: text(40), countryCode: homeCountry(),
  });

  /** True after an attempt that got no clear answer. */
  private unsure = false;

  constructor() {
    // Most people send things to the same place as last time.
    this.shop.orders(0, 1).subscribe({
      next: ({ items }) => {
        if (items[0] && this.form.pristine) this.form.patchValue({ ...items[0].address, line2: items[0].address.line2 ?? '', state: items[0].address.state ?? '' });
      },
      error: () => undefined, // Typing the address works just as well.
    });
  }

  wrong(key: string): boolean {
    const field = this.form.get(key)!;
    return field.invalid && field.touched;
  }

  place(): void {
    if (this.placing()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      setTimeout(() => document.querySelector<HTMLElement>('.is-invalid')?.focus());
      return;
    }
    this.placing.set(true);
    this.error.set('');
    this.send();
  }

  private send(): void {
    const { line2, state, ...rest } = this.form.getRawValue();
    const address: Address = { ...rest, line2: line2.trim() || null, state: state.trim() || null };
    const lines = this.data.priced()!.parcels.flatMap((p) => p.lines).map((l) => ({ productReferenceId: l.product.referenceId, sizeCode: l.sizeCode, quantity: l.quantity, expectedPrice: l.product.price }));
    this.shop.checkout(this.cart.purchaseId(), address, lines).subscribe({
      next: (orders) => {
        this.cart.clear();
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
