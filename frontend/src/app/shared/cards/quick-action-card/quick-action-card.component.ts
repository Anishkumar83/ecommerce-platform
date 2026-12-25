import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-quick-action-card',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    @if (routerLink()) {
      <a [routerLink]="routerLink()" class="quick-action-card surface-card">
        <ng-container *ngTemplateOutlet="cardContent"></ng-container>
      </a>
    } @else {
      <button type="button" class="quick-action-card surface-card btn-reset" (click)="action.emit()">
        <ng-container *ngTemplateOutlet="cardContent"></ng-container>
      </button>
    }

    <ng-template #cardContent>
      <div class="action-icon-wrapper">
        <ng-content select="[icon]"></ng-content>
      </div>
      <div class="action-text">
        <h4 class="action-title">{{ title() }}</h4>
        @if (description()) {
          <p class="action-desc">{{ description() }}</p>
        }
      </div>
      <div class="action-arrow">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="arrow-icon">
          <polyline points="9 18 15 12 9 6"></polyline>
        </svg>
      </div>
    </ng-template>
  `,
  styles: [`
    .quick-action-card {
      display: flex;
      align-items: center;
      gap: var(--space-4);
      padding: var(--space-4) var(--space-5);
      text-decoration: none;
      width: 100%;
      cursor: pointer;
      text-align: left;
      transition: transform 250ms cubic-bezier(0.16, 1, 0.3, 1),
                  box-shadow 250ms cubic-bezier(0.16, 1, 0.3, 1),
                  border-color 200ms ease,
                  background-color 200ms ease;

      &:hover {
        border-color: var(--border-hover);
        transform: translateY(-3px);
        box-shadow: var(--shadow-lg);
        background: linear-gradient(135deg, var(--bg-surface) 0%, var(--bg-surface-hover) 100%);

        .action-icon-wrapper {
          transform: scale(1.08);
          background-color: var(--color-primary);
          color: #ffffff;
          box-shadow: 0 4px 12px -2px rgba(99, 102, 241, 0.45);
        }

        .action-title {
          color: var(--color-primary);
        }

        .action-arrow {
          transform: translateX(5px);
          color: var(--color-primary);
        }
      }
    }

    .btn-reset {
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      font-family: inherit;
    }

    .action-icon-wrapper {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 42px;
      height: 42px;
      border-radius: var(--radius-md);
      background-color: var(--color-primary-light);
      color: var(--color-primary);
      flex-shrink: 0;
      transition: all 250ms cubic-bezier(0.16, 1, 0.3, 1);

      ::ng-deep svg {
        width: 20px;
        height: 20px;
      }
    }

    .action-text {
      flex: 1;
    }

    .action-title {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
      transition: color 150ms ease;
    }

    .action-desc {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      margin: 2px 0 0 0;
    }

    .action-arrow {
      color: var(--text-muted);
      transition: transform 250ms cubic-bezier(0.16, 1, 0.3, 1), color 150ms ease;
      display: flex;
      align-items: center;
    }

    .arrow-icon {
      width: 18px;
      height: 18px;
    }
  `]
})
export class QuickActionCardComponent {
  readonly title = input.required<string>();
  readonly description = input<string>();
  readonly routerLink = input<string>();
  readonly action = output<void>();
}
