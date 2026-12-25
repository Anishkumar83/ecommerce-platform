import { Component, input, output, TemplateRef, ContentChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PaginationComponent } from '../pagination/pagination.component';
import { SkeletonComponent } from '../skeleton/skeleton.component';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { StatusBadgeComponent } from '../status-badge/status-badge.component';

export interface TableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
  type?: 'text' | 'badge' | 'date' | 'code';
}

@Component({
  selector: 'app-data-table',
  standalone: true,
  imports: [
    CommonModule,
    PaginationComponent,
    SkeletonComponent,
    EmptyStateComponent,
    StatusBadgeComponent
  ],
  template: `
    <div class="data-table-wrapper surface-card">
      <div class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              @for (col of columns(); track col.key) {
                <th
                  [style.width]="col.width || 'auto'"
                  [style.textAlign]="col.align || 'left'"
                  [class.sortable]="col.sortable"
                  (click)="onHeaderClick(col)"
                >
                  <div class="th-content" [style.justifyContent]="col.align === 'right' ? 'flex-end' : col.align === 'center' ? 'center' : 'flex-start'">
                    <span>{{ col.label }}</span>
                    @if (col.sortable) {
                      <span class="sort-indicator">
                        @if (sortColumn() === col.key) {
                          @if (sortDirection() === 'ASC') {
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="sort-icon active">
                              <polyline points="18 15 12 9 6 15"></polyline>
                            </svg>
                          } @else {
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="sort-icon active">
                              <polyline points="6 9 12 15 18 9"></polyline>
                            </svg>
                          }
                        } @else {
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="sort-icon muted">
                            <path d="m7 15 5 5 5-5M7 9l5-5 5 5"/>
                          </svg>
                        }
                      </span>
                    }
                  </div>
                </th>
              }
            </tr>
          </thead>

          <tbody>
            @if (loading()) {
              @for (rowIdx of skeletonRows; track rowIdx) {
                <tr>
                  @for (col of columns(); track col.key) {
                    <td [style.textAlign]="col.align || 'left'">
                      <app-skeleton [height]="'1.2rem'" [width]="col.width ? '70%' : '85%'"></app-skeleton>
                    </td>
                  }
                </tr>
              }
            } @else if (!data() || data()!.length === 0) {
              <tr>
                <td [attr.colspan]="columns().length" class="table-empty-cell">
                  <app-empty-state [title]="emptyTitle()" [description]="emptyDescription()">
                    <ng-content select="[emptyAction]"></ng-content>
                  </app-empty-state>
                </td>
              </tr>
            } @else {
              @for (row of data()!; track $index; let i = $index) {
                <tr (click)="rowClick.emit(row)">
                  @for (col of columns(); track col.key) {
                    <td [style.textAlign]="col.align || 'left'">
                      @if (cellTemplate) {
                        <ng-container
                          *ngTemplateOutlet="cellTemplate; context: { $implicit: row[col.key], row: row, column: col, index: i }"
                        ></ng-container>
                      } @else if (col.type === 'badge') {
                        <app-status-badge [status]="row[col.key]"></app-status-badge>
                      } @else if (col.type === 'code') {
                        <code class="font-mono table-code">{{ row[col.key] }}</code>
                      } @else if (col.type === 'date') {
                        <span class="text-secondary">{{ row[col.key] | date:'medium' }}</span>
                      } @else {
                        <span>{{ row[col.key] ?? '—' }}</span>
                      }
                    </td>
                  }
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      @if (showPagination() && !loading() && data() && data()!.length > 0) {
        <app-pagination
          [page]="page()"
          [size]="size()"
          [totalElements]="totalElements()"
          [totalPages]="totalPages()"
          (pageChange)="pageChange.emit($event)"
          (sizeChange)="sizeChange.emit($event)"
        ></app-pagination>
      }
    </div>
  `,
  styles: [`
    .data-table-wrapper {
      width: 100%;
      overflow: hidden;
    }

    .table-responsive {
      width: 100%;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
    }

    .th-content {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }

    .sort-indicator {
      display: inline-flex;
      align-items: center;
    }

    .sort-icon {
      width: 14px;
      height: 14px;

      &.muted {
        color: var(--text-muted);
        opacity: 0.4;
      }

      &.active {
        color: var(--color-primary);
      }
    }

    .table-code {
      background-color: var(--bg-inset);
      color: var(--color-primary);
      padding: 2px 6px;
      border-radius: var(--radius-xs);
      font-size: var(--font-size-xs);
      border: 1px solid var(--border-default);
    }

    .table-empty-cell {
      padding: 0 !important;
    }
  `]
})
export class DataTableComponent {
  readonly columns = input.required<TableColumn[]>();
  readonly data = input<any[] | null>([]);
  readonly loading = input<boolean>(false);
  readonly page = input<number>(0);
  readonly size = input<number>(20);
  readonly totalElements = input<number>(0);
  readonly totalPages = input<number>(0);
  readonly showPagination = input<boolean>(true);
  readonly emptyTitle = input<string>('No records found');
  readonly emptyDescription = input<string>('Try adjusting your search criteria.');
  readonly sortColumn = input<string>('');
  readonly sortDirection = input<'ASC' | 'DESC'>('ASC');

  readonly pageChange = output<number>();
  readonly sizeChange = output<number>();
  readonly sortChange = output<{ sortBy: string; sortDirection: 'ASC' | 'DESC' }>();
  readonly rowClick = output<any>();

  @ContentChild('cellTemplate', { static: false })
  cellTemplate?: TemplateRef<any>;

  readonly skeletonRows = [1, 2, 3, 4, 5];

  onHeaderClick(col: TableColumn): void {
    if (!col.sortable) return;

    let newDirection: 'ASC' | 'DESC' = 'ASC';
    if (this.sortColumn() === col.key) {
      newDirection = this.sortDirection() === 'ASC' ? 'DESC' : 'ASC';
    }

    this.sortChange.emit({
      sortBy: col.key,
      sortDirection: newDirection
    });
  }
}
