import { Component, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Category, Product, Related } from '../core/models';
import { MotionService } from '../core/motion.service';
import { ShopService } from '../core/shop.service';
import { PictureComponent } from './product-picture.component';

/** What opens under a category in the header: its subcategories, and the newest pictures of the one being pointed at. */
@Component({
  selector: 'shop-aisle-panel',
  imports: [RouterLink, PictureComponent],
  host: { '[class.split]': 'category().children.length' },
  template: `
    @if (category().children.length) {
      <ul class="lines" [class.long]="category().children.length + (category().related?.length ?? 0) > 7">
        @for (c of category().children; track c.referenceId) {
          <li [style.--i]="$index"><a routerLink="/search" [queryParams]="{ category: c.referenceId }" [class.on]="shown() === c.referenceId" (pointerenter)="point(c)" (focus)="point(c)">{{ c.name }}</a></li>
        }
        @for (r of category().related ?? []; track r.referenceId) {
          <li class="more" [class.first]="!$index" [style.--i]="category().children.length + $index"><a routerLink="/search" [queryParams]="{ category: r.referenceId, options: 'AUDIENCE-' + category().audienceCode }" [class.on]="shown() === r.referenceId" (pointerenter)="point(r, category().audienceCode)" (focus)="point(r, category().audienceCode)">{{ r.name }}</a></li>
        }
        <li class="all" [style.--i]="category().children.length"><a routerLink="/search" [queryParams]="{ category: category().referenceId }" (pointerenter)="point(category())" (focus)="point(category())">All {{ category().name.toLowerCase() }}</a></li>
      </ul>
    }
    <div class="pictures">
      @for (p of pictures().slice(0, category().children.length ? 4 : 6); track p.referenceId) {
        <a [style.--i]="$index" [routerLink]="['/product', p.referenceId]" (click)="motion.travel($any($event.currentTarget).querySelector('shop-picture'))"><shop-picture [image]="p.imageReferences[0]" [eager]="true" /><span>{{ p.name }}</span></a>
      }
    </div>
  `,
  styles: [
    `
      :host { display: block; }
      :host(.split) { display: grid; grid-template-columns: minmax(280px, 1fr) minmax(0, 620px); gap: var(--space-10); min-height: 220px; }
      ul { align-self: start; } .long { columns: 2; }
      li { break-inside: avoid; animation: letters 520ms calc(var(--i) * 35ms) var(--swift) backwards; }
      li a { display: block; padding-block: 5px; color: var(--text-primary); font: 450 0.875rem/1.45 var(--font-family); transition: color 200ms, padding-left 460ms var(--swift); }
      li a:hover, li .on { padding-left: var(--space-2); color: var(--color-primary); }
      .more a { color: var(--text-muted); } .more.first { margin-top: var(--space-3); }
      .all { margin-top: var(--space-3); } .all a { font: 550 0.8125rem/1.6 var(--font-family); text-decoration: underline; text-underline-offset: 5px; }
      .pictures { display: grid; grid-template-columns: repeat(6, minmax(0, 150px)); gap: var(--space-3); font-size: var(--font-size-sm); align-content: start; }
      :host(.split) .pictures { grid-template-columns: repeat(4, minmax(0, 1fr)); }
      .pictures a { color: var(--text-primary); line-height: 1.3; animation: draw 620ms calc(var(--i) * 55ms) var(--drape) backwards; }
      .pictures span { display: block; margin-top: var(--space-2); }
      .pictures a:hover span { text-decoration: underline; text-underline-offset: 4px; }
      @keyframes letters { from { opacity: 0; transform: translateX(-18px); } }
      @keyframes draw { from { clip-path: inset(0 0 100%); } to { clip-path: inset(0 0 -10px); } }
    `,
  ],
})
export class AislePanelComponent {
  private readonly shop = inject(ShopService);
  readonly motion = inject(MotionService);
  readonly category = input.required<Category>();
  readonly products = input.required<Product[]>();
  readonly pictures = linkedSignal(() => this.products());
  readonly shown = linkedSignal(() => this.category().referenceId);

  point({ referenceId }: Related, audience?: string | null): void {
    this.shown.set(referenceId);
    this.shop.taste(referenceId, audience).subscribe({
      next: (products) => this.shown() === referenceId && this.pictures.set(products),
      error: () => undefined, // The pictures from before stay.
    });
  }
}
