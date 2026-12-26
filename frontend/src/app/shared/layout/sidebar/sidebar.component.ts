import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ApplicationService } from '../../../core/services/application.service';
import { PreferenceService } from '../../../core/services/preference.service';
import { IconComponent } from '../../components/icon/icon.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterModule, IconComponent],
  template: `
    <aside class="sidebar" [class.collapsed]="collapsed()">
      <a
        class="brand"
        [routerLink]="appService.activeApplication().route || '/admin/dashboard'"
        [title]="collapsed() ? appService.activeApplication().name : ''"
      >
        <span class="mark" aria-hidden="true"><app-icon [name]="appService.activeApplication().icon" /></span>
        @if (!collapsed()) {
          <span class="brand-name">{{ appService.activeApplication().name || 'Administration' }}</span>
        }
      </a>

      <nav class="links" aria-label="Application navigation">
        @for (item of appService.currentNavigation(); track item.route) {
          @if (item.section && !collapsed()) {
            <div class="section">{{ item.section }}</div>
          }
          <a
            class="link"
            [routerLink]="item.route"
            routerLinkActive="active"
            ariaCurrentWhenActive="page"
            [routerLinkActiveOptions]="{ exact: item.route.endsWith('/dashboard') }"
            [title]="collapsed() ? item.label : ''"
          >
            <app-icon [name]="item.icon" [size]="18" />
            @if (!collapsed()) {
              <span class="label">{{ item.label }}</span>
              @if (item.badge) {
                <span class="count">{{ item.badge }}</span>
              }
            }
          </a>
        }
      </nav>

      <button
        type="button"
        class="link collapse"
        (click)="prefService.toggleSidebar()"
        [attr.aria-expanded]="!collapsed()"
        [attr.aria-label]="collapsed() ? 'Expand sidebar' : 'Collapse sidebar'"
      >
        <app-icon name="panel" [size]="18" />
        @if (!collapsed()) {
          <span class="label">Collapse</span>
        }
      </button>
    </aside>
  `,
  styles: [
    `
      .sidebar {
        position: sticky;
        top: 0;
        display: flex;
        flex-direction: column;
        width: var(--sidebar-width-expanded);
        height: 100vh;
        padding-bottom: var(--space-3);
        background: var(--nav-bg);
        color: var(--nav-text);
      }
      .collapsed {
        width: var(--sidebar-width-collapsed);
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 10px;
        height: var(--navbar-height);
        padding: 0 14px;
        margin-bottom: var(--space-3);
        border-bottom: 1px solid var(--nav-border);
        color: var(--nav-text-strong);
      }
      .mark {
        display: grid;
        flex: none;
        place-items: center;
        width: 32px;
        height: 32px;
        border-radius: var(--radius-sm);
        background: var(--color-signal);
        color: #0d2c34;
      }
      .brand-name {
        font-size: var(--font-size-md);
        font-weight: 620;
        font-stretch: 92%;
        line-height: 1.2;
      }
      .links {
        flex: 1;
        overflow-y: auto;
      }
      .section {
        padding: var(--space-4) var(--space-5) var(--space-1);
        font-size: var(--font-size-xs);
        color: var(--nav-text-muted);
      }
      .link {
        position: relative;
        display: flex;
        align-items: center;
        gap: var(--space-3);
        width: 100%;
        height: 38px;
        padding: 0 var(--space-5);
        border: 0;
        background: none;
        color: var(--nav-text);
        font: inherit;
        text-align: left;
        cursor: pointer;
        transition: background var(--transition-fast), color var(--transition-fast), padding var(--transition-normal);
      }
      .link:hover {
        background: var(--nav-bg-hover);
        color: var(--nav-text-strong);
      }
      .link:focus-visible,
      .brand:focus-visible {
        box-shadow: inset 0 0 0 2px var(--color-signal);
        border-radius: 0;
      }
      .link.active {
        background: var(--nav-bg-active);
        color: var(--nav-text-strong);
        font-weight: 550;
      }
      .link app-icon {
        transition: transform var(--transition-spring);
      }
      .link:hover app-icon {
        transform: scale(1.18);
      }
      .link::before {
        content: '';
        position: absolute;
        inset: 0 auto 0 0;
        width: 4px;
        background: var(--color-signal);
        transform: scaleY(0);
        transition: transform var(--transition-spring);
      }
      .link:hover::before {
        transform: scaleY(0.4);
      }
      .link.active::before {
        transform: none;
      }
      .label {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .count {
        font-size: var(--font-size-xs);
        color: var(--nav-text-muted);
      }
      .collapse {
        color: var(--nav-text-muted);
      }
      @media (max-width: 1024px) {
        .collapse {
          display: none;
        }
      }
    `,
  ],
})
export class SidebarComponent {
  readonly prefService = inject(PreferenceService);
  readonly appService = inject(ApplicationService);

  collapsed(): boolean {
    return this.prefService.preferences().sidebarCollapsed;
  }
}
