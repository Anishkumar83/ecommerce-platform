import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="empty-state">
      <div class="empty-icon-wrapper">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="empty-icon">
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
          <path d="m3.3 7 8.7 5 8.7-5"/>
          <path d="M12 22V12"/>
        </svg>
      </div>

      <h3 class="empty-title">{{ title() }}</h3>
      <p class="empty-description">{{ description() }}</p>

      <div class="empty-actions">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [`
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: var(--space-12) var(--space-6);
      text-align: center;
    }

    .empty-icon-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 56px;
      height: 56px;
      border-radius: var(--radius-full);
      background-color: var(--bg-surface-hover);
      color: var(--text-muted);
      margin-bottom: var(--space-4);
      border: 1px solid var(--border-default);
    }

    .empty-icon {
      width: 28px;
      height: 28px;
    }

    .empty-title {
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin-bottom: var(--space-1);
      text-wrap: balance;
    }

    .empty-description {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      max-width: 400px;
      margin-bottom: var(--space-4);
      text-wrap: pretty;
    }

    .empty-actions {
      display: flex;
      gap: var(--space-2);
    }
  `]
})
export class EmptyStateComponent {
  readonly title = input<string>('No records found');
  readonly description = input<string>('Try adjusting your search or filters to find what you are looking for.');
}
