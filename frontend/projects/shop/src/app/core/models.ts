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
  /** What it costs without the deal. Null when there is none, like the time it ends. */
  ordinaryPrice?: number | null;
  dealEndsAt?: string | null;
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
export type Sort = 'NEWEST' | 'TRENDING' | 'PRICE_LOW' | 'PRICE_HIGH';
export interface ProductFilter { query?: string; categoryReferenceId?: string; inStockOnly?: boolean; optionReferenceIds?: string[]; minPrice?: number; maxPrice?: number; dealsOnly?: boolean }
export interface ProductSearch extends ProductFilter { sort?: Sort; page?: number; size?: number }

export interface FacetOption { referenceId: string; name: string; colorHex: string | null; count: number }
export interface Facet { referenceId: string; name: string; options: FacetOption[] }
/** What can be chosen, and how many products each choice gives. Prices are null when there are several currencies. */
export interface Facets { minPrice: number | null; maxPrice: number | null; currencyCode: string | null; attributes: Facet[] }

export type Side = 'LEFT' | 'CENTER' | 'RIGHT';
export interface BannerCard {
  imageReferenceId: string;
  alt?: string;
  headline?: string;
  text?: string;
  button?: string;
  align?: Side;
  ink?: 'LIGHT' | 'DARK';
  /** The side of the picture that stays visible on narrow screens. */
  focus?: Side;
  linkType?: 'CATEGORY' | 'OPTION' | 'PRODUCT' | 'SEARCH' | 'DEALS';
  linkTarget?: string;
}
export type SectionKind = 'BANNERS' | 'TILES' | 'PRODUCTS' | 'CATEGORIES' | 'STORIES' | 'PROMISES' | 'COLOURS' | 'GLANCE';
/** One part of the front page, as staff have set it up. */
export interface HomeSection {
  referenceId: string;
  kindCode: SectionKind;
  title: string | null;
  subtitle: string | null;
  content: {
    width?: 'FULL' | 'PAGE'; height?: number; perView?: number; autoplay?: boolean; seconds?: number; effect?: 'SLIDE' | 'FADE';
    source?: 'NEWEST' | 'TRENDING' | 'DEALS' | 'CATEGORY' | 'OPTION' | 'PICKED'; categoryReferenceId?: string; optionReferenceId?: string;
    layout?: 'RAIL' | 'GRID'; categoryReferenceIds?: string[]; cards?: BannerCard[];
  };
  products: Product[] | null;
}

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

export interface Place { pincode: string; city: string; state: string; areas: string[] }
/** `undeliverable` names the products that do not go to this PIN code. */
export interface DeliveryAnswer { pincode: string; city: string; state: string; undeliverable: string[] }

/** One entry of the customer's address book. Checkout starts with the preferred one. */
export interface SavedAddress { referenceId: string; version: number; preferred: boolean; address: Address }

export type OrderStatus = 'PLACED' | 'PACKED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export interface OrderLine { productReferenceId: string; productName: string; imageReferenceId: string | null; unitPrice: number; quantity: number; sizeCode?: string | null; /** Units that are not part of a return yet. */ returnable?: number }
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
  /** Replaces something that was sent back, so there is nothing to pay. */
  exchange?: boolean;
  returnableUntil?: string | null;
  returns?: Return[];
}

export type ReturnStatus = 'REQUESTED' | 'APPROVED' | 'RECEIVED' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';
export interface Return {
  referenceId: string;
  kindCode: 'RETURN' | 'EXCHANGE';
  statusCode: ReturnStatus;
  refundAmount: number;
  replacementOrderReferenceId: string | null;
  createdAt: string;
  lines: { productReferenceId: string; productName: string; quantity: number; sizeCode: string | null; newSizeCode: string | null }[];
  events: { statusCode: ReturnStatus; note: string | null; createdAt: string }[];
}
export interface NewReturn {
  orderReferenceId: string;
  kindCode: 'RETURN' | 'EXCHANGE';
  reasonCode: string;
  note: string | null;
  lines: { productReferenceId: string; sizeCode: string | null; quantity: number; newSizeCode?: string }[];
}
export const RETURN_REASONS: [string, string][] = [
  ['TOO_SMALL', 'Too small'], ['TOO_BIG', 'Too big'], ['NOT_AS_SHOWN', 'Looks different from the pictures'], ['DAMAGED', 'It arrived damaged'], ['CHANGED_MIND', 'I changed my mind'], ['OTHER', 'Something else'],
];

export const STATUS_WORDS: Record<OrderStatus, string> = {
  PLACED: 'Order received', PACKED: 'Packed', SHIPPED: 'On its way', DELIVERED: 'Delivered', CANCELLED: 'Cancelled',
};

export const imageUrl = (reference: string) => `/api/v1/shop/images/${encodeURIComponent(reference)}`;

export const problem = (err: any, fallback: string): string => (err?.status && err.status < 500 && err.error?.message) || fallback;
