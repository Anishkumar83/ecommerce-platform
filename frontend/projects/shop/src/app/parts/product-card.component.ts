import { CurrencyPipe } from '@angular/common';
import { Component, computed, ElementRef, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { CartService } from '../core/cart.service';
import { imageUrl, Product } from '../core/models';
import { MotionService } from '../core/motion.service';
import { HeartComponent } from './heart.component';
import { PictureComponent } from './product-picture.component';

/** The first picture shows the product. Pointing at it opens the second one, a closer look. */
@Component({
  selector: 'shop-product-card',
  imports: [CurrencyPipe, RouterLink, HeartComponent, IconComponent, PictureComponent],
  template: `
    <div class="frame" [class.out]="!product().inStock">
      <shop-picture [image]="product().imageReferences[0]" />
      @if (product().imageReferences[1]; as closer) { <img class="closer" loading="lazy" alt="" [src]="url(closer)" /> }
      <shop-heart [id]="product().referenceId" [name]="product().name" />
      @if (product().inStock) {
        <button type="button" class="add btn btn-primary" [disabled]="full()" [attr.aria-label]="(full() ? 'No more available: ' : 'Add to bag: ') + product().name" (click)="add()">
          <app-icon name="bag" [size]="18" /><span>{{ full() ? 'All in your bag' : inCart() ? inCart() + ' in your bag' : 'Add to bag' }}</span>
        </button>
      }
    </div>
    <h3><a [routerLink]="['/product', product().referenceId]" (click)="motion.travel(picture())">{{ product().name }}</a></h3>
    <p class="foot">
      <span class="price">{{ product().price | currency: product().currencyCode }}</span>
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
      .frame { position: relative; margin-bottom: var(--space-3); overflow: hidden; }
      .frame.out shop-picture, .frame.out .closer { filter: grayscale(0.9) opacity(0.55); }
      /* The close-up opens like a blind, from the bottom. */
      .closer { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; clip-path: inset(100% 0 0 0); scale: 1.12; transition: clip-path 620ms var(--drape), scale 900ms var(--swift); }
      h3 { font-size: 1rem; font-weight: 500; line-height: 1.35; letter-spacing: 0; }
      h3 a { color: var(--text-primary); background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat; transition: background-size 420ms var(--swift); }
      /* The whole card opens the product; the buttons sit above it. */
      h3 a::after { content: ''; position: absolute; inset: 0; }
      .foot { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 var(--space-3); margin-top: 2px; }
      shop-heart { position: absolute; top: var(--space-3); right: var(--space-3); z-index: 1; }
      .add { position: absolute; inset: auto 0 0; z-index: 1; height: 50px; font-size: var(--font-size-md); font-weight: 600; }
      @media (hover: hover) {
        :host(:hover) .closer { clip-path: inset(0); scale: 1; }
        :host(:hover) h3 a { background-size: 100% 1px; }
        .add { transform: translateY(101%); transition: transform 420ms var(--swift); }
        :host(:hover) .add, .add:focus-visible { transform: none; }
      }
      @media (hover: none) {
        .add { inset: auto var(--space-2) var(--space-2) auto; width: 44px; height: 44px; padding: 0; border-radius: 50%; }
        .add span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
        shop-heart { top: var(--space-2); right: var(--space-2); }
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
  readonly inCart = computed(() => this.cart.quantityOf(this.product().referenceId));
  readonly full = computed(() => this.inCart() >= this.product().maxQuantity);

  picture(): Element | null {
    return this.host.nativeElement.querySelector('shop-picture');
  }

  add(): void {
    if (this.cart.add(this.product())) this.motion.toBag(this.picture());
  }
}
