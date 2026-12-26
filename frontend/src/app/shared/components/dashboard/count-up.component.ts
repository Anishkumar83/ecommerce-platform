import { Component, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';

const DURATION_MS = 700;

/** Counts from the last value to the new one. Shows the number at once for people who prefer less motion. */
@Component({ selector: 'app-count-up', standalone: true, template: `{{ shown().toLocaleString('en-US') }}{{ suffix() }}` })
export class CountUpComponent {
  readonly value = input.required<number>();
  readonly suffix = input<string>('');
  readonly shown = signal(0);
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
    effect(() => {
      const target = this.value();
      untracked(() => this.run(this.shown(), target));
    });
  }

  private stop(): void {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  private run(from: number, to: number): void {
    this.stop();
    const still = typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;
    // A hidden tab never paints, so the count would stay at its first value.
    if (still || from === to || document.hidden) {
      this.shown.set(to);
      return;
    }
    let start: number | null = null;
    const step = (now: number) => {
      start ??= now;
      const t = Math.min((now - start) / DURATION_MS, 1);
      this.shown.set(Math.round(from + (to - from) * (1 - Math.pow(1 - t, 4))));
      this.frame = t < 1 ? requestAnimationFrame(step) : 0;
    };
    this.frame = requestAnimationFrame(step);
  }
}
