import { computed, effect, inject, Injectable, signal, untracked } from '@angular/core';
import { CartService } from './cart.service';
import { DeliveryService } from './delivery.service';
import { DeliveryAnswer, Product } from './models';
import { priceCart } from './priced-cart';
import { ShopService } from './shop.service';

/** The cart with today's names, prices and stock. Provided per page, so opening the page asks again. */
@Injectable()
export class CartProducts {
  private readonly shop = inject(ShopService);
  private readonly cart = inject(CartService);
  private readonly delivery = inject(DeliveryService);
  readonly products = signal<Product[] | null>(null);
  readonly failed = signal(false);
  readonly priced = computed(() => {
    const products = this.products();
    return products ? priceCart(this.cart.items(), products) : null;
  });
  readonly ready = computed(() => !!this.priced() && !this.priced()!.missing.length && !this.priced()!.short.length);

  /** For the PIN code that is chosen right now. Null while that is not known. */
  readonly answer = signal<DeliveryAnswer | null>(null);
  /** Products in the cart that do not go there. */
  readonly refused = computed(() => {
    const inCart = new Set(this.cart.items().map((item) => item.referenceId));
    return (this.answer()?.undeliverable ?? []).filter((id) => inCart.has(id));
  });

  constructor() {
    this.load();
    effect((onCleanup) => {
      const pincode = this.delivery.pincode();
      const ids = (this.products() ?? []).map((p) => p.referenceId);
      untracked(() => this.answer.set(null));
      if (!pincode || !ids.length) return;
      // Without an answer nothing is marked. The server checks once more when the order is placed.
      const asking = this.shop.delivery(pincode, ids).subscribe({ next: (answer) => this.answer.set(answer), error: () => undefined });
      onCleanup(() => asking.unsubscribe());
    });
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

  /** Takes everything out of the bag that does not go to the chosen PIN code. */
  dropRefused(): void {
    const refused = this.refused();
    this.cart.items().filter((item) => refused.includes(item.referenceId)).forEach((item) => this.cart.remove(item.referenceId, item.sizeCode));
  }
}
