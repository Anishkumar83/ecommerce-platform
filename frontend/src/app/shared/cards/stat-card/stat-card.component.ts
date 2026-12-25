import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SkeletonComponent } from '../../components/skeleton/skeleton.component';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  imports: [CommonModule, SkeletonComponent],
  template: `
    <div class="stat-card surface-card">
      <div class="stat-header">
        <span class="stat-title">{{ title() }}</span>
        <div class="stat-icon" [ngClass]="'icon-' + iconType()">
          @switch (iconType()) {
            @case ('users') {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                <circle cx="9" cy="7" r="4"/>
                <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
              </svg>
            }
            @case ('roles') {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            }
            @case ('permissions') {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect width="18" height="18" x="3" y="3" rx="2"/>
                <path d="m9 12 2 2 4-4"/>
              </svg>
            }
            @case ('sessions') {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect width="20" height="14" x="2" y="3" rx="2"/>
                <line x1="8" x2="16" y1="21" y2="21"/>
                <line x1="12" x2="12" y1="17" y2="21"/>
              </svg>
            }
            @default {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
            }
          }
        </div>
      </div>

      <div class="stat-body">
        @if (loading()) {
          <app-skeleton [height]="'2.25rem'" [width]="'50%'"></app-skeleton>
        } @else {
          <div class="stat-value">{{ value() }}</div>
          @if (progress() !== undefined) {
            <div class="stat-progress-track">
              <div class="stat-progress-bar" [style.width.%]="progress()"></div>
            </div>
          }
        }
      </div>

      <div class="stat-footer">
        @if (trend()) {
          <span class="trend-badge" [class.positive]="trend()!.isPositive" [class.negative]="!trend()!.isPositive">
            @if (trend()!.isPositive) {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="trend-icon">
                <polyline points="18 15 12 9 6 15"></polyline>
              </svg>
            } @else {
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="trend-icon">
                <polyline points="6 9 12 15 18 9"></polyline>
              </svg>
            }
            {{ trend()!.value }}%
          </span>
        }
        @if (description()) {
          <span class="stat-description">{{ description() }}</span>
        }
      </div>
    </div>
  `,
  styles: [`
    .stat-card {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      position: relative;
      overflow: hidden;
      cursor: default;
      transition: transform 250ms cubic-bezier(0.16, 1, 0.3, 1),
                  box-shadow 250ms cubic-bezier(0.16, 1, 0.3, 1),
                  border-color 200ms ease;

      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        background: var(--color-primary-gradient);
        opacity: 0;
        transform: scaleX(0.4);
        transition: transform 250ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease;
      }

      &:hover {
        transform: translateY(-3px);
        box-shadow: var(--shadow-lg);
        border-color: var(--border-hover);

        &::before {
          opacity: 1;
          transform: scaleX(1);
        }

        .stat-icon {
          transform: scale(1.08);
        }
      }
    }

    .stat-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .stat-title {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--text-secondary);
    }

    .stat-icon {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 40px;
      height: 40px;
      border-radius: var(--radius-md);
      background-color: var(--bg-inset);
      color: var(--text-secondary);
      transition: transform 250ms cubic-bezier(0.16, 1, 0.3, 1), background-color 200ms ease;

      svg {
        width: 20px;
        height: 20px;
      }

      &.icon-users {
        background-color: rgba(99, 102, 241, 0.12);
        color: var(--color-primary);
      }

      &.icon-roles {
        background-color: rgba(16, 185, 129, 0.12);
        color: var(--color-success);
      }

      &.icon-permissions {
        background-color: rgba(245, 158, 11, 0.12);
        color: var(--color-warning);
      }

      &.icon-sessions {
        background-color: rgba(6, 182, 212, 0.12);
        color: var(--color-accent);
      }
    }

    .stat-value {
      font-size: var(--font-size-3xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      letter-spacing: -0.025em;
      line-height: 1;
    }

    .stat-footer {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--font-size-xs);
    }

    .trend-badge {
      display: inline-flex;
      align-items: center;
      gap: 2px;
      font-weight: var(--font-weight-semibold);
      padding: 2px 7px;
      border-radius: var(--radius-sm);
      transition: transform 150ms ease;

      &.positive {
        background-color: var(--color-success-bg);
        color: var(--color-success);
        border: 1px solid var(--color-success-border);
      }

      &.negative {
        background-color: var(--color-danger-bg);
        color: var(--color-danger);
        border: 1px solid var(--color-danger-border);
      }
    }

    .trend-icon {
      width: 12px;
      height: 12px;
    }

    .stat-description {
      color: var(--text-muted);
    }

    .stat-progress-track {
      width: 100%;
      height: 4px;
      background-color: var(--bg-inset);
      border-radius: var(--radius-full);
      overflow: hidden;
      margin-top: 6px;
    }

    .stat-progress-bar {
      height: 100%;
      background: var(--color-primary-gradient);
      border-radius: var(--radius-full);
      transition: width 0.7s cubic-bezier(0.16, 1, 0.3, 1);
    }
  `]
})
export class StatCardComponent {
  readonly title = input.required<string>();
  readonly value = input<string | number>('0');
  readonly description = input<string>();
  readonly trend = input<{ value: number; isPositive: boolean }>();
  readonly iconType = input<'users' | 'roles' | 'permissions' | 'sessions' | 'default'>('default');
  readonly loading = input<boolean>(false);
  readonly progress = input<number>();
}
