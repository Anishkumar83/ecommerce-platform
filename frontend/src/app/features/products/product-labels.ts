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

export const AUDIENCES = [
  { referenceId: 'WOMEN', name: 'Women' },
  { referenceId: 'MEN', name: 'Men' },
  { referenceId: 'UNISEX', name: 'Unisex' },
];
export const audienceLabel = (code: string) => AUDIENCES.find((a) => a.referenceId === code)?.name ?? code;

export const sizeLabel = (code: string) => (code === 'ONE' ? 'One size' : code);
export const sizeChips = (codes: string[]) => codes.map((code) => ({ referenceId: code, name: sizeLabel(code) }));

/** What a category can say about its products. An empty value follows the main category. */
export const CATEGORY_AUDIENCES = [
  { value: 'NONE', label: 'It does not matter' },
  { value: 'WOMEN', label: 'All for women' },
  { value: 'MEN', label: 'All for men' },
  { value: 'CHOOSE', label: 'The seller says it for each product' },
];
export const SIZE_SCALES = [
  { value: 'NONE', label: 'No sizes' },
  { value: 'CLOTHES', label: 'Clothes, XS to XXL' },
  { value: 'WAIST', label: 'Trousers, waist 28 to 40' },
  { value: 'SHOES', label: 'Shoes, EU 36 to 46' },
];
