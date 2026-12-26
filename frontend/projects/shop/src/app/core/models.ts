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
}

export interface Category { referenceId: string; name: string; count: number }
export type Sort = 'NEWEST' | 'PRICE_LOW' | 'PRICE_HIGH';
export interface ProductSearch { query?: string; categoryReferenceId?: string; inStockOnly?: boolean; sort?: Sort; page?: number; size?: number }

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
export interface OrderLine { productReferenceId: string; productName: string; imageReferenceId: string | null; unitPrice: number; quantity: number }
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
