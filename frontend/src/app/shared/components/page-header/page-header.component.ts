import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

export interface BreadcrumbItem {
  label: string;
  url?: string;
}

@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <header class="page-header">
      <div class="header-content">
        @if (breadcrumbs() && breadcrumbs()!.length > 0) {
          <nav class="breadcrumb-nav" aria-label="Breadcrumb">
            <ol class="breadcrumb-list">
              @for (item of breadcrumbs()!; track $index; let last = $last) {
                <li class="breadcrumb-item">
                  @if (item.url && !last) {
                    <a [routerLink]="item.url" class="breadcrumb-link">{{ item.label }}</a>
                    <span class="breadcrumb-separator">/</span>
                  } @else {
                    <span class="breadcrumb-current" [attr.aria-current]="last ? 'page' : null">{{ item.label }}</span>
                  }
                </li>
              }
            </ol>
          </nav>
        }

        <div class="header-titles">
          <h1 class="page-title">{{ title() }}</h1>
          @if (subtitle()) {
            <p class="page-subtitle">{{ subtitle() }}</p>
          }
        </div>
      </div>

      <div class="header-actions">
        <ng-content></ng-content>
      </div>
    </header>
  `,
  styles: [`
    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-4);
      margin-bottom: var(--space-6);
      flex-wrap: wrap;
    }

    .header-content {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .breadcrumb-nav {
      margin-bottom: var(--space-1);
    }

    .breadcrumb-list {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      list-style: none;
      padding: 0;
      margin: 0;
      font-size: var(--font-size-xs);
    }

    .breadcrumb-link {
      color: var(--text-muted);
      transition: color var(--transition-fast);
      &:hover {
        color: var(--text-primary);
      }
    }

    .breadcrumb-separator {
      color: var(--border-strong);
      margin-left: var(--space-1);
    }

    .breadcrumb-current {
      color: var(--text-secondary);
      font-weight: var(--font-weight-medium);
    }

    .page-title {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      letter-spacing: -0.02em;
      margin: 0;
    }

    .page-subtitle {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      margin: 0;
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      flex-wrap: wrap;
    }
  `]
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly breadcrumbs = input<BreadcrumbItem[]>();
}
