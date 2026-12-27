import { Component, computed, ElementRef, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { CartService } from '../core/cart.service';
import { imageUrl, Product } from '../core/models';
import { MotionService } from '../core/motion.service';
import { HeartComponent } from './heart.component';
import { PriceComponent } from './price.component';
import { PictureComponent } from './product-picture.component';

/** The first picture shows the product. Pointing at it opens the second one, a closer look. */
@Component({
  selector: 'shop-product-card',
  imports: [PriceComponent, RouterLink, HeartComponent, IconComponent, PictureComponent],
  template: `
    <div class="frame" [class.out]="!product().inStock">
      <shop-picture [image]="product().imageReferences[0]" />
      @if (product().imageReferences[1]; as closer) { <img class="closer" loading="lazy" alt="" [src]="url(closer)" /> }
      <shop-heart [id]="product().referenceId" [name]="product().name" />
      @if (product().inStock && choices().length) {
        <div class="quick" role="group" [attr.aria-label]="'Add to bag: ' + product().name">
          @for (s of choices(); track s.sizeCode) {
            <button type="button" [disabled]="!s.inStock || cart.quantityOf(product().referenceId, s.sizeCode) >= s.maxQuantity" [class.has]="cart.quantityOf(product().referenceId, s.sizeCode)" [attr.aria-label]="'Size ' + s.sizeCode + (s.inStock ? '' : ', sold out')" (click)="add(s.sizeCode)">{{ s.sizeCode }}</button>
          }
        </div>
        <a class="add touch btn btn-primary" [routerLink]="['/product', product().referenceId]" [attr.aria-label]="'Choose a size: ' + product().name"><app-icon name="bag" [size]="18" /></a>
      } @else if (product().inStock) {
        <button type="button" class="add btn btn-primary" [disabled]="full()" [attr.aria-label]="(full() ? 'No more available: ' : 'Add to bag: ') + product().name" (click)="add(onlySize())">
          <app-icon name="bag" [size]="18" /><span>{{ full() ? 'All in your bag' : inCart() ? inCart() + ' in your bag' : 'Add to bag' }}</span>
        </button>
      }
    </div>
    <h3><a [routerLink]="['/product', product().referenceId]" (click)="motion.travel(picture())">{{ product().name }}</a></h3>
    <p class="foot">
      <shop-price class="price" [product]="product()" />
      @if (!product().inStock) {
        <span class="gone">Sold out</span>
      } @else if (product().onlyLeft) {
        <span class="low">Only {{ product().onlyLeft }} left</span>
      }
    </p>
  `,
  styles: [
    `
      :host { position: relative; display: flex; flex-direction: column; min-width: 0; }
      .frame { position: relative; margin-bottom: var(--space-2); overflow: hidden; }
      .frame.out shop-picture, .frame.out .closer { filter: grayscale(0.9) opacity(0.55); }
      /* The close-up opens like a blind, from the bottom. */
      .closer { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; clip-path: inset(100% 0 0 0); scale: 1.12; transition: clip-path 620ms var(--drape), scale 900ms var(--swift); }
      h3 { font-size: var(--font-size-sm); font-weight: 500; line-height: 1.4; letter-spacing: 0; }
      h3 a { color: var(--text-primary); background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat; transition: background-size 420ms var(--swift); }
      /* The whole card opens the product; the buttons sit above it. */
      h3 a::after { content: ''; position: absolute; inset: 0; }
      .foot { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--space-3); margin-top: 1px; font-size: var(--font-size-sm); }
      shop-heart { position: absolute; top: 6px; right: 6px; z-index: 1; }
      .add { position: absolute; inset: auto 0 0; z-index: 1; height: 38px; font-size: var(--font-size-sm); font-weight: 600; }
      /* Pointing at the card offers its sizes: one press and it is in the bag. */
      .quick { position: absolute; inset: auto 0 0; z-index: 1; display: flex; flex-wrap: wrap; justify-content: center; padding: 3px; background: var(--bg-surface); }
      .quick button { flex: 1 0 28px; min-height: 32px; padding: 0 4px; border: 0; background: none; color: var(--text-primary); font: 550 0.75rem var(--font-family); font-variant-numeric: tabular-nums; cursor: pointer; transition: background 220ms, color 220ms; }
      .quick button:hover:not(:disabled) { background: var(--color-primary); color: var(--on-primary); }
      .quick .has { box-shadow: inset 0 -2px 0 var(--color-primary); }
      .quick button:disabled { color: var(--border-strong); text-decoration: line-through; cursor: default; }
      .touch { display: none; }
      shop-heart ::ng-deep .round { width: 30px; height: 30px; border-color: transparent; }
      @media (hover: hover) {
        shop-heart:not(:has([aria-pressed='true'])) { opacity: 0; transition: opacity 200ms; } :host(:hover) shop-heart, shop-heart:focus-within { opacity: 1 !important; }
        .quick { transform: translateY(101%); transition: transform 420ms var(--swift); } :host(:hover) .quick, .quick:focus-within { transform: none; }
        :host(:hover) .closer { clip-path: inset(0); scale: 1; }
        :host(:hover) h3 a { background-size: 100% 1px; }
        .add { transform: translateY(101%); transition: transform 420ms var(--swift); }
        :host(:hover) .add, .add:focus-visible { transform: none; }
      }
      @media (hover: none) {
        shop-heart ::ng-deep .round { width: 40px; height: 40px; }
        .quick { display: none; } .touch { display: grid; place-items: center; }
        .add { inset: auto var(--space-2) var(--space-2) auto; width: 40px; height: 40px; padding: 0; border-radius: 50%; }
        .add span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
        
      }
    `,
  ],
})
export class ProductCardComponent {
  readonly cart = inject(CartService);
  readonly motion = inject(MotionService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly product = input.required<Product>();
  readonly url = imageUrl;
  /** Sizes to choose from. A single one needs no choice. */
  readonly choices = computed(() => ((this.product().sizes?.length ?? 0) > 1 ? this.product().sizes! : []));
  readonly onlySize = computed(() => this.product().sizes?.[0]?.sizeCode);
  readonly inCart = computed(() => this.cart.totalOf(this.product().referenceId));
  readonly full = computed(() => this.inCart() >= this.product().maxQuantity);

  picture(): Element | null {
    return this.host.nativeElement.querySelector('shop-picture');
  }

  add(size?: string): void {
    if (this.cart.add(this.product(), 1, size)) this.motion.toBag(this.picture());
  }
}
