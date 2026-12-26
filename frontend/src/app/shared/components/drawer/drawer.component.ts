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
          class="drawer-panel surface-card animate-slide-left"
          [style.width]="width()"
          role="dialog"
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
  styles: [
    `
      .drawer-backdrop { position: fixed; inset: 0; z-index: 1080; background: var(--bg-overlay); }
      .drawer-panel { position: absolute; inset: 0 0 0 auto; display: flex; flex-direction: column; max-width: 100vw; border-width: 0 0 0 1px; border-radius: 0; box-shadow: var(--shadow-xl); background: var(--bg-surface-elevated); }
      .drawer-header { display: flex; align-items: center; justify-content: space-between; gap: var(--space-4); padding: var(--space-4) var(--space-4) var(--space-4) var(--space-6); border-bottom: 1px solid var(--border-subtle); }
      .drawer-title { font-size: var(--font-size-lg); }
      .drawer-body { flex: 1; padding: var(--space-6); overflow-y: auto; }
      .drawer-footer { display: flex; justify-content: flex-end; gap: var(--space-2); padding: var(--space-3) var(--space-6); border-top: 1px solid var(--border-subtle); }
      .drawer-footer:empty { display: none; }
      .close-icon { width: 16px; height: 16px; }
    `,
  ],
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
