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
