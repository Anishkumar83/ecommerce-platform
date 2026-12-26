import { Component, input } from '@angular/core';

/** Says what is missing and offers the next step (project a button). */
@Component({
  selector: 'app-empty-state',
  standalone: true,
  template: `
    <div class="empty-state">
      <h3 class="empty-title">{{ title() }}</h3>
      <p class="empty-description">{{ description() }}</p>
      <div class="empty-actions"><ng-content></ng-content></div>
    </div>
  `,
  styles: [
    `
      .empty-state {
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: var(--space-12) var(--space-6);
        text-align: center;
      }
      .empty-description {
        margin-top: var(--space-1);
        max-width: 48ch;
        color: var(--text-muted);
      }
      .empty-actions {
        display: flex;
        gap: var(--space-2);
        margin-top: var(--space-4);
      }
      .empty-actions:empty {
        display: none;
      }
    `,
  ],
})
export class EmptyStateComponent {
  readonly title = input<string>('No records found');
  readonly description = input<string>('Try a different search or clear the filters.');
}
