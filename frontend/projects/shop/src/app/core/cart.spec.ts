import { TestBed } from '@angular/core/testing';
import { CartService } from './cart.service';
import { Product } from './models';
import { priceCart } from './priced-cart';

const product = (referenceId: string, over: Partial<Product> = {}) =>
  ({ referenceId, name: referenceId, price: 10, currencyCode: 'USD', sellerPartyReferenceId: 'S1', sellerName: 'One', inStock: true, maxQuantity: 5, imageReferences: [], ...over }) as unknown as Product;

describe('cart', () => {
  beforeEach(() => localStorage.clear());

  it('never holds more than can be ordered', () => {
    const cart = TestBed.inject(CartService);
    expect(cart.add(product('A'), 3)).toBe(true);
    expect(cart.add(product('A'), 9)).toBe(true);
    expect(cart.quantityOf('A')).toBe(5);
    expect(cart.add(product('A'))).toBe(false);
  });

  it('keeps the purchase id after a reload, and changes it with the cart', () => {
    const cart = TestBed.inject(CartService);
    cart.add(product('A'));
    TestBed.tick();
    const id = cart.purchaseId();
    TestBed.resetTestingModule();
    const reloaded = TestBed.inject(CartService);
    expect(reloaded.purchaseId()).toBe(id);
    expect(reloaded.count()).toBe(1);
    reloaded.set('A', 2);
    expect(reloaded.purchaseId()).not.toBe(id);
  });

  it('survives broken storage', () => {
    localStorage.setItem('shop.cart', '{nonsense');
    expect(TestBed.inject(CartService).count()).toBe(0);
  });

  it('splits by seller, adds exactly, and never mixes currencies', () => {
    const cart = priceCart(
      [{ referenceId: 'A', quantity: 3 }, { referenceId: 'B', quantity: 1 }, { referenceId: 'C', quantity: 9 }, { referenceId: 'X', quantity: 1 }],
      [product('A', { price: 0.1 }), product('B', { price: 0.2 }), product('C', { sellerPartyReferenceId: 'S2', currencyCode: 'EUR' })],
    );
    expect(cart.parcels.length).toBe(2);
    expect(cart.totals).toEqual([{ currencyCode: 'USD', amount: 0.5 }, { currencyCode: 'EUR', amount: 90 }]);
    expect(cart.missing).toEqual(['X']);
    expect(cart.short.map((l) => l.product.referenceId)).toEqual(['C']);
  });
});
