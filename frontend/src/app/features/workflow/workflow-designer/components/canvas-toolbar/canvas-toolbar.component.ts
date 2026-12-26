import { Component, input, output } from '@angular/core';
import { IconComponent } from '../../../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-canvas-toolbar',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="bar" role="toolbar" aria-label="Canvas">
      @if (!readOnly()) {
        <button type="button" class="btn-icon" [disabled]="!canUndo()" (click)="undo.emit()" aria-label="Undo" title="Undo (Ctrl+Z)">
          <app-icon name="undo" />
        </button>
        <button type="button" class="btn-icon" [disabled]="!canRedo()" (click)="redo.emit()" aria-label="Redo" title="Redo (Ctrl+Y)">
          <app-icon name="redo" />
        </button>
        <button type="button" class="btn-icon" (click)="arrange.emit()" aria-label="Arrange states" title="Arrange states">
          <app-icon name="layers" />
        </button>
        <span class="rule"></span>
      }
      <button type="button" class="btn-icon" (click)="zoomOut.emit()" aria-label="Zoom out" title="Zoom out">
        <app-icon name="minus" />
      </button>
      <button type="button" class="btn-icon zoom" (click)="resetZoom.emit()" aria-label="Reset zoom to 100%" title="Reset to 100%">
        {{ (zoom() * 100).toFixed(0) }}%
      </button>
      <button type="button" class="btn-icon" (click)="zoomIn.emit()" aria-label="Zoom in" title="Zoom in">
        <app-icon name="plus" />
      </button>
      <button type="button" class="btn-icon" (click)="fitToScreen.emit()" aria-label="Fit to screen" title="Fit to screen">
        <app-icon name="maximize" />
      </button>
      <span class="rule"></span>
      <button
        type="button"
        class="btn-icon"
        [class.active]="showGrid()"
        [attr.aria-pressed]="showGrid()"
        (click)="toggleGrid.emit()"
        aria-label="Grid"
        title="Grid"
      >
        <app-icon name="grid" />
      </button>
      <button
        type="button"
        class="btn-icon"
        [class.active]="isFullscreen()"
        [attr.aria-pressed]="isFullscreen()"
        (click)="toggleFullScreen.emit()"
        aria-label="Full screen"
        title="Full screen"
      >
        <app-icon name="external" />
      </button>
    </div>
  `,
  styles: [
    `
      .bar { display: inline-flex; align-items: center; gap: 2px; padding: 3px; border: 1px solid var(--border-default); border-radius: var(--radius-lg); background: var(--bg-surface-elevated); box-shadow: var(--shadow-md); }
      .zoom { width: 48px; font: inherit; font-size: var(--font-size-sm); font-variant-numeric: tabular-nums; color: var(--text-secondary); }
      .rule { width: 1px; height: 18px; margin: 0 4px; background: var(--border-default); }
    `,
  ],
})
export class CanvasToolbarComponent {
  readonly canUndo = input(false);
  readonly canRedo = input(false);
  readonly zoom = input(1);
  readonly showGrid = input(true);
  readonly isFullscreen = input(false);
  readonly readOnly = input(false);

  readonly undo = output<void>();
  readonly redo = output<void>();
  readonly arrange = output<void>();
  readonly zoomIn = output<void>();
  readonly zoomOut = output<void>();
  readonly resetZoom = output<void>();
  readonly fitToScreen = output<void>();
  readonly toggleGrid = output<void>();
  readonly toggleFullScreen = output<void>();
}
