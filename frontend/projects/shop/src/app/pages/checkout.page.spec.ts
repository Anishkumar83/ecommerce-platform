import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CartService } from '../core/cart.service';
import { CheckoutPage } from './checkout.page';

const PRODUCT = { referenceId: 'A', name: 'Lamp', price: 10, currencyCode: 'INR', sellerPartyReferenceId: 'S', sellerName: 'Shop', inStock: true, maxQuantity: 5, imageReferences: [] };

describe('CheckoutPage', () => {
  function open(book: object[] | null = []) {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [CheckoutPage], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const cart = TestBed.inject(CartService);
    cart.set('A', 2);
    const http = TestBed.inject(HttpTestingController);
    const page = TestBed.createComponent(CheckoutPage).componentInstance;
    http.expectOne('/api/v1/shop/products/list').flush({ data: [PRODUCT] });
    const list = http.expectOne('/api/v1/order/mine/address/list');
    if (book) list.flush({ data: book });
    else list.flush({}, { status: 503, statusText: 'Unavailable' });
    const press = () => {
      page.place();
      return http.expectOne('/api/v1/order/checkout');
    };
    return { cart, http, page, press };
  }
  const address = { recipientName: 'Ann', line1: '1 Road', postalCode: '560034', city: 'Bengaluru', state: 'Karnataka', phone: '98765 43210' };

  it('sends nothing until the address is complete', () => {
    const { http, page } = open();
    page.place();
    http.expectNone('/api/v1/order/checkout');
    expect(page.form.controls.line1.touched).toBe(true);
  });

  it('repeats the same purchase when the answer was lost', () => {
    const { page, press, cart } = open();
    page.form.patchValue(address);
    const first = press();
    first.error(new ProgressEvent('error'));
    const second = press();
    expect(second.request.body.requestId).toBe(first.request.body.requestId);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    second.flush({ data: [{ referenceId: 'O1' }] });
    expect(cart.count()).toBe(0);
  });

  it('buys afresh when the lost attempt turns out to have failed', () => {
    const { http, page, press } = open();
    page.form.patchValue(address);
    const first = press();
    first.flush({}, { status: 502, statusText: 'Bad gateway' });
    press().flush({ message: 'It did not go through' }, { status: 409, statusText: 'Conflict' });
    const third = http.expectOne('/api/v1/order/checkout');
    expect(third.request.body.requestId).not.toBe(first.request.body.requestId);
  });

  it('shows why an order was refused and loads the cart again', () => {
    const { http, page, press } = open();
    page.form.patchValue(address);
    press().flush({ message: 'There are not enough units of Lamp left.' }, { status: 409, statusText: 'Conflict' });
    expect(page.error()).toContain('not enough units');
    http.expectOne('/api/v1/shop/products/list');
  });

  const saved = { referenceId: 'ADR1', version: 1, preferred: true, address: { recipientName: 'Ann', line1: '9 Elm', line2: null, postalCode: '600001', city: 'Chennai', state: 'Tamil Nadu', phone: '9876543210', countryCode: 'IN' } };

  it('sends it to the preferred saved address, and does not save that again', () => {
    const { http, press } = open([saved]);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const order = press();
    expect(order.request.body.address).toEqual(saved.address);
    order.flush({ data: [{ referenceId: 'O1' }] });
    http.expectNone('/api/v1/order/mine/address/save');
  });

  it('does not order what cannot be delivered to the chosen address', () => {
    const { http, page, cart } = open([saved]);
    TestBed.tick();
    const check = http.expectOne('/api/v1/shop/delivery');
    expect(check.request.body).toEqual({ pincode: '600001', productReferenceIds: ['A'] });
    check.flush({ data: { pincode: '600001', city: 'Chennai', state: 'Tamil Nadu', undeliverable: ['A'] } });
    expect(page.stuck()).toEqual(['A']);
    page.place();
    http.expectNone('/api/v1/order/checkout');
    page.data.dropRefused();
    expect(cart.count()).toBe(0);
  });

  it('keeps a typed address once the order is placed, unless the customer says no', () => {
    const { http, page, press } = open([saved]);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    page.chosen.set(null);
    page.form.patchValue(address);
    const order = press();
    http.expectNone('/api/v1/order/mine/address/save');
    order.flush({ data: [{ referenceId: 'O1' }] });
    expect(http.expectOne('/api/v1/order/mine/address/save').request.body.address.line1).toBe('1 Road');
  });

  it('starts with the last order when the address book is not there', () => {
    const { http, page } = open(null);
    http.expectOne('/api/v1/order/mine').flush({ data: { items: [{ address: saved.address }], totalPages: 1 } });
    expect(page.form.value.line1).toBe('9 Elm');
    expect(page.canKeep()).toBe(false);
  });

  it('sends the size along', () => {
    const { http, page, cart, press } = open();
    cart.clear();
    cart.set('A', 1, 'M');
    page.data.load();
    http.expectOne('/api/v1/shop/products/list').flush({ data: [{ ...PRODUCT, sizes: [{ sizeCode: 'M', inStock: true, onlyLeft: null, maxQuantity: 5 }] }] });
    page.form.patchValue(address);
    expect(press().request.body.lines).toEqual([{ productReferenceId: 'A', sizeCode: 'M', quantity: 1, expectedPrice: 10 }]);
  });
});
