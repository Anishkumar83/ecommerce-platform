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

  it('counts every size on its own', () => {
    const cart = TestBed.inject(CartService);
    const size = (sizeCode: string, maxQuantity: number) => ({ sizeCode, maxQuantity, inStock: maxQuantity > 0, onlyLeft: null });
    const shirt = product('SHIRT', { sizes: [size('S', 0), size('M', 2), size('L', 9)] });
    expect(cart.add(shirt)).toBe(false); // No size chosen.
    expect(cart.add(shirt, 1, 'S')).toBe(false);
    cart.add(shirt, 5, 'M');
    cart.add(shirt, 1, 'L');
    expect([cart.quantityOf('SHIRT', 'M'), cart.quantityOf('SHIRT', 'L'), cart.totalOf('SHIRT')]).toEqual([2, 1, 3]);
    cart.remove('SHIRT', 'M');
    expect(cart.items()).toEqual([{ referenceId: 'SHIRT', sizeCode: 'L', quantity: 1 }]);
  });

  it('stops the checkout for a size that is gone, or was never chosen', () => {
    const sizes = [{ sizeCode: 'M', maxQuantity: 1, inStock: true, onlyLeft: 1 }];
    const cart = priceCart(
      [{ referenceId: 'A', sizeCode: 'M', quantity: 1 }, { referenceId: 'A', sizeCode: 'L', quantity: 1 }, { referenceId: 'A', quantity: 1 }],
      [product('A', { sizes })],
    );
    expect(cart.short.map((l) => l.sizeCode)).toEqual(['L', undefined]);
  });
});
