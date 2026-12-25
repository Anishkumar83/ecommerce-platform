import { Component, inject, computed, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PreferenceService } from '../../../core/services/preference.service';
import { ApplicationService } from '../../../core/services/application.service';
import { AuthService } from '../../../core/services/auth.service';
import { environment } from '../../../core/config/environment.config';
import { ApplicationSwitcherComponent } from '../application-switcher/application-switcher.component';
import { UserProfileMenuComponent } from '../user-profile-menu/user-profile-menu.component';

@Component({
  selector: 'app-top-navbar',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ApplicationSwitcherComponent,
    UserProfileMenuComponent
  ],
  template: `
    <header class="top-navbar surface-card">
      <div class="nav-left">
        <!-- Hamburger button for mobile drawer or sidebar toggle -->
        <button
          type="button"
          class="btn-icon mobile-menu-btn"
          (click)="toggleMobileMenu.emit()"
          aria-label="Toggle Navigation Menu"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="nav-icon">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>

        <!-- Microsoft 365 style Application Switcher -->
        <app-application-switcher></app-application-switcher>

        <div class="nav-divider"></div>

        <!-- Active Application Indicator -->
        <div class="active-app-indicator" [title]="appService.activeApplication().description">
          <span
            class="active-app-dot"
            [style.background]="appService.activeApplication().accentColor || 'var(--color-primary)'"
          ></span>
          <span class="active-app-name">{{ appService.activeApplication().name || 'Administration' }}</span>
        </div>

        @if (prefService.preferences().navigationMode === 'TOP_NAV') {
          <!-- Horizontal Top Navigation Links for Active Application -->
          <nav class="horizontal-nav" aria-label="Top Navigation">
            @for (item of appService.currentNavigation(); track item.route) {
              <a [routerLink]="item.route" routerLinkActive="active" class="top-nav-link">
                {{ item.label }}
              </a>
            }
          </nav>
        }
      </div>

      <div class="nav-center">
        <div class="global-search-pill">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="search-icon">
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <span class="search-placeholder">Search across {{ appService.activeApplication().name || 'platform' }}...</span>
          <kbd class="search-kbd">⌘K</kbd>
        </div>
      </div>

      <div class="nav-right">
        <!-- Active Persona Preview Pill (Development Only) -->
        @if (isDevelopment && currentPersona()) {
          <div
            class="persona-indicator-pill"
            [title]="'Simulating Persona: ' + currentPersona()?.name + ' (' + currentPersona()?.role + ')'"
          >
            <span
              class="persona-dot"
              [style.background]="currentPersona()?.avatarBg || 'var(--color-primary)'"
            ></span>
            <span class="persona-name">{{ currentPersona()?.name }}</span>
            <span class="persona-badge">DEV</span>
          </div>
        }

        <!-- Quick Theme Toggle -->
        <button
          type="button"
          class="btn-icon theme-toggle-btn"
          (click)="cycleTheme()"
          [title]="'Theme: ' + prefService.preferences().theme"
          aria-label="Toggle theme"
        >
          @if (prefService.preferences().theme === 'DARK') {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="theme-icon">
              <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
            </svg>
          } @else {
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="theme-icon">
              <circle cx="12" cy="12" r="4"/>
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
            </svg>
          }
        </button>

        <!-- User Profile Menu -->
        <app-user-profile-menu></app-user-profile-menu>
      </div>
    </header>
  `,
  styles: [`
    .top-navbar {
      height: var(--navbar-height);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 var(--space-6);
      background: var(--glass-bg);
      backdrop-filter: var(--glass-blur);
      -webkit-backdrop-filter: var(--glass-blur);
      border-bottom: 1px solid var(--border-default);
      position: sticky;
      top: 0;
      z-index: 90;
      border-radius: 0;
      box-shadow: 0 1px 3px 0 rgba(15, 37, 68, 0.04);
    }

    .nav-left {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .nav-divider {
      width: 1px;
      height: 20px;
      background-color: var(--border-default);
      margin: 0 4px;
    }

    .active-app-indicator {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 10px;
      border-radius: var(--radius-md);
      background-color: var(--bg-inset);
      border: 1px solid var(--border-subtle);
      user-select: none;
    }

    .active-app-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .active-app-name {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      letter-spacing: -0.01em;
    }

    .horizontal-nav {
      display: flex;
      align-items: center;
      gap: var(--space-1);
      margin-left: var(--space-3);

      @media (max-width: 900px) {
        display: none;
      }
    }

    .top-nav-link {
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-md);
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      text-decoration: none;
      transition: all 180ms cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        background-color: var(--bg-surface-hover);
        color: var(--color-primary);
      }

      &.active {
        background-color: var(--color-primary-light);
        color: var(--color-primary);
        font-weight: var(--font-weight-semibold);
      }
    }

    .nav-center {
      display: flex;
      align-items: center;
      justify-content: center;
      flex: 1;
      max-width: 420px;
      margin: 0 var(--space-4);

      @media (max-width: 640px) {
        display: none;
      }
    }

    .global-search-pill {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      width: 100%;
      background-color: var(--bg-inset);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-full);
      padding: 6px 14px;
      color: var(--text-muted);
      cursor: pointer;
      transition: all 200ms cubic-bezier(0.16, 1, 0.3, 1);

      &:hover {
        border-color: var(--border-hover);
        background-color: var(--bg-surface);
        box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.18);
        color: var(--text-primary);
      }
    }

    .search-icon {
      width: 14px;
      height: 14px;
    }

    .search-placeholder {
      font-size: var(--font-size-xs);
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .search-kbd {
      font-size: 10px;
      font-family: var(--font-mono);
      padding: 1px 5px;
      border-radius: var(--radius-xs);
      background-color: var(--bg-surface);
      border: 1px solid var(--border-default);
    }

    .nav-right {
      display: flex;
      align-items: center;
      gap: var(--space-3);
    }

    .persona-indicator-pill {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      background-color: var(--color-primary-light);
      border: 1px solid var(--color-primary-border);
      border-radius: var(--radius-full);
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      color: var(--color-primary);
      user-select: none;

      @media (max-width: 768px) {
        display: none;
      }
    }

    .persona-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
    }

    .persona-name {
      max-width: 130px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .persona-badge {
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.05em;
      background-color: var(--color-primary);
      color: #ffffff;
      padding: 1px 4px;
      border-radius: var(--radius-xs);
    }

    .nav-icon, .theme-icon {
      width: 18px;
      height: 18px;
    }

    .mobile-menu-btn {
      display: none;

      @media (max-width: 1024px) {
        display: flex;
      }
    }
  `]
})
export class TopNavbarComponent {
  readonly prefService = inject(PreferenceService);
  readonly appService = inject(ApplicationService);
  readonly authService = inject(AuthService);
  readonly toggleMobileMenu = output<void>();

  readonly isDevelopment = !environment.production && environment.enableMockLogin;
  readonly currentPersona = computed(() => (typeof this.authService.activePersona === 'function' ? this.authService.activePersona() : null));

  cycleTheme(): void {
    const current = this.prefService.preferences().theme;
    if (current === 'LIGHT') {
      this.prefService.setTheme('DARK');
    } else {
      this.prefService.setTheme('LIGHT');
    }
  }
}
