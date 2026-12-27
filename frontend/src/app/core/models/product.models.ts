export type ProductStatus = 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
export type StockState = 'IN' | 'LOW' | 'OUT';

export interface Product {
  referenceId: string;
  sellerPartyReferenceId: string;
  sellerName: string;
  categoryReferenceId: string;
  categoryName: string;
  sku: string;
  name: string;
  description: string | null;
  price: number;
  currencyCode: string;
  stockQuantity: number;
  lowStockThreshold: number;
  stockState: StockState;
  statusCode: ProductStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  updatedBy: string;
  /** Main picture first. */
  imageReferences: string[];
  /** Null at the top. Missing from a service that does not know subcategories yet. */
  parentCategoryReferenceId?: string | null;
  parentCategoryName?: string | null;
  details?: ProductDetail[];
  /** Null when it does not matter, as for a lamp. */
  audienceCode?: Audience | null;
  /** Smallest first. Empty for a product without sizes; otherwise their stock adds up to stockQuantity. */
  sizes?: { sizeCode: string; stockQuantity: number }[];
  /** What customers pay between the two times. Null without a deal. */
  dealPrice?: number | null;
  dealStartsAt?: string | null;
  dealEndsAt?: string | null;
}

export type Audience = 'WOMEN' | 'MEN' | 'UNISEX';

/** What a product says about one attribute, such as its fabric. */
export interface ProductDetail {
  attributeReferenceId: string;
  name: string;
  options: { referenceId: string; name: string; colorHex: string | null }[];
}

export interface AttributeOption {
  referenceId: string;
  name: string;
  colorHex: string | null;
  activeCode: string;
}

/** Staff see these as "details": Fabric, with the options Cotton and Linen. */
export interface Attribute {
  referenceId: string;
  name: string;
  /** Whether one product may have several of the options. */
  multiple: boolean;
  sortOrder: number;
  activeCode: string;
  version: number;
  options: AttributeOption[];
}

/** An attribute as a category asks for it. Only active ones, with active options. */
export interface CategoryAttribute {
  referenceId: string;
  name: string;
  multiple: boolean;
  required: boolean;
  inherited: boolean;
  options: AttributeOption[];
}

export interface AttributeLink {
  attributeReferenceId: string;
  required: boolean;
}

export interface SaveAttributeRequest {
  referenceId?: string;
  version?: number;
  name: string;
  multiple: boolean;
  sortOrder: number;
  activeCode: string;
  /** In display order. Existing options that are left out stay as they are. */
  options: { referenceId?: string; name: string; colorHex: string | null; activeCode: string }[];
}

export interface SaveProductRequest {
  referenceId?: string;
  version?: number;
  sellerPartyReferenceId: string;
  categoryReferenceId: string;
  sku: string;
  name: string;
  description: string;
  price: number;
  currencyCode: string;
  lowStockThreshold: number;
  /** Left out: the product keeps the options it has. */
  optionReferenceIds?: string[];
  /** Asked for where the category leaves it open. Left out: the product keeps what it has. */
  audienceCode?: Audience;
  /** Left out: the product keeps the sizes it has. */
  sizeCodes?: string[];
}

export interface ProductSearchRequest {
  query?: string;
  categoryReferenceId?: string;
  sellerPartyReferenceId?: string;
  statusCode?: string;
  stock?: string;
  page: number;
  size: number;
}

export interface ProductCategory {
  referenceId: string;
  name: string;
  description: string | null;
  sortOrder: number;
  activeCode: string;
  version: number;
  /** Its own products, without those of its subcategories. */
  productCount: number;
  /** Null at the top. Missing from a service that does not know subcategories yet. */
  parentReferenceId?: string | null;
  parentName?: string | null;
  childCount?: number;
  /** Its own, without those it inherits. */
  attributes?: AttributeLink[];
  /** Its own settings. Null: as in the main category. */
  audienceCode?: string | null;
  sizeScaleCode?: string | null;
  /** What goes for its products: WOMEN, MEN, CHOOSE, or null when it does not matter. */
  productAudience?: string | null;
  productSizes?: string[];
}

export interface SaveCategoryRequest {
  referenceId?: string;
  version?: number;
  name: string;
  description: string;
  sortOrder: number;
  activeCode: string;
  /** Null puts it at the top, so always send the one it has. */
  parentReferenceId: string | null;
  /** Left out: the category keeps the attributes it has. */
  attributes?: AttributeLink[];
  /** Empty: as in the main category. Left out: unchanged. */
  audienceCode?: string;
  sizeScaleCode?: string;
}

/** Where a seller delivers. `states` are left out when `allIndia`, otherwise the only ones. PIN codes of 2 to 5 digits stand for a whole area. */
export interface SellerDelivery {
  sellerPartyReferenceId: string;
  /** Null for a seller who has not chosen yet. */
  version: number | null;
  allIndia: boolean;
  states: string[];
  alsoPincodes: string[];
  neverPincodes: string[];
}

export interface ProductSeller {
  partyReferenceId: string;
  name: string;
  /** False while the seller has not finished onboarding or is suspended. */
  canPublish: boolean;
}

export interface StockMovement {
  referenceId: string;
  quantityChange: number;
  quantityAfter: number;
  reasonCode: string;
  note: string | null;
  createdAt: string;
  createdBy: string;
  sizeCode?: string | null;
}

export interface ProductStats {
  totalProducts: number;
  activeProducts: number;
  draftProducts: number;
  archivedProducts: number;
  lowStock: number;
  outOfStock: number;
  unitsInStock: number;
  byCategory: { referenceId: string; name: string; count: number }[];
  /** The last 30 days, oldest first. */
  dailyStock: { day: string; stockIn: number; stockOut: number }[];
}

export type SectionKind = 'BANNERS' | 'TILES' | 'PRODUCTS' | 'CATEGORIES' | 'STORIES' | 'PROMISES' | 'COLOURS' | 'GLANCE';
export type Side = 'LEFT' | 'CENTER' | 'RIGHT';
export type LinkType = 'CATEGORY' | 'OPTION' | 'PRODUCT' | 'SEARCH' | 'DEALS';

export interface BannerCard {
  imageReferenceId: string;
  alt?: string;
  headline?: string;
  text?: string;
  button?: string;
  align?: Side;
  ink?: 'LIGHT' | 'DARK';
  /** The side of the picture that stays visible on phones. */
  focus?: Side;
  linkType?: LinkType;
  linkTarget?: string;
}

/** Which of these matter depends on the kind of the section. */
export interface HomeContent {
  width?: 'FULL' | 'PAGE';
  height?: number;
  perView?: number;
  autoplay?: boolean;
  seconds?: number;
  effect?: 'SLIDE' | 'FADE';
  source?: 'NEWEST' | 'TRENDING' | 'DEALS' | 'CATEGORY' | 'OPTION' | 'PICKED';
  categoryReferenceId?: string;
  optionReferenceId?: string;
  productReferenceIds?: string[];
  count?: number;
  layout?: 'RAIL' | 'GRID';
  categoryReferenceIds?: string[];
  cards?: BannerCard[];
}

/** One part of the front page of the shop. */
export interface HomeSection {
  referenceId: string;
  kindCode: SectionKind;
  title: string | null;
  subtitle: string | null;
  content: HomeContent;
  activeCode: string;
  startsAt: string | null;
  endsAt: string | null;
  version: number;
  updatedAt: string;
  updatedBy: string;
}
export type SaveHomeSection = Pick<HomeSection, 'kindCode' | 'content'> & Partial<HomeSection>;
