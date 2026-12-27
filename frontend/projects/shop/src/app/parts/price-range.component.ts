import { CurrencyPipe } from '@angular/common';
import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { Change } from '../core/filters';

/** Two handles on one line. The products follow once a handle is let go, not on every step. */
@Component({
  selector: 'shop-price-range',
  imports: [CurrencyPipe],
  template: `
    <p aria-hidden="true"><b>{{ from() | currency: currency() : 'symbol' : '1.0-0' }}</b><b>{{ to() | currency: currency() : 'symbol' : '1.0-0' }}</b></p>
    <div class="track" [style.--from]="share(from())" [style.--to]="share(to())">
      <i></i>
      <input #low type="range" aria-label="Lowest price" [class.above]="from() > (floor() + ceiling()) / 2" [min]="floor()" [max]="ceiling()" [value]="from()" [attr.aria-valuetext]="from() | currency: currency() : 'symbol' : '1.0-0'"
        (input)="from.set(clamp(low, floor(), to()))" (change)="commit()" />
      <input #high type="range" aria-label="Highest price" [min]="floor()" [max]="ceiling()" [value]="to()" [attr.aria-valuetext]="to() | currency: currency() : 'symbol' : '1.0-0'"
        (input)="to.set(clamp(high, from(), ceiling()))" (change)="commit()" />
    </div>
  `,
  styles: [
    `
      :host { display: block; }
      p { display: flex; justify-content: space-between; font-variant-numeric: tabular-nums; } b { font-weight: 550; }
      .track { position: relative; height: 44px; }
      .track::before, i { content: ''; position: absolute; top: 21px; height: 2px; }
      .track::before { inset-inline: 0; background: var(--border-default); }
      i { left: calc(12px + var(--from) * (100% - 24px)); right: calc(12px + (1 - var(--to)) * (100% - 24px)); background: var(--color-primary); }
      input { appearance: none; position: absolute; inset: 0; width: 100%; height: 44px; margin: 0; background: none; pointer-events: none; }
      .above { z-index: 1; }
      input:focus-visible { outline-offset: 0; }
      /* The handle is a thin upright bar; the clear edge around it is there for fingers. */
      input::-webkit-slider-thumb { appearance: none; box-sizing: border-box; width: 24px; height: 44px; border: solid transparent; border-width: 10px 9px; background: var(--color-primary) padding-box; cursor: ew-resize; pointer-events: auto; transition: border-width 260ms var(--swift); }
      input::-moz-range-thumb { box-sizing: border-box; width: 24px; height: 44px; border: solid transparent; border-width: 10px 9px; border-radius: 0; background: var(--color-primary) padding-box; cursor: ew-resize; pointer-events: auto; transition: border-width 260ms var(--swift); }
      input::-webkit-slider-thumb:hover, input:active::-webkit-slider-thumb { border-width: 6px 8px; }
      input::-moz-range-thumb:hover { border-width: 6px 8px; }
    `,
  ],
})
export class PriceRangeComponent {
  readonly lowest = input.required<number>();
  readonly highest = input.required<number>();
  readonly currency = input.required<string>();
  readonly min = input<number>();
  readonly max = input<number>();
  readonly changed = output<Change>();

  readonly floor = computed(() => Math.floor(this.lowest()));
  readonly ceiling = computed(() => Math.ceil(this.highest()));
  readonly from = linkedSignal(() => this.within(this.min() ?? this.floor()));
  readonly to = linkedSignal(() => this.within(this.max() ?? this.ceiling()));

  share(price: number): number {
    return (price - this.floor()) / (this.ceiling() - this.floor() || 1);
  }

  /** The handles may meet but not pass each other. */
  clamp(handle: HTMLInputElement, least: number, most: number): number {
    const price = Math.min(most, Math.max(least, Number(handle.value)));
    handle.value = String(price);
    return price;
  }

  /** A handle at its end means no limit, so new products outside today's range still show. */
  commit(): void {
    this.changed.emit({ min: this.from() > this.floor() ? this.from() : null, max: this.to() < this.ceiling() ? this.to() : null });
  }

  private within(price: number): number {
    return Math.min(this.ceiling(), Math.max(this.floor(), price));
  }
}
