import { CurrencyPipe } from '@angular/common';
import { afterNextRender, Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, map, of, Subject, switchMap } from 'rxjs';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { matching } from '../core/filters';
import { Product } from '../core/models';
import { Panels } from '../core/panels';
import { ShopService } from '../core/shop.service';
import { PictureComponent } from './product-picture.component';

/** Search with pictures that change as you type. */
@Component({
  selector: 'shop-search-panel',
  imports: [CurrencyPipe, RouterLink, IconComponent, PictureComponent],
  template: `
    <form role="search" class="wrap" (submit)="go($event, box.value)">
      <app-icon name="search" [size]="19" />
      <input #box type="search" aria-label="Search products" placeholder="Silk, leather, a lamp" maxlength="100" (input)="text.set(box.value); typed.next(box.value)" />
      <button type="submit" class="btn btn-primary btn-lg">Search</button>
    </form>
    <div class="wrap found" aria-live="polite">
      @if (aisles().length) {
        <ul class="lines aisles" aria-label="Categories">
          @for (a of aisles(); track a.category.referenceId) {
            <li [style.--i]="$index"><a routerLink="/search" [queryParams]="{ category: a.category.referenceId }">{{ a.category.name }}@if (a.parent) { <small>{{ a.parent.name }}</small> }</a></li>
          }
        </ul>
      }
      @if (nothing() && !aisles().length) { <p>Nothing matches yet. Try a shorter word.</p> }
      <ul class="lines goods">
        @for (p of products(); track p.referenceId) {
          <li [style.--i]="$index"><a [routerLink]="['/product', p.referenceId]"><shop-picture [image]="p.imageReferences[0]" /><b>{{ p.name }}</b><span>{{ p.price | currency: p.currencyCode : 'symbol' : '1.0-2' }}</span></a></li>
        }
      </ul>
    </div>
  `,
  styles: [
    `
      :host { display: block; padding-block: var(--space-4) var(--space-6); }
      form { padding-right: 88px !important; display: flex; align-items: center; gap: var(--space-3); }
      input { flex: 1; min-width: 0; height: 46px; border: 0; border-bottom: 1px solid var(--text-primary); background: none; color: var(--text-primary); font: 400 1.0625rem var(--font-family); outline: none; transition: box-shadow 260ms; }
      input:focus { box-shadow: 0 2px 0 var(--color-primary); }
      input::placeholder { color: var(--text-muted); }
      .found { min-height: 60px; padding-top: var(--space-4); }
      .goods { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); gap: var(--space-3); font-size: var(--font-size-sm); }
      li { animation: up 460ms calc(var(--i) * 45ms) var(--swift) backwards; }
      .aisles { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-8); margin-bottom: var(--space-3); }
      .aisles a { display: flex; align-items: baseline; gap: var(--space-2); min-height: 36px; color: var(--color-primary); font: 550 0.9375rem/36px var(--font-family); background: linear-gradient(currentColor, currentColor) 0 88% / 0 1px no-repeat; transition: background-size 420ms var(--swift); }
      .aisles a:hover { background-size: 100% 1px; } .aisles small { color: var(--text-muted); font: 400 var(--font-size-sm) var(--font-family); }
      .goods a { display: grid; gap: 2px; color: var(--text-primary); }
      .goods b { margin-top: var(--space-2); font-weight: 500; line-height: 1.3; }
      .goods span { color: var(--text-secondary); }
      .goods a:hover b { text-decoration: underline; text-underline-offset: 4px; }
      @keyframes up { from { opacity: 0; transform: translateY(24px); } }
      @media (max-width: 760px) { .goods { grid-template-columns: repeat(3, minmax(0, 1fr)); } form .btn { display: none; }  }
    `,
  ],
})
export class SearchPanelComponent {
  private readonly shop = inject(ShopService);
  private readonly router = inject(Router);
  private readonly panels = inject(Panels);
  readonly typed = new Subject<string>();
  readonly products = signal<Product[]>([]);
  readonly nothing = signal(false);
  readonly text = signal('');
  private readonly categories = toSignal(this.shop.categories.pipe(catchError(() => of([]))), { initialValue: [] });
  readonly aisles = computed(() => matching(this.categories(), this.text()).slice(0, 6));

  private readonly box = viewChild.required<ElementRef<HTMLInputElement>>('box');

  constructor() {
    afterNextRender(() => this.box().nativeElement.focus());
    this.shop.newest().pipe(catchError(() => of([])), takeUntilDestroyed()).subscribe((newest) => this.products.set(newest.slice(0, 6)));
    this.typed
      .pipe(
        map((text) => text.trim()),
        debounceTime(220),
        distinctUntilChanged(),
        switchMap((query) => (query ? this.shop.search({ query, size: 6 }).pipe(map((page) => page.items)) : this.shop.newest().pipe(map((all) => all.slice(0, 6)))).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((products) => {
        if (!products) return; // Pressing Search still works.
        this.nothing.set(!products.length);
        this.products.set(products);
      });
  }

  go(event: Event, text: string): void {
    event.preventDefault();
    this.panels.open.set(null);
    void this.router.navigate(['/search'], { queryParams: text.trim() ? { q: text.trim() } : {} });
  }
}
