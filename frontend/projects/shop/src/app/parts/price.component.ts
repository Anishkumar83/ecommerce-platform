import { CurrencyPipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { percentOff } from '../core/links';
import { Product } from '../core/models';

/** What it costs right now. During a deal also what it costs otherwise. */
@Component({
  selector: 'shop-price',
  imports: [CurrencyPipe],
  template: `
    @if (product().ordinaryPrice; as ordinary) {
      <span class="sr-only">Deal price </span><b>{{ product().price | currency: product().currencyCode : 'symbol' : '1.0-2' }}</b>
      <span class="sr-only">, otherwise </span><s>{{ ordinary | currency: product().currencyCode : 'symbol' : '1.0-2' }}</s>
      @if (off() > 0) { <i>{{ off() }}% off</i> }
    } @else {
      {{ product().price | currency: product().currencyCode : 'symbol' : '1.0-2' }}
    }
  `,
  styles: [`
    :host { display: inline-flex; flex-wrap: wrap; align-items: baseline; gap: 0 0.5em; font-variant-numeric: tabular-nums; }
    b { color: var(--color-primary); font-weight: 650; } s { color: var(--text-muted); font-size: 0.86em; font-weight: 400; } i { font-size: 0.86em; font-style: normal; font-weight: 600; color: var(--color-primary); }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  `],
})
export class PriceComponent {
  readonly product = input.required<Pick<Product, 'price' | 'ordinaryPrice' | 'currencyCode'>>();
  readonly off = computed(() => percentOff(this.product().price, this.product().ordinaryPrice ?? this.product().price));
}
