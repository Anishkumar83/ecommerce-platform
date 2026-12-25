import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PreferenceService } from '../../../core/services/preference.service';
import { AuthService } from '../../../core/services/auth.service';
import { ApplicationService } from '../../../core/services/application.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <aside
      class="sidebar-container surface-card"
      [class.collapsed]="prefService.preferences().sidebarCollapsed"
    >
      <!-- Active Application Header -->
      <div class="sidebar-top">
        <a [routerLink]="appService.activeApplication().route || '/admin/dashboard'" class="brand-link">
          <div
            class="brand-badge"
            [style.background]="'linear-gradient(135deg, ' + (appService.activeApplication().accentColor || 'var(--color-primary)') + ' 0%, #7c3aed 100%)'"
          >
            <!-- Application Icon Indicator -->
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="brand-icon">
              <rect x="3" y="3" width="7" height="7" rx="1.5"/>
              <rect x="14" y="3" width="7" height="7" rx="1.5"/>
              <rect x="14" y="14" width="7" height="7" rx="1.5"/>
              <rect x="3" y="14" width="7" height="7" rx="1.5"/>
            </svg>
          </div>
          @if (!prefService.preferences().sidebarCollapsed) {
            <div class="brand-text">
              <span class="brand-title">{{ appService.activeApplication().name || 'Administration' }}</span>
              <span class="brand-subtitle">{{ appCategoryLabel() }}</span>
            </div>
          }
        </a>
      </div>

      <!-- Application-Driven Navigation -->
      <nav class="sidebar-nav" aria-label="Application Navigation">
        @for (item of appService.currentNavigation(); track item.route) {
          @if (item.section && !prefService.preferences().sidebarCollapsed) {
            <div class="nav-section-header">{{ item.section }}</div>
          }
          <a
            [routerLink]="item.route"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: item.route === '/admin/dashboard' || item.route === '/party/dashboard' || item.route === '/workflow/dashboard' || item.route === '/product/dashboard' || item.route === '/order/dashboard' || item.route === '/payment/dashboard' || item.route === '/campaign/dashboard' || item.route === '/reports/dashboard' }"
            class="nav-link"
            [title]="prefService.preferences().sidebarCollapsed ? item.label : ''"
          >
            <div class="nav-icon-wrapper">
              @switch (item.icon) {
                @case ('dashboard') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect width="7" height="9" x="3" y="3" rx="1"/>
                    <rect width="7" height="5" x="14" y="3" rx="1"/>
                    <rect width="7" height="9" x="14" y="12" rx="1"/>
                    <rect width="7" height="5" x="3" y="16" rx="1"/>
                  </svg>
                }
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
                @case ('audit') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 20h9"/>
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                  </svg>
                }
                @case ('parties') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                  </svg>
                }
                @case ('relationships') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="18" cy="5" r="3"/>
                    <circle cx="6" cy="12" r="3"/>
                    <circle cx="18" cy="19" r="3"/>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                  </svg>
                }
                @case ('onboarding') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
                  </svg>
                }
                @case ('workflow') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="3" width="6" height="6" rx="1"/>
                    <rect x="15" y="3" width="6" height="6" rx="1"/>
                    <rect x="9" y="15" width="6" height="6" rx="1"/>
                    <path d="M6 9v3a1 1 0 0 0 1 1h4m0 0h4a1 1 0 0 0 1-1V9m-5 4v2"/>
                  </svg>
                }
                @case ('workflow-instance') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <polygon points="10 8 16 12 10 16 10 8"/>
                  </svg>
                }
                @case ('workflow-simulator') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polygon points="5 3 19 12 5 21 5 3"/>
                  </svg>
                }
                @case ('package') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="m7.5 4.27 9 5.15"/>
                    <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
                    <path d="m3.3 7 8.7 5 8.7-5"/>
                    <path d="M12 22V12"/>
                  </svg>
                }
                @case ('grid') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect width="7" height="7" x="3" y="3" rx="1"/>
                    <rect width="7" height="7" x="14" y="3" rx="1"/>
                    <rect width="7" height="7" x="14" y="14" rx="1"/>
                    <rect width="7" height="7" x="3" y="14" rx="1"/>
                  </svg>
                }
                @case ('inventory') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2Z"/>
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
                  </svg>
                }
                @case ('pricing') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/>
                    <path d="M12 6v12"/>
                  </svg>
                }
                @case ('shopping-cart') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="8" cy="21" r="1"/>
                    <circle cx="19" cy="21" r="1"/>
                    <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>
                  </svg>
                }
                @case ('truck') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect width="16" height="13" x="1" y="4" rx="2"/>
                    <polygon points="17 8 20 8 23 11 23 17 17 17 17 8"/>
                    <circle cx="5.5" cy="18.5" r="2.5"/>
                    <circle cx="18.5" cy="18.5" r="2.5"/>
                  </svg>
                }
                @case ('returns') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="1 4 1 10 7 10"/>
                    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>
                  </svg>
                }
                @case ('credit-card') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect width="20" height="14" x="2" y="5" rx="2"/>
                    <line x1="2" x2="22" y1="10" y2="10"/>
                  </svg>
                }
                @case ('methods') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M4 10h16"/>
                    <path d="M10 14h4"/>
                    <rect width="20" height="14" x="2" y="5" rx="2"/>
                  </svg>
                }
                @case ('refunds') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
                  </svg>
                }
                @case ('megaphone') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="m3 11 18-5v12L3 13v-2z"/>
                    <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>
                  </svg>
                }
                @case ('discounts') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M19 5 5 19"/>
                    <circle cx="6.5" cy="6.5" r="2.5"/>
                    <circle cx="17.5" cy="17.5" r="2.5"/>
                  </svg>
                }
                @case ('coupons') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect width="20" height="12" x="2" y="6" rx="2"/>
                    <path d="M12 12h.01"/>
                    <path d="M17 12h.01"/>
                    <path d="M7 12h.01"/>
                  </svg>
                }
                @case ('bar-chart') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="12" x2="12" y1="20" y2="10"/>
                    <line x1="18" x2="18" y1="20" y2="4"/>
                    <line x1="6" x2="6" y1="20" y2="16"/>
                  </svg>
                }
                @case ('reports') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" x2="8" y1="13" y2="13"/>
                    <line x1="16" x2="8" y1="17" y2="17"/>
                  </svg>
                }
                @case ('exports') {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                    <polyline points="7 10 12 15 17 10"/>
                    <line x1="12" x2="12" y1="15" y2="3"/>
                  </svg>
                }
                @default {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="3"/>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                  </svg>
                }
              }
            </div>
            @if (!prefService.preferences().sidebarCollapsed) {
              <span class="nav-label">{{ item.label }}</span>
              @if (item.badge) {
                <span class="nav-badge">{{ item.badge }}</span>
              }
            }
          </a>
        }
      </nav>

      <!-- Sidebar Footer -->
      <div class="sidebar-bottom">
        <div class="sidebar-user-card" [class.collapsed]="prefService.preferences().sidebarCollapsed">
          <div class="sidebar-avatar">{{ userInitials() }}</div>
          @if (!prefService.preferences().sidebarCollapsed) {
            <div class="sidebar-user-meta">
              <span class="sidebar-user-name">{{ authService.currentUser()?.username || 'Administrator' }}</span>
              <span class="sidebar-user-role text-truncate">{{ authService.currentUser()?.roles?.[0] || 'ADMIN' }}</span>
            </div>
            <button
              type="button"
              class="sidebar-logout-btn"
              (click)="logout()"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          }
        </div>

        <button
          type="button"
          class="collapse-btn"
          (click)="prefService.toggleSidebar()"
          [title]="prefService.preferences().sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            class="collapse-icon"
            [class.rotated]="prefService.preferences().sidebarCollapsed"
          >
            <polyline points="11 19 4 12 11 5"></polyline>
            <polyline points="18 19 11 12 18 5"></polyline>
          </svg>
          @if (!prefService.preferences().sidebarCollapsed) {
            <span class="collapse-label">Collapse Sidebar</span>
          }
        </button>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar-container {
      width: var(--sidebar-width-expanded);
      height: 100vh;
      position: sticky;
      top: 0;
      display: flex;
      flex-direction: column;
      background-color: var(--bg-surface);
      border-right: 1px solid var(--border-default);
      transition: width var(--transition-normal), background-color var(--transition-fast), border-color var(--transition-fast);
      z-index: 100;
      flex-shrink: 0;
      overflow: hidden;

      &.collapsed {
        width: var(--sidebar-width-collapsed);

        .brand-link {
          justify-content: center;
          padding: var(--space-4) 0;
        }

        .nav-link {
          justify-content: center;
          padding: var(--space-3) 0;
        }

        .collapse-btn {
          justify-content: center;
          padding: var(--space-3) 0;
        }
      }
    }

    .sidebar-top {
      height: var(--navbar-height);
      display: flex;
      align-items: center;
      padding: 0 var(--space-4);
      border-bottom: 1px solid var(--border-subtle);
    }

    .brand-link {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      text-decoration: none;
      width: 100%;
    }

    .brand-badge {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-md);
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      box-shadow: 0 4px 12px -2px var(--color-primary-glow);
      transition: transform 200ms ease;

      &:hover {
        transform: scale(1.05);
      }
    }

    .brand-icon {
      width: 18px;
      height: 18px;
    }

    .brand-text {
      display: flex;
      flex-direction: column;
      overflow: hidden;
      white-space: nowrap;
    }

    .brand-title {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      letter-spacing: -0.01em;
      line-height: 1.2;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .brand-subtitle {
      font-size: 10px;
      font-weight: var(--font-weight-semibold);
      color: var(--color-primary);
      letter-spacing: 0.04em;
      text-transform: uppercase;
      margin-top: 1px;
    }

    .sidebar-nav {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 3px;
      padding: var(--space-3) var(--space-3);
      overflow-y: auto;
    }

    .nav-section-header {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--text-muted);
      text-transform: uppercase;
      padding: var(--space-3) var(--space-3) var(--space-1);
    }

    .nav-link {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: 9px var(--space-3);
      border-radius: var(--radius-md);
      color: var(--text-secondary);
      text-decoration: none;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      transition: all 180ms cubic-bezier(0.16, 1, 0.3, 1);
      white-space: nowrap;

      &:hover {
        background-color: var(--bg-surface-hover);
        color: var(--text-primary);
        transform: translateX(2px);

        .nav-icon-wrapper svg {
          color: var(--color-primary);
        }
      }

      &.active {
        background-color: var(--color-primary-light);
        color: var(--color-primary);
        font-weight: var(--font-weight-semibold);
        box-shadow: inset 3px 0 0 var(--color-primary);

        .nav-icon-wrapper svg {
          color: var(--color-primary);
        }
      }
    }

    .nav-icon-wrapper {
      width: 20px;
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      svg {
        width: 17px;
        height: 17px;
        color: var(--text-muted);
        transition: color var(--transition-fast);
      }
    }

    .nav-label {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .nav-badge {
      font-size: 10px;
      font-weight: 600;
      padding: 1px 6px;
      border-radius: var(--radius-full);
      background-color: var(--color-primary-light);
      color: var(--color-primary);
    }

    .sidebar-user-card {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      padding: 8px 10px;
      border-radius: var(--radius-md);
      background-color: var(--bg-surface-elevated);
      border: 1px solid var(--border-subtle);
      margin-bottom: var(--space-2);
      transition: background-color var(--transition-fast);

      &.collapsed {
        justify-content: center;
        padding: 4px 0;
        background: transparent;
        border-color: transparent;
      }
    }

    .sidebar-avatar {
      width: 32px;
      height: 32px;
      border-radius: var(--radius-full);
      background: var(--color-primary-gradient);
      color: #ffffff;
      font-weight: var(--font-weight-bold);
      font-size: var(--font-size-xs);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .sidebar-user-meta {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      min-width: 0;
    }

    .sidebar-user-name {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sidebar-user-role {
      font-size: 10px;
      color: var(--text-muted);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sidebar-logout-btn {
      width: 26px;
      height: 26px;
      border-radius: var(--radius-sm);
      border: none;
      background: transparent;
      color: var(--text-muted);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      flex-shrink: 0;
      transition: all var(--transition-fast);

      svg {
        width: 14px;
        height: 14px;
      }

      &:hover {
        background-color: rgba(239, 68, 68, 0.15);
        color: var(--color-danger);
      }
    }

    .sidebar-bottom {
      padding: var(--space-3);
      border-top: 1px solid var(--border-subtle);
    }

    .collapse-btn {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      width: 100%;
      padding: var(--space-2) var(--space-3);
      background: transparent;
      border: none;
      border-radius: var(--radius-md);
      color: var(--text-secondary);
      cursor: pointer;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      transition: all var(--transition-fast);

      &:hover {
        background-color: var(--bg-surface-hover);
        color: var(--text-primary);
      }
    }

    .collapse-icon {
      width: 16px;
      height: 16px;
      transition: transform var(--transition-normal);

      &.rotated {
        transform: rotate(180deg);
      }
    }
  `]
})
export class SidebarComponent {
  readonly prefService = inject(PreferenceService);
  readonly authService = inject(AuthService);
  readonly appService = inject(ApplicationService);

  appCategoryLabel(): string {
    const code = this.appService.activeApplication()?.code;
    switch (code) {
      case 'ADMIN': return 'Platform Security';
      case 'PARTY': return 'Ecosystem & CRM';
      case 'WORKFLOW': return 'Process Automation';
      case 'PRODUCT': return 'Catalog & Inventory';
      case 'ORDER': return 'Fulfillment';
      case 'PAYMENT': return 'Finance & Settlement';
      case 'CAMPAIGN': return 'Marketing & Growth';
      case 'REPORTING': return 'Business Insights';
      default: return 'Application';
    }
  }

  userInitials(): string {
    const name = this.authService.currentUser()?.username || 'Admin';
    return name.substring(0, 2).toUpperCase();
  }

  logout(): void {
    this.authService.logout().subscribe();
  }
}
