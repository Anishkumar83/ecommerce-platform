import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { CartService } from '../core/cart.service';
import { CheckoutPage } from './checkout.page';

const PRODUCT = { referenceId: 'A', name: 'Lamp', price: 10, currencyCode: 'USD', sellerPartyReferenceId: 'S', sellerName: 'Shop', inStock: true, maxQuantity: 5, imageReferences: [] };

describe('CheckoutPage', () => {
  function open() {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [CheckoutPage], providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    const cart = TestBed.inject(CartService);
    cart.set('A', 2);
    const http = TestBed.inject(HttpTestingController);
    const page = TestBed.createComponent(CheckoutPage).componentInstance;
    http.expectOne('/api/v1/shop/products/list').flush({ data: [PRODUCT] });
    http.expectOne('/api/v1/order/mine').flush({ data: { items: [], totalPages: 0 } });
    const press = () => {
      page.place();
      return http.expectOne('/api/v1/order/checkout');
    };
    return { cart, http, page, press };
  }
  const address = { recipientName: 'Ann', line1: '1 Road', postalCode: '1000', city: 'Town', phone: '555' };

  it('sends nothing until the address is complete', () => {
    const { http, page } = open();
    page.place();
    http.expectNone('/api/v1/order/checkout');
    expect(page.wrong('line1')).toBe(true);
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
