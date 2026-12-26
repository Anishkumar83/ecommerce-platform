import { Component, input, signal } from '@angular/core';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { imageUrl } from '../core/models';

/** A tall picture, or a quiet placeholder when the seller has not added one. */
@Component({
  selector: 'shop-picture',
  imports: [IconComponent],
  template: `
    @if (image(); as ref) {
      <img [src]="url(ref)" [alt]="alt()" [attr.loading]="eager() ? 'eager' : 'lazy'" [class.in]="shown() === ref" (load)="shown.set(ref)" />
    } @else {
      <app-icon name="image" [size]="32" />
    }
  `,
  styles: [
    `
      :host { position: relative; display: grid; place-items: center; aspect-ratio: 3 / 4; overflow: hidden; background: var(--bg-inset); color: var(--border-strong); }
      /* A picture comes into focus once it has loaded. */
      img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; scale: 1.05; transition: opacity 500ms ease-out, scale 900ms var(--swift), transform 900ms var(--swift); }
      img.in { opacity: 1; scale: 1; }
    `,
  ],
})
export class PictureComponent {
  readonly image = input<string | null | undefined>();
  /** Leave empty where the name stands beside the picture. */
  readonly alt = input('');
  readonly eager = input(false);
  readonly url = imageUrl;
  readonly shown = signal('');
}
