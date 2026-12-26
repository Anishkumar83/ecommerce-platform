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
  styles: [
    `
      .toast-viewport { position: fixed; left: 50%; translate: -50% 0; bottom: var(--space-5); z-index: 1100; display: flex; flex-direction: column; gap: var(--space-2); width: min(380px, calc(100vw - 32px)); }
      .toast-item { --tone: var(--color-info); display: flex; align-items: flex-start; gap: var(--space-3); padding: var(--space-3) var(--space-4); background: var(--bg-surface-elevated); box-shadow: var(--shadow-lg); }
      .toast-indicator { flex: none; width: 8px; height: 8px; margin-top: 6px; border-radius: 50%; background: var(--tone); }
      .toast-content { flex: 1; min-width: 0; }
      .toast-message { font-size: var(--font-size-sm); }
      .toast-success { --tone: var(--status-active); }
      .toast-error, .toast-danger { --tone: var(--color-danger); }
      .toast-warning { --tone: var(--status-suspended); }
      .toast-close { padding: 2px; border: 0; background: none; color: var(--text-muted); cursor: pointer; }
      .toast-close:hover { color: var(--text-primary); }
      .close-icon { display: block; width: 14px; height: 14px; }
    `,
  ],
})
export class ToastContainerComponent {
  readonly notificationService = inject(NotificationService);

  dismiss(id: string): void {
    this.notificationService.dismiss(id);
  }
}
