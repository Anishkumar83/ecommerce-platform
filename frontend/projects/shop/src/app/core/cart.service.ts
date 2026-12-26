import { computed, effect, Injectable, signal } from '@angular/core';
import { Product } from './models';

export interface CartItem { referenceId: string; quantity: number }
interface Cart { items: CartItem[]; purchaseId: string }

const KEY = 'shop.cart';
const MAX_PRODUCTS = 50;

/** What somebody wants to buy, kept in this browser. Prices are never stored: they are asked for when shown. */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly cart = signal<Cart>(read());

  readonly items = computed(() => this.cart().items);
  readonly count = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));
  /** Belongs to exactly this cart, so sending the same cart twice cannot buy it twice, even after a reload. */
  readonly purchaseId = computed(() => this.cart().purchaseId);

  constructor() {
    effect(() => localStorage.setItem(KEY, JSON.stringify(this.cart())));
    // Another tab of the shop changed the cart.
    window.addEventListener('storage', (event) => {
      if (event.key === KEY) this.cart.set(read());
    });
  }

  quantityOf(referenceId: string): number {
    return this.items().find((item) => item.referenceId === referenceId)?.quantity ?? 0;
  }

  /** Returns false when nothing more can be added. */
  add(product: Product, quantity = 1): boolean {
    const now = this.quantityOf(product.referenceId);
    const wanted = Math.min(now + quantity, product.maxQuantity);
    if (wanted <= now || (!now && this.items().length >= MAX_PRODUCTS)) return false;
    this.set(product.referenceId, wanted);
    return true;
  }

  set(referenceId: string, quantity: number): void {
    const items = this.items();
    const known = items.some((item) => item.referenceId === referenceId);
    this.replace(known ? items.map((item) => (item.referenceId === referenceId ? { referenceId, quantity } : item)) : [...items, { referenceId, quantity }]);
  }

  remove(referenceId: string): void {
    this.replace(this.items().filter((item) => item.referenceId !== referenceId));
  }

  clear(): void {
    this.replace([]);
  }

  /** After a purchase that certainly failed, the next try is a new one. */
  startNewPurchase(): void {
    this.replace(this.items());
  }

  private replace(items: CartItem[]): void {
    this.cart.set({ items, purchaseId: newId() });
  }
}

function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function read(): Cart {
  try {
    const cart = JSON.parse(localStorage.getItem(KEY) ?? '') as Cart;
    const items = cart.items.filter((item) => item.referenceId && Number.isInteger(item.quantity) && item.quantity > 0);
    return { items, purchaseId: cart.purchaseId || newId() };
  } catch {
    return { items: [], purchaseId: newId() };
  }
}
