import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StatusBadgeComponent } from '../../components/status-badge/status-badge.component';
import { SkeletonComponent } from '../../components/skeleton/skeleton.component';

export interface ActivityItem {
  id?: string | number;
  title: string;
  subtitle?: string;
  timestamp: string;
  status?: string;
}

@Component({
  selector: 'app-activity-card',
  standalone: true,
  imports: [CommonModule, StatusBadgeComponent, SkeletonComponent],
  template: `
    <div class="activity-card surface-card">
      <div class="activity-header">
        <h3 class="activity-title">{{ title() }}</h3>
        <ng-content select="[action]"></ng-content>
      </div>

      <div class="activity-list">
        @if (loading()) {
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="activity-item-skeleton">
              <app-skeleton [shape]="'circle'" [width]="'32px'" [height]="'32px'"></app-skeleton>
              <div class="skeleton-text">
                <app-skeleton [width]="'60%'" [height]="'14px'"></app-skeleton>
                <app-skeleton [width]="'40%'" [height]="'12px'"></app-skeleton>
              </div>
            </div>
          }
        } @else if (!items() || items()!.length === 0) {
          <div class="activity-empty">No recent activity</div>
        } @else {
          @for (item of items()!; track item.id || $index) {
            <div class="activity-item">
              <div class="activity-bullet"></div>
              <div class="activity-content">
                <div class="activity-top">
                  <span class="activity-item-title">{{ item.title }}</span>
                  @if (item.status) {
                    <app-status-badge [status]="item.status"></app-status-badge>
                  }
                </div>
                @if (item.subtitle) {
                  <p class="activity-item-subtitle">{{ item.subtitle }}</p>
                }
                <span class="activity-item-time">{{ item.timestamp | date:'short' }}</span>
              </div>
            </div>
          }
        }
      </div>
    </div>
  `,
  styles: [`
    .activity-card {
      padding: var(--space-5);
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      height: 100%;
    }

    .activity-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .activity-title {
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }

    .activity-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
    }

    .activity-item {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      position: relative;
      padding: var(--space-1) var(--space-2);
      border-radius: var(--radius-md);
      transition: background-color 150ms ease;

      &:hover {
        background-color: var(--bg-surface-hover);

        .activity-bullet {
          transform: scale(1.2);
          box-shadow: 0 0 0 3px var(--bg-surface), 0 0 10px rgba(99, 102, 241, 0.6);
        }
      }

      &:not(:last-child)::after {
        content: '';
        position: absolute;
        left: 13px;
        top: 22px;
        bottom: -16px;
        width: 1px;
        background-color: var(--border-default);
      }
    }

    .activity-bullet {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      background: var(--color-primary-gradient);
      margin-top: 5px;
      flex-shrink: 0;
      box-shadow: 0 0 0 3px var(--bg-surface), 0 0 6px rgba(99, 102, 241, 0.35);
      z-index: 1;
      transition: transform 200ms ease, box-shadow 200ms ease;
    }

    .activity-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .activity-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-2);
    }

    .activity-item-title {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--text-primary);
    }

    .activity-item-subtitle {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 0;
    }

    .activity-item-time {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
    }

    .activity-empty {
      padding: var(--space-6);
      text-align: center;
      color: var(--text-muted);
      font-size: var(--font-size-sm);
    }

    .activity-item-skeleton {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .skeleton-text {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
  `]
})
export class ActivityCardComponent {
  readonly title = input<string>('Recent Activity');
  readonly items = input<ActivityItem[]>([]);
  readonly loading = input<boolean>(false);
}
