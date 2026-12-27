import { computed, effect, Injectable, signal } from '@angular/core';
import { Product } from './models';

/** One product in one size. Products without sizes leave the size out. */
export interface CartItem { referenceId: string; sizeCode?: string; quantity: number }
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

  quantityOf(referenceId: string, sizeCode?: string): number {
    return this.items().find((item) => same(item, referenceId, sizeCode))?.quantity ?? 0;
  }

  /** All sizes of a product together. */
  totalOf(referenceId: string): number {
    return this.items().reduce((sum, item) => sum + (item.referenceId === referenceId ? item.quantity : 0), 0);
  }

  /** Returns false when nothing more can be added, or a size is missing. */
  add(product: Product, quantity = 1, sizeCode?: string): boolean {
    const now = this.quantityOf(product.referenceId, sizeCode);
    const wanted = Math.min(now + quantity, limitOf(product, sizeCode));
    if (wanted <= now || (!now && this.items().length >= MAX_PRODUCTS)) return false;
    this.set(product.referenceId, wanted, sizeCode);
    return true;
  }

  set(referenceId: string, quantity: number, sizeCode?: string): void {
    const items = this.items();
    const wanted: CartItem = sizeCode ? { referenceId, sizeCode, quantity } : { referenceId, quantity };
    const known = items.some((item) => same(item, referenceId, sizeCode));
    this.replace(known ? items.map((item) => (same(item, referenceId, sizeCode) ? wanted : item)) : [...items, wanted]);
  }

  remove(referenceId: string, sizeCode?: string): void {
    this.replace(this.items().filter((item) => !same(item, referenceId, sizeCode)));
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

const same = (item: CartItem, referenceId: string, sizeCode?: string) => item.referenceId === referenceId && item.sizeCode === sizeCode;

/** Most units one order can take. Nothing, when the size is missing or gone. */
export function limitOf(product: Product, sizeCode?: string): number {
  if (product.sizes?.length) return product.sizes.find((s) => s.sizeCode === sizeCode)?.maxQuantity ?? 0;
  return sizeCode ? 0 : product.maxQuantity;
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
