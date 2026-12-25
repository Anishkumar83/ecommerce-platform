import { Component, input, output, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="pagination-container">
      <div class="pagination-info">
        Showing
        <span class="font-medium">{{ startItem() }}</span>
        to
        <span class="font-medium">{{ endItem() }}</span>
        of
        <span class="font-medium">{{ totalElements() }}</span>
        results
      </div>

      <div class="pagination-controls">
        <div class="page-size-selector">
          <label for="pageSize" class="size-label">Per page:</label>
          <select
            id="pageSize"
            class="form-control form-select size-select"
            [ngModel]="size()"
            (ngModelChange)="onSizeChange($event)"
          >
            @for (opt of pageSizeOptions(); track opt) {
              <option [value]="opt">{{ opt }}</option>
            }
          </select>
        </div>

        <div class="pagination-nav">
          <button
            type="button"
            class="btn btn-secondary btn-sm nav-btn"
            [disabled]="page() <= 0"
            (click)="onPageChange(page() - 1)"
            aria-label="Previous page"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="nav-icon">
              <polyline points="15 18 9 12 15 6"></polyline>
            </svg>
            Previous
          </button>

          <span class="page-indicator">
            Page <span class="font-medium">{{ page() + 1 }}</span> of <span class="font-medium">{{ totalPages() > 0 ? totalPages() : 1 }}</span>
          </span>

          <button
            type="button"
            class="btn btn-secondary btn-sm nav-btn"
            [disabled]="page() >= totalPages() - 1 || totalPages() === 0"
            (click)="onPageChange(page() + 1)"
            aria-label="Next page"
          >
            Next
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="nav-icon">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .pagination-container {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-4);
      padding: var(--space-3) var(--space-4);
      background-color: var(--bg-surface);
      border-top: 1px solid var(--border-default);
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      flex-wrap: wrap;
    }

    .pagination-info {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
    }

    .font-medium {
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .pagination-controls {
      display: flex;
      align-items: center;
      gap: var(--space-4);
      flex-wrap: wrap;
    }

    .page-size-selector {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .size-label {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
    }

    .size-select {
      width: 72px;
      padding: 0.25rem 1.5rem 0.25rem 0.5rem;
      font-size: var(--font-size-xs);
      border-radius: var(--radius-sm);
    }

    .pagination-nav {
      display: flex;
      align-items: center;
      gap: var(--space-2);
    }

    .page-indicator {
      font-size: var(--font-size-xs);
      padding: 0 var(--space-2);
    }

    .nav-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .nav-icon {
      width: 14px;
      height: 14px;
    }
  `]
})
export class PaginationComponent {
  readonly page = input<number>(0);
  readonly size = input<number>(20);
  readonly totalElements = input<number>(0);
  readonly totalPages = input<number>(0);
  readonly pageSizeOptions = input<number[]>([10, 20, 50, 100]);

  readonly pageChange = output<number>();
  readonly sizeChange = output<number>();

  readonly startItem = computed(() => {
    if (this.totalElements() === 0) return 0;
    return this.page() * this.size() + 1;
  });

  readonly endItem = computed(() => {
    const end = (this.page() + 1) * this.size();
    return Math.min(end, this.totalElements());
  });

  onPageChange(newPage: number): void {
    if (newPage >= 0 && (this.totalPages() === 0 || newPage < this.totalPages())) {
      this.pageChange.emit(newPage);
    }
  }

  onSizeChange(newSize: string | number): void {
    const parsed = Number(newSize);
    if (!isNaN(parsed) && parsed > 0) {
      this.sizeChange.emit(parsed);
    }
  }
}
