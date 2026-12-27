import { Component, computed, input, output } from '@angular/core';
import { ProductSize, sizeName } from '../core/models';

/** Which size? Sold out ones stay visible, crossed out, so nobody wonders whether they exist. */
@Component({
  selector: 'shop-sizes',
  template: `
    <fieldset [class.asked]="asked()">
      <legend>{{ title() }}@if (chosen(); as c) { <b>{{ name(c) }}</b> }</legend>
      <div>
        @for (s of sizes(); track s.sizeCode) {
          <label [class.on]="s.sizeCode === chosen()" [class.out]="!s.inStock">
            <input type="radio" name="size" [value]="s.sizeCode" [checked]="s.sizeCode === chosen()" [disabled]="!s.inStock" [attr.aria-label]="name(s.sizeCode) + (s.inStock ? '' : ', sold out')" (change)="picked.emit(s.sizeCode)" />
            <span aria-hidden="true">{{ name(s.sizeCode) }}</span>
          </label>
        }
      </div>
      <p role="alert">{{ asked() ? 'Choose a size first.' : '' }}</p>
    </fieldset>
  `,
  styles: [
    `
      fieldset { margin: 0; padding: 0; border: 0; }
      legend { padding: 0; color: var(--text-secondary); } legend b { margin-left: var(--space-2); color: var(--text-primary); font-weight: 600; }
      div { display: flex; flex-wrap: wrap; gap: var(--space-2); margin-top: var(--space-2); }
      label { position: relative; display: grid; place-items: center; min-width: 42px; height: 40px; padding-inline: var(--space-3); overflow: hidden; border: 1px solid var(--border-strong); font-size: var(--font-size-sm); font-weight: 550; font-variant-numeric: tabular-nums; cursor: pointer; isolation: isolate; transition: color 240ms, border-color 240ms, scale 240ms var(--swift); }
      /* The chosen one fills from below, like the buttons. */
      label::before { content: ''; position: absolute; inset: -1px; z-index: -1; background: var(--text-primary); transform: translateY(102%); transition: transform 380ms var(--swift); }
      label:hover:not(.out) { border-color: var(--text-primary); } label:active:not(.out) { scale: 0.94; }
      .on { border-color: var(--text-primary); color: var(--bg-surface); } .on::before { transform: none; }
      .out { color: var(--text-muted); cursor: default; background: linear-gradient(to top right, transparent calc(50% - 1px), var(--border-strong) calc(50% - 1px), var(--border-strong) 50%, transparent 50%); }
      input { position: absolute; inset: 0; opacity: 0; cursor: inherit; }
      label:has(:focus-visible) { outline: 2px solid var(--border-focus); outline-offset: 3px; }
      p { min-height: 1.5em; margin-top: var(--space-2); color: var(--color-danger); font-size: var(--font-size-md); } p:empty { min-height: 0; margin: 0; }
      @media (hover: none) { label { min-width: 48px; height: 46px; } }
      .asked div { animation: ask 460ms var(--swift); } .asked label:not(.out) { border-color: var(--color-danger); }
      @keyframes ask { 20% { transform: translateX(-9px); } 45% { transform: translateX(7px); } 70% { transform: translateX(-4px); } }
    `,
  ],
})
export class SizesComponent {
  readonly sizes = input.required<ProductSize[]>();
  readonly chosen = input<string>();
  /** Somebody tried to buy without choosing. */
  readonly asked = input(false);
  readonly picked = output<string>();
  readonly name = sizeName;
  /** Shoe numbers differ around the world, so they say which ones they are. */
  readonly title = computed(() => (this.sizes().some((s) => Number(s.sizeCode) > 40) ? 'Size (EU)' : 'Size'));
}
