import { Component, input } from '@angular/core';

/** Something is empty, missing or broken: says what, and offers the way on. */
@Component({
  selector: 'shop-message',
  template: `<h1>{{ title() }}</h1><p>{{ text() }}</p><div><ng-content /></div>`,
  styles: [
    `
      :host { display: flex; flex-direction: column; align-items: flex-start; gap: var(--space-4); min-height: 46vh; justify-content: center; padding-block: var(--space-16); }
      p { font-size: 1.1rem; }
      div { display: flex; flex-wrap: wrap; gap: var(--space-3); margin-top: var(--space-2); }
    `,
  ],
})
export class MessageComponent {
  readonly title = input.required<string>();
  readonly text = input('');
}
