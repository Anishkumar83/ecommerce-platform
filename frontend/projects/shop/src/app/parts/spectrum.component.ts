import { CurrencyPipe } from '@angular/common';
import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl, Product } from '../core/models';
import { MotionService } from '../core/motion.service';
import { byShade, readShade, Shade } from '../core/shade';
import { PictureComponent } from './product-picture.component';

const MOST = 22;

/** The shop arranged by colour. The colours are read from the pictures themselves, here in the browser. */
@Component({
  selector: 'shop-spectrum',
  imports: [CurrencyPipe, RouterLink, PictureComponent],
  template: `
    @if (strips(); as all) {
      <ul class="lines" (pointerleave)="open.set('')">
        @for (s of all; track s.product.referenceId) {
          <li [style.--shade]="s.shade.hex" [style.--i]="$index" [class.open]="open() === s.product.referenceId" (pointerenter)="point($event, s.product)">
            <a [routerLink]="['/product', s.product.referenceId]" [attr.aria-label]="s.product.name" (focus)="open.set(s.product.referenceId)" (click)="tap($event, s.product)">
              <shop-picture [image]="s.product.imageReferences[0]" />
              <span><b>{{ s.product.name }}</b><small>{{ s.product.price | currency: s.product.currencyCode : 'symbol' : '1.0-2' }}</small></span>
            </a>
          </li>
        }
      </ul>
    } @else {
      <div class="skeleton-box"></div>
    }
  `,
  styles: [
    `
      :host { display: block; }
      .skeleton-box, ul { height: 280px; }
      ul { display: flex; gap: 3px; }
      li { flex: 1 1 0; min-width: 0; overflow: hidden; background: var(--shade); transition: flex 520ms var(--swift); animation: grow 800ms calc(var(--i) * 28ms) var(--swift) backwards; }
      li.open { flex: 0 0 215px; }
      a { position: relative; display: block; height: 100%; }
      shop-picture { position: absolute; inset: 0 0 8px; aspect-ratio: auto; background: var(--shade); }
      span { position: absolute; inset: auto 0 8px; display: grid; min-width: 200px; padding: 50px var(--space-4) var(--space-3); background: linear-gradient(transparent, rgba(29, 8, 18, 0.78)); color: #fff; opacity: 0; transition: opacity 260ms; }
      .open span { opacity: 1; transition-delay: 220ms; }
      b { font: 400 1.1rem/1.2 var(--font-display); } small { margin-top: 2px; font-size: var(--font-size-sm); }
      @keyframes grow { from { transform: translateY(100%); } }
      @media (max-width: 860px) {
        ul { overflow-x: auto; scrollbar-width: none; margin-inline: calc(-1 * var(--space-4)); padding-inline: var(--space-4); }
        li { flex: none; width: 36px; transition: width 560ms var(--swift); } li.open { flex: none; width: 200px; }
      }
    `,
  ],
})
export class SpectrumComponent {
  private readonly motion = inject(MotionService);
  readonly products = input.required<Product[]>();
  readonly strips = signal<{ product: Product; shade: Shade }[] | null>(null);
  readonly open = signal('');

  constructor() {
    effect(() => {
      const wanted = this.products().filter((p) => p.imageReferences.length).slice(0, MOST);
      void Promise.all(wanted.map(async (product) => ({ product, shade: await readShade(imageUrl(product.imageReferences[0])) }))).then((read) => {
        const strips = read.filter((s): s is { product: Product; shade: Shade } => !!s.shade).sort((a, b) => byShade(a.shade, b.shade));
        this.strips.set(strips);
        // One stands open from the start, so it is clear what the strips do.
        this.open.set(strips[Math.floor(strips.length / 3)]?.product.referenceId ?? '');
      });
    });
  }

  point(event: PointerEvent, product: Product): void {
    if (event.pointerType === 'mouse') this.open.set(product.referenceId);
  }

  /** On a touch screen the first tap opens the strip, the second one the product. */
  tap(event: MouseEvent, product: Product): void {
    if (this.open() !== product.referenceId) {
      event.preventDefault();
      event.stopImmediatePropagation();
      this.open.set(product.referenceId);
      return;
    }
    this.motion.travel((event.currentTarget as Element).querySelector('shop-picture'));
  }
}
