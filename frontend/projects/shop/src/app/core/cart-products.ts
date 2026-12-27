import { computed, inject, Injectable, signal } from '@angular/core';
import { CartService } from './cart.service';
import { Product } from './models';
import { priceCart } from './priced-cart';
import { ShopService } from './shop.service';

/** The cart with today's names, prices and stock. Provided per page, so opening the page asks again. */
@Injectable()
export class CartProducts {
  private readonly shop = inject(ShopService);
  private readonly cart = inject(CartService);
  readonly products = signal<Product[] | null>(null);
  readonly failed = signal(false);
  readonly priced = computed(() => {
    const products = this.products();
    return products ? priceCart(this.cart.items(), products) : null;
  });
  readonly ready = computed(() => !!this.priced() && !this.priced()!.missing.length && !this.priced()!.short.length);

  constructor() {
    this.load();
  }

  load(): void {
    this.failed.set(false);
    if (!this.cart.items().length) {
      this.products.set([]);
      return;
    }
    this.shop.products([...new Set(this.cart.items().map((item) => item.referenceId))]).subscribe({
      next: (products) => this.products.set(products),
      error: () => this.failed.set(true),
    });
  }
}
