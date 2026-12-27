import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { linkOf } from '../core/links';
import { HomeSection, imageUrl } from '../core/models';

/** Pictures side by side that each lead somewhere, such as Sports, Office, Ethnic and Festival. */
@Component({
  selector: 'shop-tiles',
  imports: [RouterLink],
  template: `
    @for (t of tiles(); track $index) {
      <a [style.--i]="$index" [class.dark]="t.card.ink === 'DARK'" [routerLink]="t.link?.path ?? null" [queryParams]="t.link?.params">
        <img [src]="url(t.card.imageReferenceId)" [alt]="t.card.headline ? '' : (t.card.alt ?? '')" loading="lazy" [style.object-position]="places[t.card.focus ?? 'CENTER']" />
        @if (t.card.headline) { <span><b>{{ t.card.headline }}</b>@if (t.card.text) { <small>{{ t.card.text }}</small> }</span> }
      </a>
    }
  `,
  host: { '[style.--per]': 'section().content.perView ?? 4' },
  styles: [`
    :host { display: grid; grid-template-columns: repeat(var(--per), minmax(0, 1fr)); gap: var(--space-3); }
    a { position: relative; display: block; aspect-ratio: 8 / 5; overflow: hidden; color: #fff; background: var(--wine-line); }
    img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: scale 900ms var(--swift); } a:hover img { scale: 1.06; }
    span { position: absolute; inset: auto 0 0; display: grid; gap: 4px; padding: 44px var(--space-4) var(--space-3); background: linear-gradient(transparent, rgba(42, 7, 22, 0.82)); }
    b { width: fit-content; font: 400 1.25rem/1.15 var(--font-display); background: linear-gradient(currentColor, currentColor) 0 100% / 0 1px no-repeat; transition: background-size 460ms var(--swift); } a:hover b { background-size: 100% 1px; }
    .dark { color: #1d0d14; } .dark span { background: linear-gradient(transparent, rgba(255, 255, 255, 0.88)); }
    a:focus-visible { outline-offset: -5px; }
    @media (max-width: 860px) { :host { grid-template-columns: repeat(min(var(--per), 2), minmax(0, 1fr)); gap: var(--space-2); } span { padding: 36px var(--space-3) var(--space-2); } b { font-size: 1.1rem; } }
  `],
})
export class TilesComponent {
  readonly section = input.required<HomeSection>();
  readonly tiles = computed(() => (this.section().content.cards ?? []).map((card) => ({ card, link: linkOf(card) })));
  readonly places = { LEFT: '0% 30%', CENTER: '50% 30%', RIGHT: '100% 30%' };
  readonly url = imageUrl;
}
