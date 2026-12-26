import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-filter-bar',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="filter-bar">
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
            Clear filters
          </button>
        }
        <ng-content select="[actions]"></ng-content>
      </div>
    </div>
  `,
  styles: [
    `
      .filter-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-3); padding: var(--space-3) var(--space-5); border-bottom: 1px solid var(--border-subtle); }
      .filter-controls { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: var(--space-2); min-width: 0; }
      .filter-controls ::ng-deep app-search-bar { flex: 0 1 320px; min-width: 200px; }
      .filter-controls ::ng-deep .form-control { width: auto; max-width: 220px; }
      @media (max-width: 640px) {
        .filter-controls { flex-basis: 100%; }
        .filter-controls ::ng-deep > * { flex: 1 1 130px; max-width: none; }
        .filter-controls ::ng-deep app-search-bar { flex-basis: 100%; }
      }
      .filter-actions { display: flex; align-items: center; gap: var(--space-2); }
      .action-icon { width: 14px; height: 14px; }
    `,
  ],
})
export class FilterBarComponent {
  readonly hasActiveFilters = input<boolean>(false);
  readonly reset = output<void>();
}
