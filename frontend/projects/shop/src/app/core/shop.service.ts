import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, of, shareReplay, tap, throwError } from 'rxjs';
import { Address, ApiResponse, Category, DeliveryAnswer, Facets, HomeSection, NewReturn, Order, Page, Place, Product, ProductFilter, ProductSearch, Return, SavedAddress } from './models';

@Injectable({ providedIn: 'root' })
export class ShopService {
  private readonly http = inject(HttpClient);

  readonly categories = this.post<Category[]>('shop/categories').pipe(
    map((all) => all.map((c) => ({ ...c, children: (c.children ?? []).map((child) => ({ ...child, children: [] })) }))),
    shareReplay({ bufferSize: 1, refCount: false }),
  );

  /** The latest products, for the pages that show a bit of everything. */
  newest(): Observable<Product[]> {
    return this.remember('', { size: 60 });
  }

  /** A few products of one category, for menus and suggestions. With an audience, only what suits them. */
  taste(categoryReferenceId: string, audience?: string | null): Observable<Product[]> {
    const optionReferenceIds = audience ? ['AUDIENCE-' + audience] : undefined;
    return this.remember(`${categoryReferenceId} ${audience ?? ''}`, { categoryReferenceId, optionReferenceIds, size: 6 });
  }

  /** The picture that stands for a category: the one of its newest product. */
  cover(categoryReferenceId: string, audience?: string | null): Observable<string | undefined> {
    return this.taste(categoryReferenceId, audience).pipe(map((products) => products.find((p) => p.imageReferences.length)?.imageReferences[0]));
  }

  /** What is already known about a product, so its page can open without waiting. */
  known(referenceId: string): Product | null {
    return this.seen.get(referenceId) ?? null;
  }

  private readonly seen = new Map<string, Product>();
  private readonly shelves = new Map<string, { until: number; products: Observable<Product[]> }>();

  private remember(key: string, request: ProductSearch): Observable<Product[]> {
    const shelf = this.shelves.get(key);
    if (shelf && shelf.until > Date.now()) return shelf.products;
    const products = this.search(request).pipe(
      map((page) => page.items),
      catchError((err) => {
        this.shelves.delete(key); // Do not remember a failure.
        return throwError(() => err);
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.shelves.set(key, { until: Date.now() + 60_000, products });
    return products;
  }

  private look(products: Product[]): void {
    products.forEach((p) => this.seen.set(p.referenceId, p));
  }

  private post<T>(path: string, body: unknown = {}): Observable<T> {
    return this.http.post<ApiResponse<T>>(`/api/v1/${path}`, body).pipe(map((res) => res.data));
  }

  home(): Observable<HomeSection[]> {
    return this.post<HomeSection[]>('shop/home').pipe(tap((sections) => sections.forEach((s) => this.look(s.products ?? []))));
  }

  search(request: ProductSearch) {
    return this.post<Page<Product>>('shop/products/search', request).pipe(tap((page) => this.look(page.items)));
  }

  /** What these products can be narrowed down by, or null when the server cannot say. */
  filters(request: ProductFilter): Observable<Facets | null> {
    return this.post<Facets>('shop/products/filters', request).pipe(
      tap(() => (this.unfiltered = false)),
      catchError(() => {
        this.unfiltered = true;
        return of(null); // The shop works without filters, and asks again the next time.
      }),
    );
  }

  /** The last time it was asked, the server had no filters to offer. */
  unfiltered = false;

  product(referenceId: string) {
    return this.post<Product>('shop/products/detail', { referenceId }).pipe(tap((product) => this.look([product])));
  }

  /** Products that are no longer for sale are missing from the answer. */
  products(referenceIds: string[]) {
    return this.post<Product[]>('shop/products/list', { referenceIds });
  }

  /** Fails with 404 when the PIN code does not exist. */
  pincode(pincode: string) {
    return this.post<Place>('shop/pincode', { pincode });
  }

  delivery(pincode: string, productReferenceIds: string[]) {
    return this.post<DeliveryAnswer>('shop/delivery', { pincode, productReferenceIds });
  }

  /** `requestId` names this purchase. Sending it twice buys once. */
  checkout(requestId: string, address: Address, lines: { productReferenceId: string; sizeCode?: string; quantity: number; expectedPrice: number }[]) {
    return this.post<Order[]>('order/checkout', { requestId, address, lines });
  }

  /** The customer's address book, the preferred one first. Changing it answers with the whole book. */
  addresses() {
    return this.post<SavedAddress[]>('order/mine/address/list');
  }

  /** Without `known` it is a new address. */
  saveAddress(address: Address, preferred = false, known?: SavedAddress) {
    return this.post<SavedAddress[]>('order/mine/address/save', { referenceId: known?.referenceId, version: known?.version, address, preferred });
  }

  removeAddress(referenceId: string) {
    return this.post<SavedAddress[]>('order/mine/address/delete', { referenceId });
  }

  orders(page: number, size = 10) {
    return this.post<Page<Order>>('order/mine', { page, size });
  }

  order(referenceId: string) {
    return this.post<Order>('order/mine/detail', { referenceId });
  }

  sendBack(request: NewReturn) {
    return this.post<Return>('order/mine/return/create', request);
  }

  cancelReturn(referenceId: string) {
    return this.post<Return>('order/mine/return/cancel', { referenceId });
  }

  cancel(referenceId: string) {
    return this.post<Order>('order/mine/cancel', { referenceId });
  }
}
