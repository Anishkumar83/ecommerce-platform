import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Attribute, ProductCategory } from '../../../core/models/product.models';
import { ProductService } from '../../../core/services/product.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../../shared/components/page-header/page-header.component';
import { SkeletonComponent } from '../../../shared/components/skeleton/skeleton.component';
import { pathOf } from '../catalogue';
import { AttributeDrawerComponent } from './attribute-drawer.component';

const SHOWN = 8;

/** What products can say about themselves: fabric, pattern, colour. For staff only. */
@Component({
  selector: 'app-product-attributes',
  standalone: true,
  imports: [RouterModule, AttributeDrawerComponent, EmptyStateComponent, IconComponent, PageHeaderComponent, SkeletonComponent],
  template: `
    <div class="page">
      <app-page-header title="Product details" subtitle="What sellers can say about a product, and customers can filter by.">
        <a routerLink="/product/categories" class="btn btn-secondary">Choose where they apply</a>
        <button type="button" class="btn btn-primary" (click)="editing.set('new')"><app-icon name="plus" />Add detail</button>
      </app-page-header>
      @if (error()) {
        <div class="notice notice-danger flex-wrap items-center justify-between" role="alert">
          <span>{{ error() }}</span>
          <button type="button" class="btn btn-secondary btn-sm" (click)="load()">Try again</button>
        </div>
      } @else if (loading()) {
        <div class="cards">
          @for (i of [1, 2, 3, 4, 5, 6]; track i) {
            <app-skeleton height="170px" radius="var(--radius-xl)" />
          }
        </div>
      } @else if (!cards().length) {
        <div class="panel"><app-empty-state title="No details yet" description="Add one, such as fabric, give it choices like cotton and linen, and attach it to a category." /></div>
      } @else {
        <div class="cards">
          @for (card of cards(); track card.attribute.referenceId) {
            <button type="button" class="card" [class.retired]="card.attribute.activeCode !== 'ACTV'" [style.animationDelay.ms]="$index < 12 ? $index * 35 : 420" (click)="editing.set(card.attribute)">
              <span class="head">
                <span class="title">{{ card.attribute.name }}</span>
                <span class="tag">{{ card.attribute.activeCode !== 'ACTV' ? 'Retired' : card.attribute.multiple ? 'One or more' : 'Choose one' }}</span>
                <app-icon name="edit" />
              </span>
              <span class="options">
                @for (o of card.shown; track o.referenceId) {
                  <span class="option">
                    @if (o.colorHex) {
                      <span class="swatch" [style.backgroundColor]="o.colorHex" aria-hidden="true"></span>
                    }
                    {{ o.name }}
                  </span>
                } @empty {
                  <span class="form-hint">No choices yet</span>
                }
                @if (card.more) {
                  <span class="option more">and {{ card.more }} more</span>
                }
              </span>
              <span class="where" [title]="card.where">{{ card.where || 'Not used in any category yet' }}</span>
            </button>
          }
        </div>
      }
    </div>

    <app-attribute-drawer [attribute]="editing()" [nextPosition]="nextPosition()" (closed)="editing.set(null)" (saved)="editing.set(null); refresh()" />
  `,
  styles: [
    `
      .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: var(--space-4); }
      .card {
        display: flex; flex-direction: column; gap: var(--space-3); min-width: 0; padding: var(--space-4) var(--space-5);
        border: 1px solid var(--border-default); border-radius: var(--radius-xl); background: var(--bg-surface); color: var(--text-primary);
        font: inherit; text-align: left; cursor: pointer; animation: riseIn 300ms var(--ease-out) backwards;
        transition: border-color var(--transition-fast), box-shadow var(--transition-normal), transform var(--transition-spring);
      }
      .card:hover { border-color: var(--color-primary-border); box-shadow: var(--shadow-lift); transform: translateY(-2px); }
      .card:focus-visible { border-radius: var(--radius-xl); }
      .head { display: flex; align-items: center; gap: var(--space-2); }
      .title { font-size: var(--font-size-md); font-weight: 620; }
      .head app-icon { margin-left: auto; color: var(--text-muted); transition: color var(--transition-fast), transform var(--transition-spring); }
      .card:hover .head app-icon { color: var(--color-primary); transform: scale(1.15); }
      .options { display: flex; flex-wrap: wrap; gap: 6px; }
      .option { display: inline-flex; align-items: center; gap: 6px; padding: 2px 10px; border: 1px solid var(--border-default); border-radius: var(--radius-full); font-size: var(--font-size-sm); }
      .option:has(.swatch) { padding-left: 4px; }
      .swatch { width: 16px; height: 16px; border: 1px solid var(--border-hover); border-radius: 50%; }
      .more { padding-inline: 2px; border-color: transparent; color: var(--text-muted); }
      .where { margin-top: auto; overflow: hidden; font-size: var(--font-size-xs); color: var(--text-muted); text-overflow: ellipsis; white-space: nowrap; }
      .retired .title, .retired .options { opacity: 0.65; }
    `,
  ],
})
export class ProductAttributesComponent implements OnInit {
  private readonly productService = inject(ProductService);

  readonly attributes = signal<Attribute[]>([]);
  readonly categories = signal<ProductCategory[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly editing = signal<Attribute | 'new' | null>(null);

  readonly nextPosition = computed(() => Math.max(0, ...this.attributes().map((a) => a.sortOrder)) + 1);
  readonly cards = computed(() =>
    [...this.attributes()]
      .sort((a, b) => Number(a.activeCode !== 'ACTV') - Number(b.activeCode !== 'ACTV') || a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
      .map((attribute) => {
        const options = attribute.options.filter((o) => o.activeCode === 'ACTV');
        const used = this.categories().filter((c) => c.attributes?.some((l) => l.attributeReferenceId === attribute.referenceId));
        return {
          attribute,
          shown: options.slice(0, SHOWN),
          more: Math.max(0, options.length - SHOWN),
          where: used.map((c) => pathOf(c.name, c.parentName)).join(', '),
        };
      }),
  );

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.refresh();
  }

  refresh(): void {
    forkJoin({ attributes: this.productService.getAttributes(), categories: this.productService.getCategories() }).subscribe({
      next: ({ attributes, categories }) => {
        this.attributes.set(attributes.data ?? []);
        this.categories.set(categories.data ?? []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'The details could not be loaded.');
      },
    });
  }
}
