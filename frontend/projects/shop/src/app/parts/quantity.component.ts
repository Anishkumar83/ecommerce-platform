import { Component, input, output } from '@angular/core';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';

@Component({
  selector: 'shop-quantity',
  imports: [IconComponent],
  host: { role: 'group', '[attr.aria-label]': '"Quantity of " + of()' },
  template: `
    <button type="button" aria-label="One less" [disabled]="value() <= 1" (click)="changed.emit(value() - 1)"><app-icon name="minus" /></button>
    <output aria-live="polite">@for (n of [value()]; track n) { <span>{{ n }}</span> }</output>
    <button type="button" aria-label="One more" [disabled]="value() >= max()" (click)="changed.emit(value() + 1)"><app-icon name="plus" /></button>
  `,
  styles: [
    `
      :host { display: inline-flex; align-items: center; border: 1px solid var(--border-strong); }
      button { display: grid; place-items: center; width: 36px; height: 42px; transition: background 200ms, scale 200ms var(--swift); border: 0; background: none; color: var(--color-primary); cursor: pointer; }
      button:hover:not(:disabled) { background: var(--color-primary-light); }
      button:active:not(:disabled) { scale: 0.85; }
      button:disabled { color: var(--border-strong); cursor: default; }
      @media (hover: none) { button { width: 42px; height: 46px; } }
      output { min-width: 24px; text-align: center; font-weight: 620; font-variant-numeric: tabular-nums; overflow: hidden; }
      output span { display: block; animation: roll 260ms var(--swift); }
      @keyframes roll { from { transform: translateY(80%); opacity: 0; } }
    `,
  ],
})
export class QuantityComponent {
  readonly value = input.required<number>();
  readonly max = input(99);
  readonly of = input('');
  readonly changed = output<number>();
}
