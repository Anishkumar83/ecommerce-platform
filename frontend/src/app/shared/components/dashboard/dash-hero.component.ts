import { Component, input } from '@angular/core';

/** The dark band that opens a dashboard: what the state is, what to do, and the main trend. */
@Component({
  selector: 'app-dash-hero',
  standalone: true,
  template: `
    <section class="hero">
      <div class="intro">
        <h1>{{ title() }}</h1>
        <p>{{ summary() }}</p>
        <div class="actions"><ng-content select="[actions]" /></div>
      </div>
      <div class="chart"><ng-content /></div>
    </section>
  `,
  styles: [
    `
      .hero {
        position: relative;
        display: grid;
        grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
        gap: var(--space-8) var(--space-10);
        padding: var(--space-8);
        border-radius: var(--radius-hero);
        background-color: var(--hero-bg);
        background-image: linear-gradient(var(--hero-line) 1px, transparent 1px),
          linear-gradient(90deg, var(--hero-line) 1px, transparent 1px);
        background-size: 44px 44px;
        background-position: -1px -1px;
        color: var(--hero-text);
        /* Charts inside pick these up. */
        --bg-surface: var(--hero-bg);
        --text-primary: #fff;
        --text-secondary: var(--hero-text);
        --text-muted: var(--hero-muted);
        --border-subtle: var(--hero-rule);
        --border-default: var(--hero-rule);
        --border-strong: var(--hero-control);
        --bg-surface-hover: var(--nav-bg-hover);
        --color-primary-light: var(--nav-bg-active);
        --color-primary: #fff;
      }
      .intro { display: flex; flex-direction: column; min-width: 0; }
      h1 {
        color: #fff;
        font-size: clamp(2rem, 3.6vw, 3.1rem);
        font-weight: 700;
        font-stretch: 82%;
        line-height: 1;
        letter-spacing: -0.02em;
        text-wrap: balance;
      }
      p { max-width: 42ch; margin-top: var(--space-4); font-size: var(--font-size-md); line-height: 1.55; }
      .actions { display: flex; flex-wrap: wrap; gap: var(--space-2); margin-top: auto; padding-top: var(--space-6); }
      .chart { min-width: 0; }
      @media (max-width: 960px) {
        .hero { grid-template-columns: minmax(0, 1fr); padding: var(--space-5); }
      }
    `,
  ],
})
export class DashHeroComponent {
  readonly title = input.required<string>();
  /** One or two sentences saying what the figures mean today. */
  readonly summary = input<string>('');
}
