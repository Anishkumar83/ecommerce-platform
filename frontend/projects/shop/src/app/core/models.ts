export interface ApiResponse<T> { data: T; message: string }
export interface Page<T> { items: T[]; page: number; totalElements: number; totalPages: number }

export interface Product {
  referenceId: string;
  name: string;
  description: string | null;
  price: number;
  currencyCode: string;
  categoryReferenceId: string;
  categoryName: string;
  sellerPartyReferenceId: string;
  sellerName: string;
  inStock: boolean;
  /** Units left when it is running low, otherwise null. */
  onlyLeft: number | null;
  maxQuantity: number;
  imageReferences: string[];
  /** Null at the top. Missing until the server knows subcategories, like `details`. */
  parentCategoryReferenceId?: string | null;
  parentCategoryName?: string | null;
  details?: ProductDetail[];
  /** Null when it does not matter, as for a lamp. */
  audienceCode?: Audience | null;
  /** Smallest first. Without any, the product comes as it is. */
  sizes?: ProductSize[];
}
export type Audience = 'WOMEN' | 'MEN' | 'UNISEX';
export interface ProductSize { sizeCode: string; inStock: boolean; onlyLeft: number | null; maxQuantity: number }
export const AUDIENCES: Record<Audience, string> = { WOMEN: 'Women', MEN: 'Men', UNISEX: 'Women and men' };
export const sizeName = (code: string) => (code === 'ONE' ? 'One size' : code);
export interface ProductDetail { attributeReferenceId: string; name: string; options: { referenceId: string; name: string; colorHex: string | null }[] }

/** Two levels at most. The count of a parent includes its children. */
export interface Category { referenceId: string; name: string; count: number; children: Category[]; audienceCode?: 'WOMEN' | 'MEN' | null; related?: Related[] }
/** Another main category with something for the same people, such as shoes for men. */
export interface Related { referenceId: string; name: string; count: number }
export type Sort = 'NEWEST' | 'PRICE_LOW' | 'PRICE_HIGH';
export interface ProductFilter { query?: string; categoryReferenceId?: string; inStockOnly?: boolean; optionReferenceIds?: string[]; minPrice?: number; maxPrice?: number }
export interface ProductSearch extends ProductFilter { sort?: Sort; page?: number; size?: number }

export interface FacetOption { referenceId: string; name: string; colorHex: string | null; count: number }
export interface Facet { referenceId: string; name: string; options: FacetOption[] }
/** What can be chosen, and how many products each choice gives. Prices are null when there are several currencies. */
export interface Facets { minPrice: number | null; maxPrice: number | null; currencyCode: string | null; attributes: Facet[] }

export interface Address {
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  countryCode: string;
}

export type OrderStatus = 'PLACED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export interface OrderLine { productReferenceId: string; productName: string; imageReferenceId: string | null; unitPrice: number; quantity: number; sizeCode?: string | null }
export interface OrderEvent { statusCode: OrderStatus; note: string | null; createdAt: string }
export interface Order {
  referenceId: string;
  sellerName: string;
  currencyCode: string;
  totalAmount: number;
  statusCode: OrderStatus;
  address: Address;
  trackingNumber: string | null;
  createdAt: string;
  lines: OrderLine[];
  events: OrderEvent[];
}

export const STATUS_WORDS: Record<OrderStatus, string> = {
  PLACED: 'Order received', PACKED: 'Packed', SHIPPED: 'On its way', DELIVERED: 'Delivered', CANCELLED: 'Cancelled',
};

export const imageUrl = (reference: string) => `/api/v1/shop/images/${encodeURIComponent(reference)}`;

export const problem = (err: any, fallback: string): string => (err?.status && err.status < 500 && err.error?.message) || fallback;
