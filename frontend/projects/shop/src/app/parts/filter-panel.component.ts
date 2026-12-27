import { Component, input, output } from '@angular/core';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { Change, toggled } from '../core/filters';
import { Facet, Facets } from '../core/models';
import { PriceRangeComponent } from './price-range.component';

/** Everything the products can be narrowed down by. It only reports what was chosen; the address remembers it. */
@Component({
  selector: 'shop-filter-panel',
  imports: [IconComponent, PriceRangeComponent],
  template: `
    @for (a of facets().attributes; track a.referenceId) {
      <details class="fold" [open]="$index < 4">
        <summary>{{ a.name }}<app-icon name="plus" [size]="14" /></summary>
        <div role="group" [attr.aria-label]="a.name" [class.colours]="colours(a)" [class.boxes]="brief(a)">
          @for (o of a.options; track o.referenceId) {
            <label [class.on]="options().includes(o.referenceId)" [class.none]="!o.count">
              <input type="checkbox" [class.shade]="colours(a)" [class.mixed]="!o.colorHex" [style.--shade]="o.colorHex" [checked]="options().includes(o.referenceId)" (change)="changed.emit({ options: toggled(options(), o.referenceId) })" />
              <span [class.long]="o.name.length > 4">{{ o.name }}</span>
              @for (n of [o.count]; track n) { <small>{{ n }}</small> }
            </label>
          }
        </div>
      </details>
    }
    @if (facets().currencyCode; as code) {
      @if ((facets().maxPrice ?? 0) > (facets().minPrice ?? 0)) {
        <details class="fold" open>
          <summary>Price<app-icon name="plus" [size]="14" /></summary>
          <div role="group" aria-label="Price">
            <shop-price-range [lowest]="facets().minPrice!" [highest]="facets().maxPrice!" [currency]="code" [min]="min()" [max]="max()" (changed)="changed.emit($event)" />
          </div>
        </details>
      }
    }
  `,
  styles: [
    `
      :host { display: block; border-top: 1px solid var(--border-default); }
      div { padding-bottom: var(--space-3); } .fold { font-size: var(--font-size-sm); } summary { padding-block: 10px; }
      .colours { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: var(--space-2); }
      .colours label { gap: var(--space-2); }
      label { display: flex; align-items: center; gap: var(--space-2); min-height: 28px; min-width: 0; color: var(--text-secondary); cursor: pointer; transition: color 200ms; }
      label:hover, .on { color: var(--text-primary); } .on span { font-weight: 600; } .none { opacity: 0.55; }
      label span { min-width: 0; overflow-wrap: break-word; hyphens: auto; transition: translate 360ms var(--swift); } label:hover span { translate: 4px; }
      small { margin-left: auto; color: var(--text-muted); font-size: 0.75rem; font-variant-numeric: tabular-nums; animation: roll 420ms var(--swift); }
      /* Sizes are short enough to stand in boxes, five in a row. */
      .boxes { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 4px; }
      .boxes label { position: relative; justify-content: center; min-height: 32px; border: 1px solid var(--border-default); font-variant-numeric: tabular-nums; } .boxes label:has(span.long) { grid-column: span 2; }
      .boxes label:hover { border-color: var(--text-primary); } .boxes label:hover span { translate: none; } .boxes .on { border-color: var(--text-primary); background: var(--text-primary); color: var(--bg-surface); } .boxes label:has(:focus-visible) { outline: 2px solid var(--border-focus); outline-offset: 2px; }
      .boxes input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; } /* Announced, not shown: the names need the room. */
      :is(.boxes, .colours) small { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      @keyframes roll { from { opacity: 0; transform: translateY(10px); } }
      /* A sheet of colour rises into the box, as it does on the buttons. */
      input { appearance: none; position: relative; flex: none; width: 15px; height: 15px; border: 1px solid var(--border-strong); background: linear-gradient(var(--color-primary), var(--color-primary)) 0 100% / 100% 0 no-repeat; cursor: pointer; transition: background-size 300ms var(--swift), border-color 200ms, box-shadow 300ms var(--swift), scale 300ms var(--swift); }
      label:hover input { border-color: var(--color-primary); }
      input:checked { border-color: var(--color-primary); background-size: 100% 100%; }
      input:not(.shade)::after { content: ''; position: absolute; left: 4px; top: 1px; width: 5px; height: 8px; border: solid var(--on-primary); border-width: 0 2px 2px 0; rotate: 42deg; scale: 0; transition: scale 260ms 100ms var(--swift); }
      input:checked::after { scale: 1; }
      .shade { width: 17px; height: 17px; background: var(--shade); }
      .shade.mixed { background: linear-gradient(135deg, var(--bg-inset) 50%, var(--border-strong) 50%); }
      .shade:checked { scale: 0.7; box-shadow: 0 0 0 3px var(--bg-surface), 0 0 0 5px var(--color-primary); }
      @media (hover: none) { label, .boxes label { min-height: 44px; font-size: 0.9375rem; } input:not(.boxes input), .shade { width: 22px; height: 22px; } input:not(.shade)::after { left: 7px; top: 3px; width: 6px; height: 11px; } }
      @media (forced-colors: active) { input { appearance: auto; } input::after { display: none; } }
    `,
  ],
})
export class FilterPanelComponent {
  readonly facets = input.required<Facets>();
  readonly options = input.required<string[]>();
  readonly min = input<number>();
  readonly max = input<number>();
  readonly changed = output<Change>();
  readonly toggled = toggled;

  /** Sizes and other very short names, but for one at most ("One size"). */
  brief(attribute: Facet): boolean {
    const long = attribute.options.filter((o) => o.name.length > 4).length;
    return attribute.options.length > 3 && long < 2 && !this.colours(attribute);
  }

  colours(attribute: Facet): boolean {
    return attribute.options.some((o) => o.colorHex);
  }
}
