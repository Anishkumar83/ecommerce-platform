import { Component, input, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StatusBadgeComponent } from '../../components/status-badge/status-badge.component';
import { NotificationService } from '../../../core/services/notification.service';

export interface InfoItem {
  label: string;
  value?: string | null;
  isCode?: boolean;
  isBadge?: boolean;
  copyable?: boolean;
}

@Component({
  selector: 'app-info-card',
  standalone: true,
  imports: [CommonModule, StatusBadgeComponent],
  template: `
    <div class="info-card surface-card">
      <div class="info-header">
        <h3 class="info-title">{{ title() }}</h3>
        <ng-content select="[action]"></ng-content>
      </div>

      <div class="info-grid">
        @for (item of items(); track item.label) {
          <div class="info-cell">
            <span class="info-label">{{ item.label }}</span>
            <div class="info-value-wrapper">
              @if (item.isBadge && item.value) {
                <app-status-badge [status]="item.value"></app-status-badge>
              } @else if (item.isCode && item.value) {
                <code class="font-mono info-code">{{ item.value }}</code>
              } @else {
                <span class="info-text">{{ item.value ?? '—' }}</span>
              }

              @if (item.copyable && item.value) {
                <button
                  type="button"
                  class="btn-icon btn-sm copy-btn"
                  (click)="copy(item.value)"
                  aria-label="Copy to clipboard"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="copy-icon">
                    <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
                    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>
                  </svg>
                </button>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .info-card {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .info-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: var(--space-3);
    }

    .info-title {
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }

    .info-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: var(--space-4);
    }

    .info-cell {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .info-label {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      font-weight: var(--font-weight-medium);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .info-value-wrapper {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .info-text {
      font-size: var(--font-size-sm);
      color: var(--text-primary);
      font-weight: var(--font-weight-normal);
      word-break: break-all;
    }

    .info-code {
      font-size: var(--font-size-xs);
      background-color: var(--bg-inset);
      padding: 2px 6px;
      border-radius: var(--radius-xs);
      border: 1px solid var(--border-default);
      color: var(--color-primary);
    }

    .copy-btn {
      padding: 2px;
      opacity: 0.7;

      &:hover {
        opacity: 1;
        color: var(--color-primary);
      }
    }

    .copy-icon {
      width: 14px;
      height: 14px;
    }
  `]
})
export class InfoCardComponent {
  private readonly notificationService = inject(NotificationService);

  readonly title = input.required<string>();
  readonly items = input.required<InfoItem[]>();

  copy(val: string): void {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(val);
      this.notificationService.info('Copied to clipboard', 'Copied');
    }
  }
}
