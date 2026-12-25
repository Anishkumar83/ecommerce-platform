import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService, ToastMessage } from '../../../core/services/notification.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-viewport" aria-live="polite" aria-atomic="true">
      @for (toast of notificationService.toasts(); track toast.id) {
        <div class="toast-item surface-card animate-slide-up" [ngClass]="'toast-' + toast.type">
          <div class="toast-indicator"></div>
          <div class="toast-content">
            @if (toast.title) {
              <h4 class="toast-title">{{ toast.title }}</h4>
            }
            <p class="toast-message">{{ toast.message }}</p>
          </div>
          <button type="button" class="toast-close" (click)="dismiss(toast.id)" aria-label="Dismiss">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="close-icon">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toast-viewport {
      position: fixed;
      top: var(--space-6);
      right: var(--space-6);
      z-index: 1090;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      max-width: 400px;
      width: 100%;
      pointer-events: none;
    }

    .toast-item {
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      padding: var(--space-4);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-lg);
      border: 1px solid var(--border-default);
      background-color: var(--bg-surface);
      pointer-events: auto;
      overflow: hidden;
    }

    .toast-indicator {
      position: absolute;
      top: 0;
      left: 0;
      bottom: 0;
      width: 4px;
    }

    .toast-success .toast-indicator { background-color: var(--color-success); }
    .toast-error .toast-indicator { background-color: var(--color-danger); }
    .toast-warning .toast-indicator { background-color: var(--color-warning); }
    .toast-info .toast-indicator { background-color: var(--color-info); }

    .toast-content {
      flex: 1;
    }

    .toast-title {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0 0 2px 0;
    }

    .toast-message {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 0;
      line-height: var(--line-height-normal);
      word-break: break-word;
    }

    .toast-close {
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      padding: 2px;
      border-radius: var(--radius-xs);

      &:hover {
        color: var(--text-primary);
      }
    }

    .close-icon {
      width: 16px;
      height: 16px;
    }
  `]
})
export class ToastContainerComponent {
  readonly notificationService = inject(NotificationService);

  dismiss(id: string): void {
    this.notificationService.dismiss(id);
  }
}
