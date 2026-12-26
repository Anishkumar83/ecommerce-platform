import { Component, input, output, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (isOpen()) {
      <div class="modal-backdrop animate-fade-in" (click)="onBackdropClick($event)">
        <div
          class="modal-dialog surface-card animate-slide-up"
          [style.maxWidth]="maxWidth()"
          role="dialog"
          aria-modal="true"
          (click)="$event.stopPropagation()"
        >
          <div class="modal-header">
            <h3 class="modal-title">{{ title() }}</h3>
            <button type="button" class="btn-icon close-btn" (click)="close.emit()" aria-label="Close modal">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="close-icon">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <div class="modal-body">
            <ng-content></ng-content>
          </div>

          <div class="modal-footer">
            <ng-content select="[footer]"></ng-content>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .modal-backdrop { position: fixed; inset: 0; z-index: 1080; display: grid; place-items: center; padding: var(--space-4); background: var(--bg-overlay); overflow-y: auto; }
      .modal-dialog { display: flex; flex-direction: column; width: 100%; max-height: calc(100vh - 32px); box-shadow: var(--shadow-xl); background: var(--bg-surface-elevated); }
      .modal-header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); padding: var(--space-4) var(--space-4) var(--space-4) var(--space-6); border-bottom: 1px solid var(--border-subtle); }
      .modal-title { font-size: var(--font-size-lg); }
      .modal-body { padding: var(--space-6); overflow-y: auto; }
      .modal-footer { display: flex; justify-content: flex-end; gap: var(--space-2); padding: var(--space-3) var(--space-6); border-top: 1px solid var(--border-subtle); }
      .modal-footer:empty { display: none; }
      .close-icon { width: 16px; height: 16px; }
    `,
  ],
})
export class ModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly title = input<string>('');
  readonly maxWidth = input<string>('560px');
  readonly close = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) {
      this.close.emit();
    }
  }

  onBackdropClick(e: MouseEvent): void {
    if (e.target === e.currentTarget) {
      this.close.emit();
    }
  }
}
