import { CurrencyPipe } from '@angular/common';
import { Component, inject, input, output, signal } from '@angular/core';
import { Product } from '../../../core/models/product.models';
import { ProductService } from '../../../core/services/product.service';
import { SearchBarComponent } from '../../../shared/components/search-bar/search-bar.component';
import { ProductThumbComponent } from '../product-thumb.component';

/** Finds products on sale by name. Each press on one hands it over. */
@Component({
  selector: 'app-product-picker',
  standalone: true,
  imports: [CurrencyPipe, ProductThumbComponent, SearchBarComponent],
  template: `
    <app-search-bar placeholder="Name, SKU or seller" [value]="term()" (searchChange)="find($event)" />
    <div class="found" aria-live="polite">
      @if (failed()) { <span class="form-error">The search did not work. Type again to retry.</span> }
      @for (p of found(); track p.referenceId) {
        <button type="button" [disabled]="taken().includes(p.referenceId)" (click)="picked.emit(p)">
          <app-product-thumb [image]="p.imageReferences[0]" [size]="40" />
          <span><span class="cell-main">{{ p.name }}</span><span class="cell-sub">{{ taken().includes(p.referenceId) ? 'Already chosen' : p.sellerName }}</span></span>
          <b>{{ p.price | currency: p.currencyCode : 'symbol' : '1.0-2' }}</b>
        </button>
      } @empty { @if (term() && !failed() && done()) { <span class="form-hint">Nothing on sale matches “{{ term() }}”.</span> } }
    </div>
  `,
  styles: [`
    .found { display: grid; margin-top: var(--space-2); max-height: 290px; overflow-y: auto; }
    button { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-2); border: 0; border-radius: var(--radius-md); background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; transition: background var(--transition-fast); }
    button:hover:not(:disabled) { background: var(--bg-surface-hover); } button:disabled { opacity: 0.55; cursor: default; } button > span { min-width: 0; } b { margin-left: auto; font-weight: 600; font-variant-numeric: tabular-nums; }
  `],
})
export class ProductPickerComponent {
  private readonly products = inject(ProductService);
  readonly taken = input<string[]>([]);
  readonly picked = output<Product>();
  readonly term = signal('');
  readonly found = signal<Product[]>([]);
  readonly failed = signal(false);
  readonly done = signal(false);

  find(term: string): void {
    this.term.set(term);
    this.failed.set(false);
    this.done.set(false);
    if (!term.trim()) {
      this.found.set([]);
      return;
    }
    this.products.search({ query: term.trim(), statusCode: 'ACTIVE', page: 0, size: 8 }).subscribe({
      next: (res) => {
        if (term !== this.term()) return;
        this.found.set(res.data.items);
        this.done.set(true);
      },
      error: () => term === this.term() && this.failed.set(true),
    });
  }
}
