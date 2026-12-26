import { Component, input } from '@angular/core';
import { imageUrl } from '../../core/services/product.service';
import { IconComponent } from '../../shared/components/icon/icon.component';

/** The main picture of a product, small. Decorative: the name always stands beside it. */
@Component({
  selector: 'app-product-thumb',
  standalone: true,
  imports: [IconComponent],
  host: { '[style.width.px]': 'size()', '[style.height.px]': 'size()' },
  template: `
    @if (image(); as ref) {
      <img [src]="url(ref)" alt="" loading="lazy" />
    } @else {
      <app-icon name="package" />
    }
  `,
  styles: [
    `
      :host { flex: none; display: grid; place-items: center; overflow: hidden; border-radius: var(--radius-md); background: var(--bg-inset); color: var(--text-muted); }
      img { width: 100%; height: 100%; object-fit: cover; }
    `,
  ],
})
export class ProductThumbComponent {
  readonly image = input<string | null | undefined>();
  readonly size = input(40);
  readonly url = imageUrl;
}
