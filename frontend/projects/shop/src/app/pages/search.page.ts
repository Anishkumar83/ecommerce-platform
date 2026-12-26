import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { Page, Product, Sort } from '../core/models';
import { ShopService } from '../core/shop.service';
import { MessageComponent } from '../parts/message.component';
import { ProductCardComponent } from '../parts/product-card.component';

/** Everything on this page lives in the address, so it can be shared and the back button works. */
@Component({
  selector: 'shop-search',
  imports: [RouterLink, IconComponent, MessageComponent, ProductCardComponent],
  template: `
    <div class="page">
      <div class="top">
        <div>
          <h1>{{ title() }}</h1>
          <p aria-live="polite">{{ result() ? result()!.totalElements + (result()!.totalElements === 1 ? ' product' : ' products') : ' ' }}</p>
        </div>
        <div class="tools">
          <label class="check"><input type="checkbox" [checked]="stock() === '1'" (change)="go({ stock: stock() === '1' ? null : '1' })" />In stock only</label>
          <div class="segmented" role="group" aria-label="Picture size">
            <button type="button" aria-label="Small pictures" [attr.aria-pressed]="!large()" (click)="large.set(false)"><app-icon name="grid" [size]="18" /></button>
            <button type="button" aria-label="Large pictures" [attr.aria-pressed]="large()" (click)="large.set(true)"><app-icon name="image" [size]="18" /></button>
          </div>
          <select class="form-control form-select" aria-label="Sort by" [value]="sort() ?? 'NEWEST'" (change)="go({ sort: $any($event.target).value })">
            <option value="NEWEST">Newest first</option>
            <option value="PRICE_LOW">Lowest price first</option>
            <option value="PRICE_HIGH">Highest price first</option>
          </select>
        </div>
      </div>
      @if (failed()) {
        <shop-message title="The products did not load" text="Check your connection and try again."><button type="button" class="btn btn-primary btn-lg" (click)="load()">Try again</button></shop-message>
      } @else if (result(); as r) {
        @if (r.items.length) {
          <div class="shelf" [class.large]="large()" [class.stale]="loading()">
            @for (p of r.items; track p.referenceId) { <shop-product-card [style.--i]="$index % 12" [product]="p" /> }
          </div>
          @if (r.totalPages > 1) {
            <nav class="pages" aria-label="Pages">
              <button type="button" class="btn btn-secondary btn-lg" [disabled]="pageNumber() === 0" (click)="go({ page: pageNumber() - 1 || null }, true)">Previous</button>
              <span>Page {{ pageNumber() + 1 }} of {{ r.totalPages }}</span>
              <button type="button" class="btn btn-secondary btn-lg" [disabled]="pageNumber() + 1 >= r.totalPages" (click)="go({ page: pageNumber() + 1 }, true)">Next</button>
            </nav>
          }
        } @else {
          <p>{{ stock() === '1' ? 'Nothing here is in stock right now. Try without the stock filter.' : 'Check the spelling, or try a shorter word.' }}</p>
          <div><a routerLink="/search" class="btn btn-primary btn-lg">See everything</a></div>
        }
      } @else {
        <div class="shelf" aria-busy="true">@for (n of [1, 2, 3, 4, 5, 6, 7, 8]; track n) { <div class="skeleton-box ghost"></div> }</div>
      }
    </div>
  `,
  styles: [
    `
      .top { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--space-5) var(--space-8); }
      h1 { font-size: clamp(2.8rem, 1.6rem + 4.6vw, 5.8rem); }
      .top p { margin-top: var(--space-2); color: var(--text-muted); }
      .tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3) var(--space-5); }
      .check { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 48px; cursor: pointer; }
      .check input { width: 20px; height: 20px; accent-color: var(--color-primary); }
      .segmented button { display: grid; place-items: center; width: 50px; height: 48px; padding: 0; }
      select { width: auto; min-width: 210px; }
      .shelf { transition: opacity 300ms; }
      .shelf.large { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .stale { opacity: 0.4; }
      shop-product-card { animation: up 640ms calc(var(--i) * 45ms) var(--swift) backwards; }
      @keyframes up { from { opacity: 0; transform: translateY(44px); } }
      .pages { display: flex; align-items: center; justify-content: center; gap: var(--space-5); }
      .ghost { aspect-ratio: 3 / 4; }
      @media (max-width: 760px) { .shelf.large { grid-template-columns: minmax(0, 1fr); } .tools { width: 100%; justify-content: space-between; } select { flex: 1 0 100%; order: -1; } }
    `,
  ],
})
export class SearchPage {
  private readonly shop = inject(ShopService);
  private readonly router = inject(Router);

  readonly q = input<string>();
  readonly category = input<string>();
  readonly sort = input<Sort>();
  readonly stock = input<string>();
  readonly page = input<string>();

  readonly large = signal(false);
  readonly result = signal<Page<Product> | null>(null);
  readonly loading = signal(false);
  readonly failed = signal(false);
  readonly pageNumber = computed(() => Math.max(0, Math.trunc(Number(this.page())) || 0));
  private readonly categories = toSignal(this.shop.categories.pipe(catchError(() => of([]))), { initialValue: [] });
  readonly title = computed(() => {
    if (this.q()) return `Results for “${this.q()}”`;
    return this.categories().find((c) => c.referenceId === this.category())?.name ?? 'Everything';
  });
  private latest = 0;

  constructor() {
    effect(() => this.load());
  }

  load(): void {
    const mine = ++this.latest;
    const request = {
      query: this.q(), categoryReferenceId: this.category(), sort: this.sort(), inStockOnly: this.stock() === '1', page: this.pageNumber(), size: 24,
    };
    this.loading.set(true);
    this.failed.set(false);
    this.shop.search(request).subscribe({
      next: (result) => {
        if (mine !== this.latest) return;
        this.result.set(result);
        this.loading.set(false);
      },
      error: () => {
        if (mine !== this.latest) return;
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }

  go(change: Record<string, string | number | null>, keepPage = false): void {
    void this.router.navigate([], { queryParams: keepPage ? change : { ...change, page: null }, queryParamsHandling: 'merge' });
  }
}
