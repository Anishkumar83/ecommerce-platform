import { Component, input, output, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-drawer',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (isOpen()) {
      <div class="drawer-backdrop animate-fade-in" (click)="close.emit()">
        <aside
          class="drawer-panel surface-card"
          [style.width]="width()"
          role="complementary"
          aria-modal="true"
          (click)="$event.stopPropagation()"
        >
          <div class="drawer-header">
            <h3 class="drawer-title">{{ title() }}</h3>
            <button type="button" class="btn-icon" (click)="close.emit()" aria-label="Close drawer">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="close-icon">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>

          <div class="drawer-body">
            <ng-content></ng-content>
          </div>

          <div class="drawer-footer">
            <ng-content select="[footer]"></ng-content>
          </div>
        </aside>
      </div>
    }
  `,
  styles: [`
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1060;
      background-color: var(--bg-overlay);
      backdrop-filter: blur(2px);
      display: flex;
      justify-content: flex-end;
    }

    .drawer-panel {
      height: 100%;
      background-color: var(--bg-surface);
      box-shadow: var(--shadow-xl);
      border-left: 1px solid var(--border-default);
      display: flex;
      flex-direction: column;
      animation: slideInRight 250ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
      max-width: 100vw;
    }

    .drawer-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-4) var(--space-6);
      border-bottom: 1px solid var(--border-default);
    }

    .drawer-title {
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }

    .close-icon {
      width: 18px;
      height: 18px;
    }

    .drawer-body {
      padding: var(--space-6);
      overflow-y: auto;
      flex: 1;
    }

    .drawer-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: var(--space-3);
      padding: var(--space-4) var(--space-6);
      border-top: 1px solid var(--border-default);
      background-color: var(--bg-subtle);

      &:empty {
        display: none;
      }
    }
  `]
})
export class DrawerComponent {
  readonly isOpen = input<boolean>(false);
  readonly title = input<string>('');
  readonly width = input<string>('440px');
  readonly close = output<void>();

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) {
      this.close.emit();
    }
  }
}
