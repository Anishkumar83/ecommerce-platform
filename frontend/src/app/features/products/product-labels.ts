export const PRODUCT_STATUSES = [
  { value: 'ACTIVE', label: 'On sale', badge: 'ACTIVE' },
  { value: 'DRAFT', label: 'Draft', badge: 'DRAFT' },
  { value: 'ARCHIVED', label: 'Archived', badge: 'INACTIVE' },
];

export const STOCK_STATES = [
  { value: 'IN', label: 'In stock', badge: 'ACTIVE' },
  { value: 'LOW', label: 'Running low', badge: 'WARNING' },
  { value: 'OUT', label: 'Out of stock', badge: 'FAILED' },
];

/** `sign` says whether the reason adds units, removes them, or can do either. */
export const STOCK_REASONS: { value: string; label: string; sign: 1 | -1 | 0 }[] = [
  { value: 'RECEIVED', label: 'Delivery received', sign: 1 },
  { value: 'RETURNED', label: 'Returned by a customer', sign: 1 },
  { value: 'SOLD', label: 'Sold elsewhere', sign: -1 },
  { value: 'DAMAGED', label: 'Damaged or lost', sign: -1 },
  { value: 'CORRECTION', label: 'Counted again', sign: 0 },
];

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR'];

export const productStatus = (code: string) => PRODUCT_STATUSES.find((s) => s.value === code) ?? PRODUCT_STATUSES[1];
export const stockState = (code: string) => STOCK_STATES.find((s) => s.value === code) ?? STOCK_STATES[0];
/** Written by the shop. Nobody picks these by hand. */
const SHOP_REASONS: Record<string, string> = { SOLD: 'Sold', CANCELLED: 'Order cancelled' };

export const reasonLabel = (code: string) => SHOP_REASONS[code] ?? STOCK_REASONS.find((r) => r.value === code)?.label ?? code;
