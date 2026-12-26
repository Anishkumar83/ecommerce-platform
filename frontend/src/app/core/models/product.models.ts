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
  productCount: number;
}

export interface SaveCategoryRequest {
  referenceId?: string;
  version?: number;
  name: string;
  description: string;
  sortOrder: number;
  activeCode: string;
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
