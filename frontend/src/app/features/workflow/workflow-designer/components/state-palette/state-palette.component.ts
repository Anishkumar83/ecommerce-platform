import { Component, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StateType } from '../../../models/workflow.models';

export interface StatePaletteItem {
  type: StateType;
  title: string;
  subtitle: string;
  icon: string;
  color: string;
  badgeText: string;
}

@Component({
  selector: 'app-state-palette',
  standalone: true,
  imports: [CommonModule],
  template: `
    <aside class="state-palette-panel">
      <div class="palette-header">
        <div class="header-title-row">
          <div class="title-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="palette-hdr-icon">
              <rect x="3" y="3" width="7" height="7"/>
              <rect x="14" y="3" width="7" height="7"/>
              <rect x="14" y="14" width="7" height="7"/>
              <rect x="3" y="14" width="7" height="7"/>
            </svg>
            <h3>State Palette</h3>
          </div>
          <button
            type="button"
            class="btn-collapse-palette"
            (click)="collapse.emit()"
            title="Collapse State Palette (Ctrl+B)"
            aria-label="Collapse State Palette"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="collapse-icon">
              <polyline points="11 17 6 12 11 7"/>
              <polyline points="18 17 13 12 18 7"/>
            </svg>
          </button>
        </div>
        <p class="palette-subtitle">Click to add state to canvas</p>
      </div>

      <div class="palette-items-list">
        @for (item of paletteItems; track item.type) {
          <div
            class="palette-state-card"
            (click)="onAddState(item.type)"
            [title]="'Add ' + item.title + ' to workflow'"
            role="button"
            tabindex="0"
            (keydown.enter)="onAddState(item.type)"
            (keydown.space)="onAddState(item.type)"
          >
            <div class="state-icon-box" [style.background-color]="item.color + '15'" [style.color]="item.color">
              <div [innerHTML]="item.icon"></div>
            </div>
            <div class="state-card-info">
              <div class="state-title-row">
                <span class="state-card-title">{{ item.title }}</span>
                <span class="state-card-badge" [style.color]="item.color" [style.background-color]="item.color + '18'">
                  {{ item.badgeText }}
                </span>
              </div>
              <span class="state-card-desc">{{ item.subtitle }}</span>
            </div>
            <button class="btn-add-state-inline" [title]="'Add ' + item.title" tabindex="-1">
              +
            </button>
          </div>
        }
      </div>

      <div class="palette-footer-guide">
        <div class="guide-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="guide-icon">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="16" x2="12" y2="12"/>
            <line x1="12" y1="8" x2="12.01" y2="8"/>
          </svg>
          <span>Connection Guide</span>
        </div>
        <div class="guide-rows">
          <div class="guide-row">
            <span class="guide-dot success-dot"></span>
            <span class="guide-label">Next / Success transition</span>
          </div>
          <div class="guide-row">
            <span class="guide-dot decision-dot"></span>
            <span class="guide-label">Decision Yes / No branches</span>
          </div>
          <div class="guide-row">
            <span class="guide-dot failure-dot"></span>
            <span class="guide-label">Failure / Reject transition</span>
          </div>
        </div>
      </div>
    </aside>
  `,
  styles: [`
    .state-palette-panel {
      display: flex;
      flex-direction: column;
      width: 250px;
      min-width: 250px;
      height: 100%;
      background: var(--side-bg, #ffffff);
      border-right: 1px solid var(--side-border, #e2e8f0);
      overflow-y: auto;
      user-select: none;
    }

    .palette-header {
      padding: 16px 16px 12px;
      border-bottom: 1px solid var(--side-border, #e2e8f0);
      background: var(--side-bg, #ffffff);
    }

    .header-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;

      h3 {
        margin: 0;
        font-size: 13.5px;
        font-weight: 700;
        letter-spacing: -0.01em;
        color: var(--side-text-primary, #0f172a);
        text-wrap: balance;
      }
    }

    .title-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-collapse-palette {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      padding: 0;
      background: transparent;
      border: 1px solid transparent;
      border-radius: 5px;
      color: #64748b;
      cursor: pointer;
      transition: all 130ms ease;

      &:hover {
        background: var(--bg-surface-hover);
        border-color: var(--border-default);
        color: var(--text-primary);
      }
    }

    .collapse-icon {
      width: 14px;
      height: 14px;
    }

    .palette-hdr-icon {
      width: 16px;
      height: 16px;
      color: var(--color-primary);
    }

    .palette-subtitle {
      margin: 4px 0 0 24px;
      font-size: 11px;
      color: var(--side-text-secondary, #64748b);
      text-wrap: pretty;
    }

    .palette-items-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 14px 12px;
      flex: 1;
    }

    .palette-state-card {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 9px 10px;
      background: var(--side-card-bg, #f8fafc);
      border: 1px solid var(--side-card-border, #e2e8f0);
      border-radius: 8px;
      cursor: pointer;
      transition: all 180ms cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        background: var(--side-card-hover, #f1f5f9);
        border-color: var(--border-hover);
        transform: translateY(-2px);
        box-shadow: var(--shadow-sm);

        .btn-add-state-inline {
          opacity: 1;
          color: var(--color-primary);
          background: var(--color-primary-light);
        }
      }

      &:active {
        transform: translateY(0);
      }
    }

    .state-icon-box {
      width: 32px;
      height: 32px;
      border-radius: 7px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      ::ng-deep svg {
        width: 16px;
        height: 16px;
      }
    }

    .state-card-info {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .state-title-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 4px;
    }

    .state-card-title {
      font-size: 12px;
      font-weight: 600;
      color: var(--side-text-primary, #0f172a);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .state-card-badge {
      font-size: 9.5px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 4px;
      text-transform: uppercase;
      letter-spacing: 0.02em;
    }

    .state-card-desc {
      font-size: 10.5px;
      color: var(--side-text-secondary, #64748b);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .btn-add-state-inline {
      width: 22px;
      height: 22px;
      border-radius: 5px;
      border: none;
      background: transparent;
      color: #94a3b8;
      font-size: 14px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      opacity: 0.6;
      transition: all 150ms ease;
    }

    .palette-footer-guide {
      margin-top: auto;
      padding: 12px 14px;
      border-top: 1px solid var(--side-border, #e2e8f0);
      background: var(--side-card-bg, #f8fafc);
    }

    .guide-title {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 600;
      color: var(--side-text-secondary, #64748b);
      margin-bottom: 8px;
    }

    .guide-icon {
      width: 12px;
      height: 12px;
    }

    .guide-rows {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .guide-row {
      display: flex;
      align-items: center;
      gap: 7px;
      font-size: 10.5px;
      color: var(--side-text-secondary, #64748b);
    }

    .guide-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;

      &.success-dot { background: #10b981; }
      &.decision-dot { background: #f59e0b; }
      &.failure-dot { background: #ef4444; }
    }
  `]
})
export class StatePaletteComponent {
  @Output() addState = new EventEmitter<StateType>();
  @Output() collapse = new EventEmitter<void>();

  readonly paletteItems: StatePaletteItem[] = [
    {
      type: 'INITIAL',
      title: 'Start State',
      subtitle: 'Workflow entry point',
      icon: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
      color: '#10b981',
      badgeText: 'Entry'
    },
    {
      type: 'INPUT',
      title: 'User Task',
      subtitle: 'Form submission & input',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
      color: '#4f46e5',
      badgeText: 'User'
    },
    {
      type: 'SYSTEM_TASK',
      title: 'System Task',
      subtitle: 'Microservice / API execution',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
      color: '#9333ea',
      badgeText: 'Service'
    },
    {
      type: 'DECISION',
      title: 'Decision State',
      subtitle: 'Condition branching (Yes/No)',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2l10 10-10 10L2 12z"/></svg>',
      color: '#f59e0b',
      badgeText: 'Branch'
    },
    {
      type: 'FORK',
      title: 'Fork State',
      subtitle: 'Parallel branch execution',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><circle cx="18" cy="6" r="3"/><path d="M18 9v1a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9"/><path d="M12 12v3"/></svg>',
      color: '#8b5cf6',
      badgeText: 'Fork'
    },
    {
      type: 'JOIN',
      title: 'Join State',
      subtitle: 'Wait & join parallel branches',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><path d="M6 15v-1a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1"/><path d="M12 12V9"/></svg>',
      color: '#8b5cf6',
      badgeText: 'Join'
    },
    {
      type: 'WAIT',
      title: 'Timer / Wait',
      subtitle: 'Timer delay or event wait',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
      color: '#06b6d4',
      badgeText: 'Wait'
    },
    {
      type: 'HUMAN_REVIEW',
      title: 'Human Review',
      subtitle: 'Compliance & approval task',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><polyline points="17 11 19 13 23 9"/></svg>',
      color: '#d97706',
      badgeText: 'Review'
    },
    {
      type: 'TERMINAL_SUCCESS',
      title: 'End State',
      subtitle: 'Workflow completion',
      icon: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>',
      color: '#ef4444',
      badgeText: 'Exit'
    }
  ];

  onAddState(type: StateType): void {
    this.addState.emit(type);
  }
}
