import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-canvas-toolbar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="floating-toolbar-wrapper" [class.is-fullscreen]="isFullscreen">
      <!-- History / Undo-Redo -->
      <div class="toolbar-group">
        <button
          class="tb-btn"
          [disabled]="!canUndo"
          (click)="undo.emit()"
          title="Undo (Ctrl+Z)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tb-icon">
            <polyline points="1 4 1 10 7 10"/>
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
          </svg>
          <span class="btn-lbl">Undo</span>
        </button>
        <button
          class="tb-btn"
          [disabled]="!canRedo"
          (click)="redo.emit()"
          title="Redo (Ctrl+Y)"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tb-icon">
            <polyline points="23 4 23 10 17 10"/>
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
          </svg>
          <span class="btn-lbl">Redo</span>
        </button>
      </div>

      <div class="tb-divider"></div>

      <!-- Zoom Controls -->
      <div class="toolbar-group">
        <button class="tb-btn tb-btn-icon" (click)="zoomOut.emit()" title="Zoom Out">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tb-icon">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            <line x1="8" y1="11" x2="14" y2="11"/>
          </svg>
        </button>
        <button class="tb-btn tb-btn-zoom-val" (click)="resetZoom.emit()" title="Reset to 100%">
          <span>{{ (zoom * 100).toFixed(0) }}%</span>
        </button>
        <button class="tb-btn tb-btn-icon" (click)="zoomIn.emit()" title="Zoom In">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tb-icon">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            <line x1="11" y1="8" x2="11" y2="14"/>
            <line x1="8" y1="11" x2="14" y2="11"/>
          </svg>
        </button>
        <button class="tb-btn" (click)="fitToScreen.emit()" title="Fit Canvas to View">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tb-icon">
            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/>
          </svg>
          <span class="btn-lbl">Fit</span>
        </button>
      </div>

      <div class="tb-divider"></div>

      <!-- Canvas Helpers -->
      <div class="toolbar-group">
        <button
          class="tb-btn"
          [class.active]="!isPaletteCollapsed"
          (click)="togglePalette.emit()"
          [title]="isPaletteCollapsed ? 'Show State Palette (Ctrl+B)' : 'Hide State Palette (Ctrl+B)'"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tb-icon">
            <rect x="3" y="3" width="7" height="7"/>
            <rect x="14" y="3" width="7" height="7"/>
            <rect x="14" y="14" width="7" height="7"/>
            <rect x="3" y="14" width="7" height="7"/>
          </svg>
          <span class="btn-lbl">Palette</span>
        </button>
        <button
          class="tb-btn"
          [class.active]="showGrid"
          (click)="toggleGrid.emit()"
          [title]="showGrid ? 'Hide Canvas Grid' : 'Show Canvas Grid'"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tb-icon">
            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
            <line x1="3" y1="9" x2="21" y2="9"/>
            <line x1="3" y1="15" x2="21" y2="15"/>
            <line x1="9" y1="3" x2="9" y2="21"/>
            <line x1="15" y1="3" x2="15" y2="21"/>
          </svg>
          <span class="btn-lbl">Grid</span>
        </button>
      </div>

      <div class="tb-divider"></div>

      <!-- Developer Views & Fullscreen -->
      <div class="toolbar-group">
        <button class="tb-btn tb-btn-view" (click)="openJsonView.emit()" title="Inspect Workflow JSON">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tb-icon">
            <polyline points="16 18 22 12 16 6"/>
            <polyline points="8 6 2 12 8 18"/>
          </svg>
          <span class="btn-lbl">JSON</span>
        </button>
        <button class="tb-btn tb-btn-view" (click)="openSchemaView.emit()" title="Inspect Logical Schema">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tb-icon">
            <line x1="6" y1="3" x2="6" y2="15"/>
            <circle cx="18" cy="6" r="3"/>
            <circle cx="6" cy="18" r="3"/>
            <path d="M18 9a9 9 0 0 1-9 9"/>
          </svg>
          <span class="btn-lbl">Schema</span>
        </button>
        <button
          class="tb-btn tb-btn-fs"
          [class.active]="isFullscreen"
          (click)="toggleFullScreen.emit()"
          [title]="isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'"
        >
          @if (isFullscreen) {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tb-icon">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
            <span class="btn-lbl">Exit</span>
          } @else {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="tb-icon">
              <polyline points="15 3 21 3 21 9"/>
              <polyline points="9 21 3 21 3 15"/>
              <line x1="21" y1="3" x2="14" y2="10"/>
              <line x1="3" y1="21" x2="10" y2="14"/>
            </svg>
            <span class="btn-lbl">Full Screen</span>
          }
        </button>
      </div>
    </div>
  `,
  styles: [`
    :host {
      position: absolute;
      top: 0;
      right: 0;
      pointer-events: none;
      z-index: 40;
    }

    .floating-toolbar-wrapper {
      position: absolute;
      top: 14px;
      right: 18px;
      z-index: 40;
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 5px 8px;
      background: var(--glass-bg);
      backdrop-filter: var(--glass-blur);
      -webkit-backdrop-filter: var(--glass-blur);
      border: 1px solid var(--glass-border);
      border-radius: var(--radius-lg);
      box-shadow: 0 8px 24px -4px rgba(15, 37, 68, 0.12), 0 2px 6px -1px rgba(15, 37, 68, 0.06);
      user-select: none;
      transition: all 180ms cubic-bezier(0.16, 1, 0.3, 1);

      &.is-fullscreen {
        top: 16px;
        right: 20px;
        background: rgba(15, 23, 42, 0.88);
        border-color: rgba(255, 255, 255, 0.16);
        box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45);

        .tb-btn {
          color: #e2e8f0;

          &:hover:not(:disabled) {
            background: rgba(255, 255, 255, 0.14);
            color: #ffffff;
          }

          &.active {
            background: var(--color-primary, #4f46e5);
            color: #ffffff;
          }
        }

        .tb-divider {
          background: rgba(255, 255, 255, 0.16);
        }

        .tb-btn-fs {
          background: #ef4444;
          color: #ffffff;

          &:hover {
            background: #dc2626;
          }
        }
      }
    }

    .toolbar-group {
      display: flex;
      align-items: center;
      gap: 2px;
    }

    .tb-divider {
      width: 1px;
      height: 18px;
      background: var(--border-subtle);
      margin: 0 3px;
    }

    .tb-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 5px 8px;
      border: none;
      background: transparent;
      border-radius: var(--radius-sm);
      font-size: 11.5px;
      font-weight: 600;
      color: var(--text-secondary);
      cursor: pointer;
      transition: all 160ms cubic-bezier(0.16, 1, 0.3, 1);

      &:hover:not(:disabled) {
        background: var(--bg-surface-hover);
        color: var(--color-primary);
        transform: translateY(-1px);
      }

      &:active:not(:disabled) {
        transform: translateY(0);
      }

      &:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }

      &.active {
        background: var(--color-primary-light);
        color: var(--color-primary);
      }
    }

    .tb-btn-icon {
      padding: 5px;
    }

    .tb-btn-zoom-val {
      min-width: 44px;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .tb-btn-view {
      color: var(--color-primary);

      &:hover:not(:disabled) {
        background: var(--color-primary-light);
      }
    }

    .tb-btn-fs {
      color: var(--text-primary);
      background: var(--bg-surface-hover);

      &:hover {
        background: var(--border-default);
      }
    }

    .tb-icon {
      width: 14px;
      height: 14px;
      flex-shrink: 0;
    }

    .btn-lbl {
      white-space: nowrap;
    }
  `]
})
export class CanvasToolbarComponent {
  @Input() canUndo = false;
  @Input() canRedo = false;
  @Input() zoom = 1;
  @Input() showGrid = true;
  @Input() isFullscreen = false;
  @Input() isPaletteCollapsed = false;

  @Output() undo = new EventEmitter<void>();
  @Output() redo = new EventEmitter<void>();
  @Output() zoomIn = new EventEmitter<void>();
  @Output() zoomOut = new EventEmitter<void>();
  @Output() resetZoom = new EventEmitter<void>();
  @Output() fitToScreen = new EventEmitter<void>();
  @Output() toggleGrid = new EventEmitter<void>();
  @Output() togglePalette = new EventEmitter<void>();
  @Output() openJsonView = new EventEmitter<void>();
  @Output() openSchemaView = new EventEmitter<void>();
  @Output() toggleFullScreen = new EventEmitter<void>();
}
