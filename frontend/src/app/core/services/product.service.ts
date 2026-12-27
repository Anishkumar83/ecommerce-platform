import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiResponse, PageDto } from '../models/api-response.model';
import {
  Attribute, CategoryAttribute, HomeSection, Product, ProductCategory, ProductSearchRequest, ProductSeller, ProductStats, SaveAttributeRequest, SaveHomeSection,
  SaveCategoryRequest, SaveProductRequest, SellerDelivery, StockMovement,
} from '../models/product.models';

/** Pictures are public, so an <img> can load them without a token. */
export const imageUrl = (imageReference: string) => `/api/v1/shop/images/${imageReference}`;

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);

  private post<T>(path: string, body: unknown = {}): Observable<ApiResponse<T>> {
    return this.http.post<ApiResponse<T>>(`/api/v1/product/${path}`, body);
  }

  search(request: ProductSearchRequest) {
    return this.post<PageDto<Product>>('search', request);
  }

  getDetail(referenceId: string) {
    return this.post<Product>('detail', { referenceId });
  }

  save(request: SaveProductRequest) {
    return this.post<Product>(request.referenceId ? 'update' : 'create', request);
  }

  updateStatus(referenceId: string, version: number, statusCode: string) {
    return this.post<Product>('status', { referenceId, version, statusCode });
  }

  uploadImage(referenceId: string, file: Blob) {
    const form = new FormData();
    form.set('referenceId', referenceId);
    form.set('file', file, 'picture');
    return this.post<Product>('image/upload', form);
  }

  deleteImage(referenceId: string, imageReferenceId: string) {
    return this.post<Product>('image/delete', { referenceId, imageReferenceId });
  }

  makeMainImage(referenceId: string, imageReferenceId: string) {
    return this.post<Product>('image/main', { referenceId, imageReferenceId });
  }

  getStats() {
    return this.post<ProductStats>('stats');
  }

  getSellers(query?: string) {
    return this.post<ProductSeller[]>('sellers', { query });
  }

  adjustStock(referenceId: string, quantityChange: number, reasonCode: string, note: string, sizeCode?: string) {
    return this.post<Product>('stock/adjust', { referenceId, sizeCode, quantityChange, reasonCode, note });
  }

  getStockHistory(referenceId: string, page: number, size: number) {
    return this.post<PageDto<StockMovement>>('stock/history', { referenceId, page, size });
  }

  getCategories() {
    return this.post<ProductCategory[]>('category/list');
  }

  saveCategory(request: SaveCategoryRequest) {
    return this.post<ProductCategory>('category/save', request);
  }

  /** What a product in this category can say about itself, inherited attributes included. */
  getCategoryAttributes(referenceId: string) {
    return this.post<CategoryAttribute[]>('category/attributes', { referenceId });
  }

  getAttributes() {
    return this.post<Attribute[]>('attribute/list');
  }

  saveAttribute(request: SaveAttributeRequest) {
    return this.post<Attribute>('attribute/save', request);
  }

  getHome() {
    return this.post<HomeSection[]>('home/list');
  }

  saveHomeSection(section: SaveHomeSection) {
    return this.post<HomeSection>('home/save', section);
  }

  /** Every section, from top to bottom. */
  orderHome(referenceIds: string[]) {
    return this.post<HomeSection[]>('home/order', { referenceIds });
  }

  deleteHomeSection(referenceId: string) {
    return this.post<void>('home/delete', { referenceId });
  }

  /** Answers with the reference of the picture. */
  uploadHomeImage(file: Blob) {
    const form = new FormData();
    form.set('file', file, 'picture');
    return this.post<string>('home/image', form);
  }

  getDelivery(sellerPartyReferenceId: string) {
    return this.post<SellerDelivery>('delivery/detail', { sellerPartyReferenceId });
  }

  saveDelivery(delivery: SellerDelivery) {
    return this.post<SellerDelivery>('delivery/save', delivery);
  }

  getDeals() {
    return this.post<Product[]>('deal/list');
  }

  saveDeal(product: Product, price: number, startsAt: string | null, endsAt: string) {
    return this.post<Product>('deal/save', { referenceId: product.referenceId, version: product.version, price, startsAt, endsAt });
  }

  removeDeal(referenceId: string) {
    return this.post<Product>('deal/remove', { referenceId });
  }
}
