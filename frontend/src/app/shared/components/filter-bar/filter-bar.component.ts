import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-filter-bar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="filter-bar surface-card">
      <div class="filter-controls">
        <ng-content select="[filters]"></ng-content>
      </div>

      <div class="filter-actions">
        @if (hasActiveFilters()) {
          <button type="button" class="btn btn-ghost btn-sm reset-btn" (click)="reset.emit()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="action-icon">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>
              <path d="M3 3v5h5"/>
            </svg>
            Reset Filters
          </button>
        }
        <ng-content select="[actions]"></ng-content>
      </div>
    </div>
  `,
  styles: [`
    .filter-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      padding: var(--space-3) var(--space-4);
      margin-bottom: var(--space-4);
      flex-wrap: wrap;
    }

    .filter-controls {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
      flex: 1;
    }

    .filter-actions {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .action-icon {
      width: 14px;
      height: 14px;
    }

    .reset-btn {
      color: var(--text-muted);
      &:hover {
        color: var(--color-danger);
      }
    }
  `]
})
export class FilterBarComponent {
  readonly hasActiveFilters = input<boolean>(false);
  readonly reset = output<void>();
}
