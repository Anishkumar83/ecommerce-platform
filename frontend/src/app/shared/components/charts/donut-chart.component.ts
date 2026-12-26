import { Component, computed, input, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { donutArcs } from './chart-math';

export interface ChartSlice {
  label: string;
  value: number;
  color: string;
  route?: string;
  queryParams?: Record<string, string>;
}

/** Shares of a whole. The legend carries every name and number, and hovering either side highlights both. */
@Component({
  selector: 'app-donut-chart',
  standalone: true,
  imports: [RouterModule],
  template: `
    <div class="ring">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle class="track" cx="60" cy="60" r="48" />
        @for (arc of arcs(); track arc.label) {
          <circle
            class="arc" cx="60" cy="60" r="48" pathLength="100"
            [class.dim]="active() && active() !== arc.label"
            [class.on]="active() === arc.label"
            [style.stroke]="arc.color"
            [style.stroke-dasharray]="arc.length + ' 100'"
            [style.stroke-dashoffset]="-arc.offset"
            (pointerenter)="active.set(arc.label)" (pointerleave)="active.set('')"
          />
        }
      </svg>
      <div class="centre"><b>{{ centre().value }}</b><span>{{ centre().label }}</span></div>
    </div>
    <ul>
      @for (slice of slices(); track slice.label) {
        <li (pointerenter)="active.set(slice.label)" (pointerleave)="active.set('')" [class.on]="active() === slice.label">
          <i [style.background]="slice.color"></i>
          @if (slice.route) {
            <a [routerLink]="slice.route" [queryParams]="slice.queryParams">{{ slice.label }}</a>
          } @else {
            <span>{{ slice.label }}</span>
          }
          <b>{{ slice.value }}</b>
          <small>{{ share(slice.value) }}%</small>
        </li>
      }
    </ul>
  `,
  styles: [
    `
      :host { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-5) var(--space-6); }
      .ring { position: relative; flex: none; width: 168px; height: 168px; margin-inline: auto; }
      svg { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
      circle { fill: none; stroke-width: 13; }
      .track { stroke: var(--bg-inset); }
      .arc { cursor: pointer; animation: sweepIn 900ms var(--ease-out) backwards; transition: opacity var(--transition-normal), stroke-width var(--transition-spring); }
      .arc.dim { opacity: 0.28; }
      .arc.on { stroke-width: 17; }
      .centre { position: absolute; inset: 26px; display: grid; align-content: center; justify-items: center; text-align: center; pointer-events: none; }
      .centre b { font-size: 2.1rem; font-weight: 680; font-stretch: 84%; line-height: 1; }
      .centre span { margin-top: 4px; color: var(--text-muted); font-size: var(--font-size-xs); line-height: 1.25; }
      ul { flex: 1 1 190px; min-width: 0; margin: 0; padding: 0; list-style: none; }
      li { position: relative; display: flex; align-items: center; gap: var(--space-2); padding: 7px 8px; border-radius: var(--radius-md); transition: background var(--transition-fast); }
      li.on { background: var(--bg-surface-hover); }
      i { flex: none; width: 10px; height: 10px; border-radius: 3px; }
      li a, li span { flex: 1; min-width: 0; color: var(--text-primary); }
      li a::after { content: ''; position: absolute; inset: 0; }
      li b { font-weight: 650; font-variant-numeric: tabular-nums; }
      small { width: 34px; text-align: right; color: var(--text-muted); font-size: var(--font-size-xs); font-variant-numeric: tabular-nums; }
    `,
  ],
})
export class DonutChartComponent {
  readonly slices = input.required<ChartSlice[]>();
  /** Names the total in the middle, such as "parties". */
  readonly unit = input.required<string>();
  readonly active = signal('');

  readonly total = computed(() => this.slices().reduce((sum, s) => sum + s.value, 0));
  readonly arcs = computed(() => {
    const arcs = donutArcs(this.slices().map((s) => s.value));
    return this.slices().map((s, i) => ({ ...s, ...arcs[i] })).filter((a) => a.length);
  });
  readonly centre = computed(() => {
    const slice = this.slices().find((s) => s.label === this.active());
    return slice ? { value: slice.value, label: slice.label } : { value: this.total(), label: this.unit() };
  });

  share(value: number): number {
    return this.total() ? Math.round((value / this.total()) * 100) : 0;
  }
}
