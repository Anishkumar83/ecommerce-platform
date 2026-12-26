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
  styles: [
    `
      .tabs-nav-wrapper { overflow-x: auto; border-bottom: 1px solid var(--border-default); }
      .tabs-nav { display: flex; gap: var(--space-6); }
      .tab-btn { display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0; border: 0; border-bottom: 2px solid transparent; margin-bottom: -1px; background: none; color: var(--text-muted); font: inherit; font-weight: 550; white-space: nowrap; cursor: pointer; }
      .tab-btn:hover { color: var(--text-primary); }
      .tab-btn.active { color: var(--text-primary); border-bottom-color: var(--color-primary); }
      .tab-count { color: var(--text-muted); font-weight: 400; font-variant-numeric: tabular-nums; }
    `,
  ],
})
export class TabsComponent {
  readonly tabs = input.required<TabItem[]>();
  readonly activeTab = input.required<string>();
  readonly tabChange = output<string>();
}
