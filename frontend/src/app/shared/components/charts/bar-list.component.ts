import { Component, computed, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ChartSlice } from './donut-chart.component';

/** Ranked horizontal bars. Every bar is labelled, so one colour is enough. */
@Component({
  selector: 'app-bar-list',
  standalone: true,
  imports: [RouterModule],
  template: `
    @for (row of rows(); track row.label; let i = $index) {
      <a class="row" [routerLink]="row.route" [queryParams]="row.queryParams" [class.plain]="!row.route">
        <span class="name">{{ row.label }}</span>
        <b>{{ prefix() }}{{ row.value.toLocaleString('en-US', digits()) }}</b>
        <span class="track"><span [style.width.%]="row.width" [style.background]="row.color" [style.animation-delay.ms]="i * 60"></span></span>
      </a>
    }
  `,
  styles: [
    `
      :host { display: grid; gap: 2px; }
      .row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px var(--space-3); padding: 9px 10px; border-radius: var(--radius-md); color: var(--text-primary); transition: background var(--transition-fast); }
      .row:hover { background: var(--bg-surface-hover); color: var(--text-primary); }
      .plain { cursor: default; }
      .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      b { font-weight: 650; font-variant-numeric: tabular-nums; }
      .track { grid-column: 1 / -1; height: 8px; border-radius: 4px; background: var(--bg-inset); overflow: hidden; }
      .track span { display: block; height: 100%; border-radius: 0 4px 4px 0; transform-origin: left; animation: growX 700ms var(--ease-out) backwards; transition: filter var(--transition-normal); }
      .row:hover .track span { filter: brightness(1.15); }
    `,
  ],
})
export class BarListComponent {
  readonly items = input.required<ChartSlice[]>();
  readonly prefix = input<string>('');
  /** Money shows cents, counts do not. */
  readonly digits = computed(() => (this.prefix() === '$' ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {}));
  readonly rows = computed(() => {
    const max = Math.max(1, ...this.items().map((i) => i.value));
    return this.items().map((i) => ({ ...i, width: (i.value / max) * 100 }));
  });
}
