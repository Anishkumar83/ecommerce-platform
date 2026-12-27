import { Component, computed, effect, ElementRef, inject, input, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { CartService, limitOf } from '../core/cart.service';
import { AUDIENCES, Product } from '../core/models';
import { ShopService } from '../core/shop.service';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { MotionService } from '../core/motion.service';
import { Panels } from '../core/panels';
import { CrumbsComponent } from '../parts/crumbs.component';
import { CountdownComponent } from '../parts/countdown.component';
import { PriceComponent } from '../parts/price.component';
import { DeliverToComponent } from '../parts/deliver-to.component';
import { HeartComponent } from '../parts/heart.component';
import { MessageComponent } from '../parts/message.component';
import { ProductCardComponent } from '../parts/product-card.component';
import { PictureComponent } from '../parts/product-picture.component';
import { SizesComponent } from '../parts/sizes.component';
import { QuantityComponent } from '../parts/quantity.component';

@Component({
  selector: 'shop-product',
  imports: [CountdownComponent, PriceComponent, RouterLink, CrumbsComponent, DeliverToComponent, HeartComponent, IconComponent, MessageComponent, PictureComponent, ProductCardComponent, QuantityComponent, SizesComponent],
  template: `
    @if (problem() === 'gone') {
      <shop-message title="This product is no longer for sale" text="The seller may have run out or taken it down."><a routerLink="/search" class="btn btn-primary btn-lg">See everything</a></shop-message>
    } @else if (problem()) {
      <shop-message title="The product did not load" text="Check your connection and try again."><button type="button" class="btn btn-primary btn-lg" (click)="load(id())">Try again</button></shop-message>
    } @else if (product(); as p) {
      <div class="page">
        <div class="show">
          <div class="pictures">
            <div class="stage" (pointermove)="look($event)" (pointerleave)="lens.set('')">
              @for (ref of [p.imageReferences[shown()]]; track ref) {
                <shop-picture class="stage-picture" [class.turned]="turned()" [image]="ref" [alt]="p.name" [eager]="true" [style.--at]="lens() || null" [class.near]="lens()" />
              }
            </div>
            @if (p.imageReferences.length > 1) {
              <div class="strip">
                @for (ref of p.imageReferences; track ref; let i = $index) {
                  <button type="button" [attr.aria-label]="'Picture ' + (i + 1)" [attr.aria-pressed]="shown() === i" (click)="turn(i)"><shop-picture [image]="ref" /></button>
                }
              </div>
            }
          </div>
          <div class="buy">
            <shop-crumbs [path]="path()" [linked]="true" />
            <h1>{{ p.name }}</h1>
            <p class="price"><shop-price [product]="p" /></p>
            @if (p.dealEndsAt) { <shop-countdown [until]="p.dealEndsAt" (over)="load(id())" /> }
            @if (p.description) { <p class="about">{{ p.description }}</p> }
            <shop-deliver-to [product]="p.referenceId" [seller]="p.sellerName" (refusedChange)="refused.set($event)" />
            @if (p.inStock) {
              @if (p.sizes?.length) { <shop-sizes [sizes]="p.sizes!" [chosen]="size()" [asked]="asked()" (picked)="pick($event)" /> }
              @if (!p.sizes?.length || size()) {
                <p class="stock" [class.low]="few()"><i aria-hidden="true"></i>{{ few() ? 'Only ' + few() + ' left' + (size() && size() !== 'ONE' ? ' in ' + size() : '') : 'In stock' }}</p>
              }
              @if (room() > 0 || needsSize()) {
                <div class="act">
                  <shop-quantity [value]="quantity()" [max]="needsSize() ? 1 : room()" [of]="p.name" (changed)="quantity.set($event)" />
                  <button type="button" class="btn btn-primary btn-lg add" [class.added]="added()" [disabled]="refused()" (click)="add(p)">
                    <span class="swap"><span>Add to bag</span><span aria-hidden="true"><app-icon name="check" [size]="20" />In your bag</span></span>
                  </button>
                  <shop-heart [id]="p.referenceId" [name]="p.name" />
                </div>
              } @else {
                <div class="act"><p>{{ size() ? 'All that is left in this size is in your bag.' : 'All that can be ordered right now is in your bag.' }}</p><shop-heart [id]="p.referenceId" [name]="p.name" /></div>
              }
            } @else {
              <div class="act"><p class="gone">Sold out</p><shop-heart [id]="p.referenceId" [name]="p.name" /></div>
            }
            <div class="note" aria-live="polite">@if (inCart()) { <button type="button" class="link" (click)="panels.open.set('bag')">{{ inCart() }} in your bag. Open it</button> }</div>
          </div>
          <div class="know">
            @if (p.details?.length || p.audienceCode) {
              <details class="fold" open>
                <summary>Details<app-icon name="plus" [size]="14" /></summary>
                <table>
                  <tbody>
                    @if (p.audienceCode; as who) {
                      <tr><th scope="row">Made for</th><td><a routerLink="/search" [queryParams]="{ category: p.categoryReferenceId, options: 'AUDIENCE-' + who }" [attr.aria-label]="audiences[who] + ', see more like this'">{{ audiences[who] }}</a></td></tr>
                    }
                    @for (d of p.details; track d.attributeReferenceId) {
                      <tr>
                        <th scope="row">{{ d.name }}</th>
                        <td>
                          @for (o of d.options; track o.referenceId) {
                            <a routerLink="/search" [queryParams]="{ category: p.categoryReferenceId, options: o.referenceId }" [attr.aria-label]="o.name + ', see more like this'">@if (o.colorHex) { <i [style.--shade]="o.colorHex"></i> }{{ o.name }}</a>
                          }
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </details>
            }
            <details class="fold" open><summary>Who sends it<app-icon name="plus" [size]="14" /></summary><p>{{ p.sellerName }} packs it and hands it to the carrier. You get the tracking number as soon as it leaves.</p></details>
            <details class="fold"><summary>How you pay<app-icon name="plus" [size]="14" /></summary><p>When it arrives, to the carrier. You do not enter a card here.</p></details>
            <details class="fold"><summary>If you change your mind<app-icon name="plus" [size]="14" /></summary><p>Cancel the order yourself until the seller has packed it. After it has arrived, you have 30 days to send it back, for your money or for another size.</p></details>
          </div>
        </div>
        @if (similar().length) {
          <section class="rise">
            <div class="section-head"><h2>More from {{ p.categoryName.toLowerCase() }}</h2><a class="link" routerLink="/search" [queryParams]="{ category: p.categoryReferenceId }">See all</a></div>
            <div class="shelf">@for (s of similar(); track s.referenceId) { <shop-product-card [product]="s" /> }</div>
          </section>
        }
      </div>
    } @else {
      <div class="page show" aria-busy="true"><div class="skeleton-box ghost"></div><div class="skeleton-box ghost"></div></div>
    }
  `,
  styles: [
    `
      .show { display: grid; grid-template-columns: minmax(0, 500px) minmax(0, 1fr) minmax(0, 290px); gap: var(--space-10); align-items: start; }
      .pictures { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: var(--space-3); }
      .stage { grid-column: 2; grid-row: 1; overflow: hidden; background: var(--bg-inset); cursor: zoom-in; }
      .pictures:not(:has(.strip)) .stage { grid-column: 1 / -1; }
      .stage-picture { max-height: calc(100vh - var(--header) - 60px); width: 100%; view-transition-name: chosen; }
      .stage-picture.turned { animation: draw 620ms var(--drape); }
      .stage-picture ::ng-deep img { transform-origin: var(--at, 50% 50%); }
      .stage-picture.near ::ng-deep img { transform: scale(2); }
      @keyframes draw { from { clip-path: inset(0 0 100% 0); } to { clip-path: inset(0); } }
      .strip { display: grid; align-content: start; gap: var(--space-2); }
      .strip button { padding: 0; border: 0; background: none; opacity: 0.55; cursor: pointer; transition: opacity 260ms, box-shadow 260ms; }
      .strip button:hover, .strip button[aria-pressed='true'] { opacity: 1; }
      .strip button[aria-pressed='true'] { box-shadow: 0 5px 0 -2px var(--color-primary); }
      .buy { position: sticky; top: calc(var(--header) + 24px); display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-3); }
      .buy > * { animation: up 620ms var(--swift) backwards; }
      .buy > :nth-child(2) { animation-delay: 60ms; } .buy > :nth-child(3) { animation-delay: 120ms; } .buy > :nth-child(4) { animation-delay: 180ms; } .buy > :nth-child(n + 5) { animation-delay: 240ms; }
      @keyframes up { from { opacity: 0; transform: translateY(14px); } }
      .price { font-size: 1.125rem; font-weight: 550; }
      .about { max-width: 46ch; color: var(--text-secondary); line-height: 1.6; white-space: pre-line; }
      .stock { display: flex; align-items: center; gap: var(--space-2); font-size: var(--font-size-md); }
      .stock i { width: 8px; height: 8px; border-radius: 50%; background: currentColor; color: var(--color-success); }
      .stock.low i { color: var(--color-warning); }
      .act { display: flex; align-items: center; gap: var(--space-3); width: 100%; }
      .act > p { flex: 1; } .act ::ng-deep .round { width: 44px; height: 44px; }
      .add { flex: 1; min-width: 0; padding: 0 var(--space-3); }
      /* The label rolls over to a tick once the product is in the bag. */
      .swap { display: grid; height: 24px; overflow: hidden; line-height: 24px; }
      .swap > span { display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2); height: 24px; transition: transform 460ms var(--drape); }
      .added .swap > span { transform: translateY(-24px); }
      .note:empty { display: none; }
      .know { min-width: 0; border-top: 1px solid var(--border-default); font-size: var(--font-size-sm); }
      .know p { padding-bottom: var(--space-4); color: var(--text-secondary); }
      table { width: 100%; margin-bottom: var(--space-4); border-collapse: collapse; }
      th, td { padding: 5px 0; border-top: 1px solid var(--border-subtle); text-align: left; vertical-align: baseline; }
      th { width: 38%; padding-right: var(--space-4); color: var(--text-muted); font-weight: 400; }
      td a { display: inline-flex; align-items: center; gap: var(--space-2); padding-block: 3px; color: var(--text-primary); text-decoration: underline; text-decoration-color: var(--border-strong); text-decoration-thickness: 1px; text-underline-offset: 5px; transition: color 200ms, text-decoration-color 200ms; }
      td a:hover { color: var(--color-primary); text-decoration-color: currentColor; }
      td a + a { margin-left: var(--space-4); }
      td i { width: 12px; height: 12px; border: 1px solid var(--border-default); background: var(--shade); transition: scale 300ms var(--swift); } td a:hover i { scale: 1.35; }
      .ghost { aspect-ratio: 3 / 4; max-height: 640px; } .ghost + .ghost { aspect-ratio: auto; height: 320px; }
      @media (max-width: 1180px) { .show { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .pictures { grid-row: span 2; } .buy { position: static; } }
      @media (max-width: 760px) {
        .show { grid-template-columns: minmax(0, 1fr); gap: var(--space-6); }
        .pictures { grid-template-columns: minmax(0, 1fr); margin-inline: calc(-1 * var(--space-4)); } .stage { grid-column: 1; grid-row: auto; }
        .strip { grid-auto-flow: column; justify-content: start; padding-inline: var(--space-4); } .strip button { width: 52px; } .pictures { grid-row: auto; } .stage-picture { max-height: 62vh; } td a { padding-block: 8px; }
        .buy { position: static; }
        .page { padding-top: 0; }
      }
    `,
  ],
})
export class ProductPage {
  private readonly shop = inject(ShopService);
  private readonly title = inject(Title);
  private readonly motion = inject(MotionService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly panels = inject(Panels);
  readonly cart = inject(CartService);
  readonly id = input.required<string>();

  readonly product = signal<Product | null>(null);
  readonly path = computed(() => {
    const p = this.product();
    if (!p) return [];
    const parent = p.parentCategoryReferenceId ? [{ referenceId: p.parentCategoryReferenceId, name: p.parentCategoryName ?? '' }] : [];
    return [...parent, { referenceId: p.categoryReferenceId, name: p.categoryName }];
  });
  readonly similar = signal<Product[]>([]);
  readonly problem = signal<'' | 'gone' | 'failed'>('');
  readonly shown = signal(0);
  /** Pictures only draw themselves in after somebody has chosen one. */
  readonly turned = signal(false);
  /** Where the pointer looks at the picture closely, or nothing. */
  readonly lens = signal('');
  readonly added = signal(false);
  /** The seller does not deliver to the chosen PIN code. */
  readonly refused = signal(false);
  readonly quantity = signal(1);
  readonly audiences = AUDIENCES;
  readonly size = signal<string | undefined>(undefined);
  readonly asked = signal(false);
  readonly needsSize = computed(() => !!this.product()?.sizes?.length && !this.size());
  /** Units left when there are only a few, in the chosen size if there is one. */
  readonly few = computed(() => {
    const p = this.product();
    return this.size() ? p?.sizes?.find((s) => s.sizeCode === this.size())?.onlyLeft : p?.onlyLeft;
  });
  readonly inCart = computed(() => this.cart.totalOf(this.id()));
  readonly room = computed(() => {
    const p = this.product();
    return p ? limitOf(p, this.size()) - this.cart.quantityOf(p.referenceId, this.size()) : 0;
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id));
    });
  }

  load(id: string): void {
    // Coming from a list, the product is known already and shows at once. Price and stock follow.
    this.product.set(this.shop.known(id));
    this.turned.set(false);
    this.added.set(false);
    this.similar.set([]);
    this.problem.set('');
    this.shown.set(0);
    this.quantity.set(1);
    this.size.set(undefined);
    this.asked.set(false);
    this.presetSize();
    this.shop.product(id).subscribe({
      next: (product) => {
        if (id !== this.id()) return;
        this.product.set(product);
        this.presetSize();
        this.title.setTitle(product.name);
        this.shop.search({ categoryReferenceId: product.categoryReferenceId, size: 7 }).subscribe({
          next: (page) => id === this.id() && this.similar.set(page.items.filter((p) => p.referenceId !== id).slice(0, 6)),
          error: () => undefined, // The page works without suggestions.
        });
      },
      error: (err) => id === this.id() && this.problem.set(err.status === 404 ? 'gone' : 'failed'),
    });
  }

  turn(to: number): void {
    this.turned.set(true);
    this.shown.set(to);
  }

  look(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    const box = (event.currentTarget as Element).getBoundingClientRect();
    this.lens.set(`${((event.clientX - box.left) / box.width) * 100}% ${((event.clientY - box.top) / box.height) * 100}%`);
  }

  /** With a single size there is nothing to choose. */
  private presetSize(): void {
    const sizes = this.product()?.sizes ?? [];
    if (!this.size() && sizes.length === 1 && sizes[0].inStock) this.size.set(sizes[0].sizeCode);
  }

  pick(size: string): void {
    this.size.set(size);
    this.asked.set(false);
    this.quantity.set(1);
  }

  add(product: Product): void {
    if (this.needsSize()) {
      this.asked.set(false);
      setTimeout(() => this.asked.set(true)); // Off and on again, so that asking twice shakes twice.
      return;
    }
    if (!this.cart.add(product, this.quantity(), this.size())) return;
    this.quantity.set(1);
    this.motion.toBag(this.host.nativeElement.querySelector('.stage'));
    this.added.set(true);
    setTimeout(() => this.added.set(false), 1900);
  }
}
