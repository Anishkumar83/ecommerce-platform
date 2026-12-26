import { Component, inject, input } from '@angular/core';
import { PreferenceService } from '../../../core/services/preference.service';

/** Shared frame of the signed-out pages: product name on the dark side, one form on the light side. */
@Component({
  selector: 'app-auth-frame',
  standalone: true,
  template: `
    <div class="frame">
      <aside class="brand">
        <p class="wordmark">Commerce <br />Platform<span class="mark" aria-hidden="true"></span></p>
        <p class="about">Manage the people, partners and workflows behind your store.</p>
      </aside>
      <main class="side">
        <div class="content">
          <h1>{{ title() }}</h1>
          @if (subtitle()) {
            <p class="subtitle">{{ subtitle() }}</p>
          }
          <ng-content></ng-content>
        </div>
      </main>
    </div>
  `,
  styles: [
    `
      .frame { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); min-height: 100dvh; background: var(--bg-surface); }
      .brand { position: sticky; top: 0; display: flex; flex-direction: column; justify-content: space-between; height: 100dvh; padding: var(--space-12); background: var(--nav-bg); }
      .wordmark { max-width: none; margin-left: -0.04em; color: var(--nav-text-strong); font-size: clamp(4rem, 9.4vw, 9.5rem); font-weight: 700; font-stretch: 75%; line-height: 0.86; letter-spacing: -0.03em; }
      .mark { display: inline-block; width: 0.17em; height: 0.17em; margin-left: 0.07em; background: var(--color-signal); }
      .about { max-width: 34ch; color: var(--nav-text); font-size: var(--font-size-lg); }
      .side { display: flex; padding: var(--space-12) var(--space-8); }
      .content { width: 100%; max-width: 400px; margin: auto; }
      .subtitle { margin-top: var(--space-2); color: var(--text-muted); }
      @media (max-width: 900px) {
        .frame { grid-template-columns: minmax(0, 1fr); grid-template-rows: auto 1fr; }
        .brand { position: static; justify-content: center; height: var(--navbar-height); padding: 0 var(--space-5); }
        .wordmark { margin: 0; font-size: var(--font-size-xl); line-height: 1; letter-spacing: -0.01em; }
        .mark { width: 0.36em; height: 0.36em; margin-left: 0.2em; }
        .wordmark br, .about { display: none; }
        .side { padding: var(--space-8) var(--space-5); }
        .content { margin: 0 auto; }
      }
    `,
  ],
})
export class AuthFrameComponent {
  constructor() {
    // Creating the service applies the saved theme, which nothing else does before sign-in.
    inject(PreferenceService);
  }

  readonly title = input.required<string>();
  readonly subtitle = input<string>();
}
