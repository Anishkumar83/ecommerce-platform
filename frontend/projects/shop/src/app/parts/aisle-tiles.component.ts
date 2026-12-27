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
  styles: [`
    /* Small pictures beside their names, so the products start high on the page. */
    nav { display: grid; grid-template-columns: repeat(auto-fill, minmax(168px, 1fr)); gap: var(--space-2); }
    a { display: flex; align-items: center; gap: var(--space-3); min-width: 0; background: var(--bg-inset); color: var(--text-primary); transition: background 220ms, color 220ms; animation: come 420ms calc(var(--i) * 35ms) var(--swift) backwards; }
    a:hover { background: var(--bg-surface-active); color: var(--color-primary); }
    shop-picture { flex: none; width: 52px; aspect-ratio: 1; background: var(--border-subtle); } shop-picture ::ng-deep img { object-position: 50% 25%; }
    b { padding-right: var(--space-2); font-size: var(--font-size-sm); font-weight: 550; line-height: 1.25; }
    @keyframes come { from { opacity: 0; transform: translateY(10px); } }
    @media (max-width: 860px) { nav { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: 158px; margin-inline: calc(-1 * var(--space-4)); padding-inline: var(--space-4); overflow-x: auto; scrollbar-width: none; } }
  `],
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
