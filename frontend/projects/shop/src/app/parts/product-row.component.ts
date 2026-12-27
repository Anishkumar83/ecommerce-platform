import { Component, computed, ElementRef, input, output, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { HomeSection } from '../core/models';
import { CountdownComponent } from './countdown.component';
import { ProductCardComponent } from './product-card.component';

/** Products under a heading: to slide through, or all at once. */
@Component({
  selector: 'shop-product-row',
  imports: [RouterLink, CountdownComponent, IconComponent, ProductCardComponent],
  template: `
    <div class="section-head">
      <div>
        <h2>{{ section().title || 'Products' }}</h2>
        @if (section().subtitle) { <p>{{ section().subtitle }}</p> }
      </div>
      <div class="side">
        @if (ends(); as end) { <shop-countdown [until]="end" (over)="over.emit()" /> }
        @if (rail()) {
          <button type="button" class="round" aria-label="Back" (click)="slide(-1)"><app-icon name="arrow-left" [size]="16" /></button>
          <button type="button" class="round" aria-label="Further" (click)="slide(1)"><app-icon name="arrow-right" [size]="16" /></button>
        } @else if (more(); as m) {
          <a class="link" routerLink="/search" [queryParams]="m">See all</a>
        }
      </div>
    </div>
    <div #track [class.rail]="rail()" [class.shelf]="!rail()">
      @for (p of section().products ?? []; track p.referenceId) { <shop-product-card [class.spare]="$index >= whole()" [product]="p" /> }
      @if (rail() && more(); as m) { <a class="end" routerLink="/search" [queryParams]="m"><span>See all</span><app-icon name="arrow-right" [size]="20" /></a> }
    </div>
  `,
  styles: [`
    :host { display: block; }
    p { margin-top: 2px; color: var(--text-muted); } .side { display: flex; align-items: center; gap: var(--space-2); } shop-countdown { margin-right: var(--space-4); }
    .rail { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 6 * var(--space-4)) / 6.4); gap: var(--space-4); overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
    .rail > * { scroll-snap-align: start; }
    .end { display: grid; place-content: center; justify-items: center; gap: var(--space-3); aspect-ratio: 3 / 4; background: var(--color-primary-light); font: 400 1.1rem var(--font-display); transition: background 300ms, color 300ms; }
    .end:hover { background: var(--color-primary); color: var(--on-primary); } .end app-icon { transition: translate 400ms var(--swift); } .end:hover app-icon { translate: 6px; }
    @media (min-width: 1081px) { .spare { display: none; } } .side .round { width: 32px; height: 32px; }
    @media (max-width: 1080px) { .rail { grid-auto-columns: calc((100% - 4 * var(--space-4)) / 4.4); } }
    @media (max-width: 860px) { .rail { grid-auto-columns: 40%; gap: var(--space-2); margin-inline: calc(-1 * var(--space-4)); padding-inline: var(--space-4); scroll-padding-inline: var(--space-4); } .side .round { display: none; } }
  `],
})
export class ProductRowComponent {
  readonly section = input.required<HomeSection>();
  /** A deal has just ended, so the prices shown are old. */
  readonly over = output<void>();
  readonly rail = computed(() => this.section().content.layout !== 'GRID');
  /** When the first of the deals ends. */
  readonly ends = computed(() =>
    this.section().content.source !== 'DEALS' ? null : (this.section().products ?? []).map((p) => p.dealEndsAt).filter((t) => !!t).sort((a, b) => Date.parse(a!) - Date.parse(b!))[0],
  );
  /** How many fill whole rows of six. The rest is left to "See all" on wide screens. */
  readonly whole = computed(() => {
    const count = this.section().products?.length ?? 0;
    return this.rail() || count < 6 || !this.more() ? count : count - (count % 6);
  });
  readonly more = computed((): Record<string, string> | null => {
    const c = this.section().content;
    switch (c.source) {
      case 'DEALS': return { deals: '1' };
      case 'TRENDING': return { sort: 'TRENDING' };
      case 'CATEGORY': return { category: c.categoryReferenceId! };
      case 'OPTION': return { options: c.optionReferenceId! };
      case 'NEWEST': return {};
      default: return null;
    }
  });
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  slide(direction: 1 | -1): void {
    const track = this.track().nativeElement;
    track.scrollBy({ left: direction * track.clientWidth * 0.8, behavior: 'smooth' });
  }
}
