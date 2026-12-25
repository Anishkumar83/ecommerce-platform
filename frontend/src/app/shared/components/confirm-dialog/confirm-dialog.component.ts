import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ModalComponent } from '../modal/modal.component';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [CommonModule, ModalComponent],
  template: `
    <app-modal [isOpen]="isOpen()" [title]="title()" maxWidth="440px" (close)="cancel.emit()">
      <div class="confirm-content">
        <div class="icon-container" [class.danger]="isDanger()">
          @if (isDanger()) {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="dialog-icon">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
              <line x1="12" y1="9" x2="12" y2="13"/>
              <line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
          } @else {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="dialog-icon">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          }
        </div>

        <div class="message-container">
          <p class="confirm-message">{{ message() }}</p>
        </div>
      </div>

      <div footer class="confirm-actions">
        <button type="button" class="btn btn-secondary" [disabled]="loading()" (click)="cancel.emit()">
          {{ cancelText() }}
        </button>
        <button
          type="button"
          class="btn"
          [class.btn-danger]="isDanger()"
          [class.btn-primary]="!isDanger()"
          [disabled]="loading()"
          (click)="confirm.emit()"
        >
          @if (loading()) {
            <span class="spinner"></span>
          }
          {{ confirmText() }}
        </button>
      </div>
    </app-modal>
  `,
  styles: [`
    .confirm-content {
      display: flex;
      align-items: flex-start;
      gap: var(--space-4);
      padding: var(--space-2) 0;
    }

    .icon-container {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 44px;
      height: 44px;
      border-radius: var(--radius-full);
      background-color: var(--color-info-bg);
      color: var(--color-info);
      flex-shrink: 0;

      &.danger {
        background-color: var(--color-danger-bg);
        color: var(--color-danger);
      }
    }

    .dialog-icon {
      width: 22px;
      height: 22px;
    }

    .message-container {
      flex: 1;
    }

    .confirm-message {
      font-size: var(--font-size-base);
      color: var(--text-secondary);
      line-height: var(--line-height-normal);
      margin: 0;
    }

    .confirm-actions {
      display: flex;
      gap: var(--space-2);
    }
  `]
})
export class ConfirmDialogComponent {
  readonly isOpen = input<boolean>(false);
  readonly title = input<string>('Confirm Action');
  readonly message = input<string>('Are you sure you want to proceed with this action?');
  readonly confirmText = input<string>('Confirm');
  readonly cancelText = input<string>('Cancel');
  readonly isDanger = input<boolean>(false);
  readonly loading = input<boolean>(false);

  readonly confirm = output<void>();
  readonly cancel = output<void>();
}
