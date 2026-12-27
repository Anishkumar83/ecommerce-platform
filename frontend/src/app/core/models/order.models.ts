export type OrderStatus = 'PLACED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface OrderLine {
  productReferenceId: string;
  productName: string;
  sku: string;
  imageReferenceId: string | null;
  unitPrice: number;
  quantity: number;
  sizeCode?: string | null;
}

export interface OrderEvent {
  statusCode: OrderStatus;
  note: string | null;
  createdAt: string;
  createdBy: string;
}

export interface OrderAddress {
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  countryCode: string;
}

export interface Order {
  referenceId: string;
  customerLogin: string;
  sellerPartyReferenceId: string;
  sellerName: string;
  currencyCode: string;
  totalAmount: number;
  statusCode: OrderStatus;
  /** Where the order can go from here. */
  nextStatuses: OrderStatus[];
  address: OrderAddress;
  trackingNumber: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  lines: OrderLine[];
  events: OrderEvent[];
}

export interface OrderSearchRequest {
  query?: string;
  statusCode?: string;
  page: number;
  size: number;
}

export interface OrderStats {
  byStatus: Partial<Record<OrderStatus, number>>;
  daily: { day: string; orders: number }[];
  sales: { currencyCode: string; amount: number }[];
  topProducts: { productReferenceId: string; name: string; units: number }[];
}
