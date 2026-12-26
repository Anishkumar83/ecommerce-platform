import { Component, computed, input } from '@angular/core';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../icon/icon.component';
import { SkeletonComponent } from '../skeleton/skeleton.component';
import { CountUpComponent } from './count-up.component';

const W = 100;
const H = 32;

/** One headline figure, linked to the list behind it, with its own small trend when there is one. */
@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [RouterModule, IconComponent, SkeletonComponent, CountUpComponent],
  template: `
    <a class="card" [class]="'card ' + tone()" [routerLink]="route()" [queryParams]="queryParams()">
      <span class="top">
        <app-icon [name]="icon()" [size]="18" />
        <span class="label">{{ label() }}</span>
        <app-icon class="go" name="arrow-right" />
      </span>
      @if (value() === undefined || value() === null) {
        <app-skeleton width="72px" height="38px" />
      } @else {
        <span class="value"><app-count-up [value]="value()!" [suffix]="suffix()" /></span>
      }
      <span class="hint">{{ hint() }}</span>
      @if (spark(); as s) {
        <svg class="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
          <path class="fill" [attr.d]="s.area" />
          <path class="line" [attr.d]="s.line" />
        </svg>
      }
    </a>
  `,
  styles: [
    `
      :host { display: block; min-width: 0; --tone: var(--chart-1); }
      .card {
        position: relative;
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: 148px;
        padding: var(--space-5);
        border: 1px solid var(--border-default);
        border-radius: var(--radius-xl);
        background: var(--bg-surface);
        color: var(--text-primary);
        overflow: hidden;
        transition: transform var(--transition-spring), box-shadow var(--transition-normal), border-color var(--transition-normal);
      }
      .card.warning { --tone: var(--status-suspended); }
      .card.danger { --tone: var(--color-danger); }
      .card.success { --tone: var(--color-success); }
      .card:hover { transform: translateY(-4px); border-color: var(--tone); box-shadow: var(--shadow-lift); color: var(--text-primary); }
      .card:active { transform: translateY(-1px); }
      .top { display: flex; align-items: center; gap: var(--space-2); color: var(--tone); }
      .label { flex: 1; color: var(--text-secondary); font-size: var(--font-size-sm); font-weight: 550; }
      .go { opacity: 0; transform: translateX(-8px); transition: opacity var(--transition-normal), transform var(--transition-spring); }
      .card:hover .go, .card:focus-visible .go { opacity: 1; transform: none; }
      .value {
        margin-top: var(--space-3);
        font-size: 2.5rem;
        font-weight: 680;
        font-stretch: 84%;
        line-height: 1;
        letter-spacing: -0.02em;
      }
      .warning .value, .danger .value { color: var(--tone); }
      app-skeleton { margin-top: var(--space-3); }
      .hint { position: relative; z-index: 1; margin-top: var(--space-2); color: var(--text-muted); font-size: var(--font-size-sm); }
      .spark { position: absolute; right: 0; bottom: 0; width: 46%; height: 52px; animation: wipeIn 900ms 250ms var(--ease-out) backwards; }
      .spark .line { fill: none; stroke: var(--tone); stroke-width: 2; vector-effect: non-scaling-stroke; }
      .spark .fill { fill: var(--tone); opacity: 0.1; transition: opacity var(--transition-normal); }
      .card:hover .fill { opacity: 0.22; }
      @media (max-width: 640px) {
        .card { min-height: 0; padding: var(--space-4); }
        .top { align-items: flex-start; }
        .label { line-height: 1.3; }
        .value { font-size: 2.1rem; }
        .go, .spark { display: none; }
      }
    `,
  ],
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<number | null | undefined>();
  readonly icon = input.required<string>();
  readonly route = input<string>();
  readonly queryParams = input<Record<string, string>>();
  readonly suffix = input<string>('');
  /** A supporting fact from the same data. */
  readonly hint = input<string>('');
  readonly trend = input<number[]>();
  readonly tone = input<'default' | 'warning' | 'danger' | 'success'>('default');

  readonly spark = computed(() => {
    const values = this.trend();
    if (!values || values.length < 2 || Math.max(...values) === 0) return null;
    const min = Math.min(...values);
    const range = Math.max(...values) - min || 1;
    const points = values.map((v, i) => [(i / (values.length - 1)) * W, H - 3 - ((v - min) / range) * (H - 8)]);
    const line = 'M' + points.map((p) => p.map((n) => n.toFixed(1)).join(',')).join('L');
    return { line, area: `${line}L${W},${H}L0,${H}Z` };
  });
}
