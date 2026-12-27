export type OrderStatus = 'PLACED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface OrderLine {
  productReferenceId: string;
  productName: string;
  sku: string;
  imageReferenceId: string | null;
  unitPrice: number;
  quantity: number;
  sizeCode?: string | null;
  returnable?: number;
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
  /** Replaces something that was sent back, so there is nothing to collect. */
  exchange?: boolean;
  returns?: ReturnRequest[];
  /** Only staff get it. */
  customerUserReferenceId?: string | null;
}

export type ReturnStatus = 'REQUESTED' | 'APPROVED' | 'RECEIVED' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';

export interface ReturnRequest {
  referenceId: string;
  orderReferenceId: string;
  customerName: string;
  sellerName: string;
  currencyCode: string;
  kindCode: 'RETURN' | 'EXCHANGE';
  reasonCode: string;
  note: string | null;
  statusCode: ReturnStatus;
  nextStatuses: ReturnStatus[];
  refundAmount: number;
  replacementOrderReferenceId: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  lines: (Omit<OrderLine, 'returnable'> & { newSizeCode: string | null })[];
  events: { statusCode: ReturnStatus; note: string | null; createdAt: string; createdBy: string }[];
}

/** What the orders say about a customer. */
export interface CustomerSummary {
  userReferenceId: string;
  login: string;
  /** As on the latest order, like the address. */
  name: string;
  address: OrderAddress;
  orders: number;
  cancelled: number;
  returns: number;
  spent: { currencyCode: string; amount: number }[];
  firstOrderAt: string;
  lastOrderAt: string;
}

export interface OrderSearchRequest {
  query?: string;
  statusCode?: string;
  customerUserReferenceId?: string;
  page: number;
  size: number;
}

export interface OrderStats {
  byStatus: Partial<Record<OrderStatus, number>>;
  daily: { day: string; orders: number }[];
  sales: { currencyCode: string; amount: number }[];
  topProducts: { productReferenceId: string; name: string; units: number }[];
  returnsWaiting?: number;
}
