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
  styles: [
    `
      .info-header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); min-height: 48px; padding: var(--space-2) var(--space-5); border-bottom: 1px solid var(--border-subtle); }
      .info-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr)); gap: var(--space-4) var(--space-6); padding: var(--space-5); }
      .info-cell { min-width: 0; }
      .info-label { display: block; margin-bottom: 2px; font-size: var(--font-size-xs); color: var(--text-muted); }
      .info-value-wrapper { display: flex; align-items: center; gap: var(--space-1); min-height: 24px; overflow-wrap: anywhere; }
      .copy-btn { width: 24px; height: 24px; }
      .copy-icon { width: 13px; height: 13px; }
    `,
  ],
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
