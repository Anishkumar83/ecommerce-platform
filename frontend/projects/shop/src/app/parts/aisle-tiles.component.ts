import { Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Category } from '../core/models';
import { ShopService } from '../core/shop.service';
import { PictureComponent } from './product-picture.component';

/** The subcategories as tall panes, each with its newest picture. The one being pointed at opens wider. */
@Component({
  selector: 'shop-aisle-tiles',
  imports: [RouterLink, PictureComponent],
  template: `
    <nav [attr.aria-label]="'In ' + category().name">
      @for (c of category().children; track c.referenceId) {
        <a [style.--i]="$index" routerLink="/search" [queryParams]="{ category: c.referenceId, page: null }" queryParamsHandling="merge"><shop-picture [image]="pictures()[c.referenceId]" [eager]="true" /><b>{{ c.name }}</b></a>
      }
    </nav>
  `,
  styles: [
    `
      nav { display: flex; gap: var(--space-2); height: clamp(260px, 25vw, 360px); }
      a { position: relative; flex: 1 1 0; min-width: 0; overflow: hidden; color: #fff; transition: flex-grow 700ms var(--swift); animation: draw 900ms calc(var(--i) * 70ms) var(--drape) backwards; }
      a:hover, a:focus-visible { flex-grow: 1.7; color: #fff; }
      a:focus-visible { outline-offset: -4px; outline-color: #fff; }
      shop-picture { position: absolute; inset: 0; aspect-ratio: auto; background: var(--wine-line); }
      shop-picture ::ng-deep img { object-position: 50% 25%; }
      a:hover shop-picture ::ng-deep img { scale: 1.05; }
      b { position: absolute; inset: auto 0 0; padding: 90px var(--space-4) var(--space-4); background: linear-gradient(transparent, rgba(42, 7, 22, 0.8)); font: 400 clamp(1.3rem, 0.9rem + 1vw, 1.9rem)/1.1 var(--font-display); }
      @keyframes draw { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0); } }
      @media (max-width: 860px) {
        nav { height: 220px; margin-inline: calc(-1 * var(--space-4)); padding-inline: var(--space-4); overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: var(--space-4); scrollbar-width: none; }
        a, a:hover { flex: 1 0 42%; scroll-snap-align: start; }
      }
    `,
  ],
})
export class AisleTilesComponent {
  private readonly shop = inject(ShopService);
  readonly category = input.required<Category>();
  readonly pictures = signal<Record<string, string | undefined>>({});

  constructor() {
    effect(() => {
      for (const { referenceId } of this.category().children) {
        this.shop.cover(referenceId).subscribe({
          next: (picture) => this.pictures.update((all) => ({ ...all, [referenceId]: picture })),
          error: () => undefined, // The name still leads there.
        });
      }
    });
  }
}
