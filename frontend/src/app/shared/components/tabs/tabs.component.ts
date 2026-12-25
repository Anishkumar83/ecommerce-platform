import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface TabItem {
  id: string;
  label: string;
  count?: number;
}

@Component({
  selector: 'app-tabs',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="tabs-nav-wrapper">
      <nav class="tabs-nav" role="tablist">
        @for (tab of tabs(); track tab.id) {
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === tab.id"
            role="tab"
            [attr.aria-selected]="activeTab() === tab.id"
            (click)="tabChange.emit(tab.id)"
          >
            <span>{{ tab.label }}</span>
            @if (tab.count !== undefined) {
              <span class="tab-count" [class.active]="activeTab() === tab.id">
                {{ tab.count }}
              </span>
            }
          </button>
        }
      </nav>
    </div>
  `,
  styles: [`
    .tabs-nav-wrapper {
      border-bottom: 1px solid var(--border-default);
      margin-bottom: var(--space-6);
      width: 100%;
      overflow-x: auto;
    }

    .tabs-nav {
      display: flex;
      align-items: center;
      gap: var(--space-6);
      white-space: nowrap;
    }

    .tab-btn {
      position: relative;
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-3) 0;
      background: transparent;
      border: none;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--text-secondary);
      cursor: pointer;
      transition: color var(--transition-fast);
      outline: none;

      &::after {
        content: '';
        position: absolute;
        bottom: -1px;
        left: 0;
        right: 0;
        height: 2px;
        background-color: transparent;
        transition: background-color var(--transition-fast);
      }

      &:hover {
        color: var(--text-primary);
      }

      &.active {
        color: var(--color-primary);
        font-weight: var(--font-weight-semibold);

        &::after {
          background-color: var(--color-primary);
        }
      }
    }

    .tab-count {
      padding: 1px 7px;
      font-size: var(--font-size-xs);
      border-radius: var(--radius-full);
      background-color: var(--bg-inset);
      color: var(--text-muted);

      &.active {
        background-color: var(--color-primary-light);
        color: var(--color-primary);
      }
    }
  `]
})
export class TabsComponent {
  readonly tabs = input.required<TabItem[]>();
  readonly activeTab = input.required<string>();
  readonly tabChange = output<string>();
}
