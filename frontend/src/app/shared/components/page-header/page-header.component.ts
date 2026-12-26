import { Component, input } from '@angular/core';
import { RouterModule } from '@angular/router';

export interface BreadcrumbItem {
  label: string;
  url?: string;
}

/** Title row of every page. Project `[lead]` for an avatar, `[meta]` for status beside the title, buttons as default content. */
@Component({
  selector: 'app-page-header',
  standalone: true,
  imports: [RouterModule],
  template: `
    <header class="page-header">
      <div class="titles">
        @if (breadcrumbs()?.length) {
          <nav class="crumbs" aria-label="Breadcrumb">
            @for (item of breadcrumbs()!; track $index; let last = $last) {
              @if (item.url && !last) {
                <a [routerLink]="item.url">{{ item.label }}</a>
              } @else {
                <span [attr.aria-current]="last ? 'page' : null">{{ item.label }}</span>
              }
              @if (!last) {
                <span class="sep" aria-hidden="true">/</span>
              }
            }
          </nav>
        }
        <div class="title-row">
          <ng-content select="[lead]"></ng-content>
          <h1 class="page-title">{{ title() }}</h1>
          <ng-content select="[meta]"></ng-content>
        </div>
        @if (subtitle()) {
          <p class="page-subtitle">{{ subtitle() }}</p>
        }
      </div>
      <div class="actions">
        <ng-content></ng-content>
      </div>
    </header>
  `,
  styles: [
    `
      .page-header {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: var(--space-4) var(--space-6);
      }
      .titles {
        min-width: 0;
      }
      .crumbs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: var(--space-2);
        font-size: var(--font-size-sm);
        color: var(--text-muted);
      }
      .crumbs a {
        color: var(--text-muted);
      }
      .crumbs a:hover {
        color: var(--color-primary);
        text-decoration: underline;
      }
      .sep {
        color: var(--border-strong);
      }
      .title-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: var(--space-2) var(--space-3);
      }
      .page-title {
        overflow-wrap: anywhere;
      }
      .page-subtitle {
        margin-top: var(--space-1);
        color: var(--text-muted);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: var(--space-2);
      }
      .actions:empty {
        display: none;
      }
    `,
  ],
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly breadcrumbs = input<BreadcrumbItem[]>();
}
