import { DatePipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { niceMax, smoothPath } from './chart-math';

export interface TrendSeries {
  name: string;
  /** A CSS colour, normally a token such as `var(--chart-1)`. */
  color: string;
  values: number[];
  /** Fills the space under the line. Use it for the main series only. */
  area?: boolean;
}

const RANGES = [7, 14, 30];

/** Daily values as lines, with a range switch and a readout that follows the pointer or arrow keys. */
@Component({
  selector: 'app-trend-chart',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="head">
      <div>
        <h2>{{ title() }}</h2>
        <ul class="legend">
          @for (s of visible(); track s.name) {
            <li><i [style.background]="s.color"></i>{{ s.name }} <b>{{ s.total.toLocaleString('en-US') }}</b></li>
          }
        </ul>
      </div>
      <div class="segmented" role="group" aria-label="Period">
        @for (r of ranges; track r) {
          <button type="button" [attr.aria-pressed]="range() === r" (click)="range.set(r); active.set(null)">{{ r }} days</button>
        }
      </div>
    </div>
    <div class="chart-row" [style.height.px]="height()">
      <div class="axis" aria-hidden="true">
        @for (tick of ticks(); track $index) { <span [style.bottom.%]="(tick / max()) * 100">{{ tick }}</span> }
      </div>
      <div
        class="plot"
        tabindex="0"
        role="img"
        [attr.aria-label]="title() + ', last ' + range() + ' days. Use the arrow keys to read each day.'"
        (pointermove)="onMove($event)"
        (pointerleave)="active.set(null)"
        (blur)="active.set(null)"
        (keydown)="onKey($event)"
      >
        @for (tick of ticks(); track $index) { <span class="grid" [style.bottom.%]="(tick / max()) * 100"></span> }
        @for (r of [range()]; track r) {
          @if (bars()) {
            <div class="columns">
              @for (day of shownDays(); track day; let i = $index) {
                <span class="column" [class.on]="active() === i">
                  @for (s of visible(); track s.name) {
                    <i [style.height.%]="(s.values[i] / max()) * 100" [style.background]="s.color" [style.animation-delay.ms]="i * 14"></i>
                  }
                </span>
              }
            </div>
          } @else {
            <svg viewBox="0 0 100 100" preserveAspectRatio="none">
              @for (s of visible(); track s.name) {
                @if (s.area) { <path class="area" [attr.d]="s.areaPath" [style.fill]="s.color" /> }
                <path class="line" [attr.d]="s.path" [style.stroke]="s.color" />
              }
            </svg>
          }
        }
        @if (active() !== null) {
          @if (!bars()) {
            <span class="cross" [style.left.%]="xOf(active()!)"></span>
            @for (s of visible(); track s.name) {
              <span class="dot" [style.left.%]="xOf(active()!)" [style.bottom.%]="(s.values[active()!] / max()) * 100" [style.background]="s.color"></span>
            }
          }
          <div class="tip" [class.flip]="xOf(active()!) > 60" [style.left.%]="xOf(active()!)" aria-live="polite">
            <span class="day">{{ shownDays()[active()!] | date: 'EEE d MMM' }}</span>
            @for (s of visible(); track s.name) {
              <span class="row"><i [style.background]="s.color"></i>{{ s.name }}<b>{{ s.values[active()!] }}</b></span>
            }
          </div>
        }
      </div>
    </div>
    <div class="days" aria-hidden="true">
      <span>{{ shownDays()[0] | date: 'd MMM' }}</span>
      <span>{{ shownDays()[middle()] | date: 'd MMM' }}</span>
      <span>{{ lastDayLabel() }}</span>
    </div>
  `,
  styles: [
    `
      :host { display: block; min-width: 0; }
      .head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: var(--space-3); }
      h2 { font-size: var(--font-size-md); font-weight: 620; color: var(--text-primary); }
      .legend { display: flex; flex-wrap: wrap; gap: var(--space-1) var(--space-4); margin: 4px 0 0; padding: 0; list-style: none; font-size: var(--font-size-sm); color: var(--text-secondary); }
      .legend b, .row b { color: var(--text-primary); font-weight: 650; }
      i { display: inline-block; width: 10px; height: 3px; margin-right: 6px; border-radius: 2px; vertical-align: middle; }
      .chart-row { display: flex; margin-top: var(--space-5); }
      .axis { position: relative; width: 30px; font-size: var(--font-size-xs); color: var(--text-muted); font-variant-numeric: tabular-nums; }
      .axis span { position: absolute; left: 0; transform: translateY(50%); }
      .plot { position: relative; flex: 1; min-width: 0; cursor: crosshair; touch-action: pan-y; }
      .grid { position: absolute; left: 0; right: 0; height: 1px; background: var(--border-subtle); }
      svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; animation: wipeIn 1000ms var(--ease-out) backwards; }
      .line { fill: none; stroke-width: 2.25; stroke-linejoin: round; stroke-linecap: round; vector-effect: non-scaling-stroke; }
      .area { opacity: 0.14; }
      .columns { position: absolute; inset: 0; display: flex; }
      .column { flex: 1; display: flex; align-items: flex-end; justify-content: center; gap: 2px; min-width: 0; padding: 0 1px; border-radius: 3px 3px 0 0; }
      .column.on { background: var(--color-primary-light); }
      .column i { flex: 0 1 9px; width: auto; height: auto; margin: 0; border-radius: 3px 3px 0 0; transform-origin: bottom; animation: growY 600ms var(--ease-out) backwards; }
      .cross { position: absolute; top: 0; bottom: 0; width: 1px; background: var(--border-strong); }
      .dot { position: absolute; width: 11px; height: 11px; margin: 0 0 -5.5px -5.5px; border: 2px solid var(--bg-surface); border-radius: 50%; }
      .cross, .dot, .tip { pointer-events: none; transition: left 90ms linear, bottom 90ms linear; }
      .tip {
        position: absolute; top: -8px; z-index: 5; display: grid; gap: 4px; min-width: 150px; margin-left: 14px; padding: 10px 12px;
        border: 1px solid var(--border-strong); border-radius: var(--radius-lg); background: var(--bg-surface); box-shadow: var(--shadow-lg);
        color: var(--text-secondary); font-size: var(--font-size-sm); white-space: nowrap; animation: fadeIn 120ms;
      }
      .tip.flip { margin-left: -14px; transform: translateX(-100%); }
      .day { color: var(--text-primary); font-weight: 620; }
      .row { display: flex; align-items: center; }
      .row b { margin-left: auto; padding-left: var(--space-4); }
      .days { display: flex; justify-content: space-between; margin: var(--space-2) 0 0 30px; font-size: var(--font-size-xs); color: var(--text-muted); }
    `,
  ],
})
export class TrendChartComponent {
  readonly title = input.required<string>();
  /** yyyy-MM-dd, oldest first, one for each value. */
  readonly days = input.required<string[]>();
  readonly series = input.required<TrendSeries[]>();
  readonly height = input<number>(190);
  /** Side-by-side bars. Use for small daily counts, where a curve would suggest values that never happened. */
  readonly bars = input<boolean>(false);
  /** Running totals such as "all parties" read as their latest value, not a sum. */
  readonly cumulative = input<boolean>(false);

  readonly ranges = RANGES;
  readonly range = signal(30);
  readonly active = signal<number | null>(null);

  readonly shownDays = computed(() => this.days().slice(-this.range()));
  readonly middle = computed(() => Math.floor((this.shownDays().length - 1) / 2));
  readonly lastDayLabel = computed(() => {
    const last = this.shownDays().at(-1);
    if (!last) return '';
    const now = new Date();
    const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    return last === today ? 'Today' : (new DatePipe('en-US').transform(last, 'd MMM') ?? '');
  });
  readonly max = computed(() => niceMax(Math.max(1, ...this.series().flatMap((s) => s.values.slice(-this.range())))));
  readonly ticks = computed(() => [0, this.max() / 2, this.max()]);
  readonly visible = computed(() =>
    this.series().map((s) => {
      const values = s.values.slice(-this.range());
      const points = values.map((v, i): [number, number] => [this.xOf(i), 100 - (v / this.max()) * 100]);
      const path = smoothPath(points);
      const total = this.cumulative() ? (values.at(-1) ?? 0) : values.reduce((a, b) => a + b, 0);
      return { ...s, values, path, areaPath: path ? `${path}L100,100L0,100Z` : '', total };
    }),
  );

  xOf(index: number): number {
    const n = this.shownDays().length;
    if (this.bars()) return ((index + 0.5) / n) * 100;
    return n > 1 ? (index / (n - 1)) * 100 : 50;
  }

  onMove(event: PointerEvent): void {
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const share = (event.clientX - box.left) / (box.width || 1);
    const n = this.shownDays().length;
    this.setActive(this.bars() ? Math.floor(share * n) : Math.round(share * (n - 1)));
  }

  onKey(event: KeyboardEvent): void {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const step = event.key === 'ArrowLeft' ? -1 : 1;
    this.setActive((this.active() ?? this.shownDays().length - (step < 0 ? 0 : 1)) + step);
  }

  private setActive(index: number): void {
    const last = this.shownDays().length - 1;
    if (last >= 0) this.active.set(Math.max(0, Math.min(last, index)));
  }
}
