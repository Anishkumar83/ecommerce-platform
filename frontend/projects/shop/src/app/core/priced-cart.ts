import { CartItem } from './cart.service';
import { Product } from './models';

export interface PricedLine { product: Product; quantity: number; amount: number }
export interface PricedCart {
  /** One parcel per seller: each becomes an order of its own. */
  parcels: { sellerName: string; lines: PricedLine[] }[];
  /** Sellers may use different currencies, which cannot be added up. */
  totals: { currencyCode: string; amount: number }[];
  /** In the cart, but no longer for sale. */
  missing: string[];
  /** Fewer can be ordered than are in the cart. */
  short: PricedLine[];
}

export function priceCart(items: CartItem[], products: Product[]): PricedCart {
  const known = new Map(products.map((p) => [p.referenceId, p]));
  const parcels = new Map<string, PricedCart['parcels'][number]>();
  const cents = new Map<string, number>();
  const cart: PricedCart = { parcels: [], totals: [], missing: [], short: [] };
  for (const { referenceId, quantity } of items) {
    const product = known.get(referenceId);
    if (!product) {
      cart.missing.push(referenceId);
      continue;
    }
    const inCents = Math.round(product.price * 100) * quantity;
    const line = { product, quantity, amount: inCents / 100 };
    if (quantity > product.maxQuantity) cart.short.push(line);
    const key = `${product.sellerPartyReferenceId}|${product.currencyCode}`;
    if (!parcels.has(key)) parcels.set(key, { sellerName: product.sellerName, lines: [] });
    parcels.get(key)!.lines.push(line);
    cents.set(product.currencyCode, (cents.get(product.currencyCode) ?? 0) + inCents);
  }
  cart.parcels = [...parcels.values()];
  cart.totals = [...cents].map(([currencyCode, amount]) => ({ currencyCode, amount: amount / 100 }));
  return cart;
}
