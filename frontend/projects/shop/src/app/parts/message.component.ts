import { Component, input } from '@angular/core';

/** Something is empty, missing or broken: says what, and offers the way on. */
@Component({
  selector: 'shop-message',
  template: `<h1>{{ title() }}</h1><p>{{ text() }}</p><div><ng-content /></div>`,
  styles: [
    `
      :host { display: flex; flex-direction: column; align-items: center; gap: var(--space-2); min-height: 50vh; justify-content: center; padding-block: var(--space-12); text-align: center; }
      div { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--space-3); margin-top: var(--space-3); }
    `,
  ],
})
export class MessageComponent {
  readonly title = input.required<string>();
  readonly text = input('');
}
