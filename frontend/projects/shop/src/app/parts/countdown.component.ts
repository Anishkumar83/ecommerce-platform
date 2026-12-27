import { Component, computed, effect, input, output, signal } from '@angular/core';
import { timeLeft } from '../core/links';

/** Counts down to a time that is really set, and says when it is reached. */
@Component({
  selector: 'shop-countdown',
  template: `@if (left(); as l) { <span>Ends in</span> <b role="timer">{{ l }}</b> }`,
  styles: [`:host { display: inline-flex; align-items: baseline; gap: 0.45em; color: var(--text-secondary); } b { color: var(--color-primary); font-weight: 650; font-variant-numeric: tabular-nums; }`],
})
export class CountdownComponent {
  readonly until = input.required<string>();
  readonly over = output<void>();
  private readonly now = signal(Date.now());
  readonly left = computed(() => timeLeft(this.until(), this.now()));

  constructor() {
    effect((onCleanup) => {
      this.until();
      const clock = setInterval(() => {
        this.now.set(Date.now());
        if (this.left()) return;
        clearInterval(clock);
        this.over.emit();
      }, 1000);
      onCleanup(() => clearInterval(clock));
    });
  }
}
