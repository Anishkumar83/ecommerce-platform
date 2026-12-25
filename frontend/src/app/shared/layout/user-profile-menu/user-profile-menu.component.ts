import { Component, inject, signal, computed, HostListener, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { PreferenceService } from '../../../core/services/preference.service';
import { ApplicationService } from '../../../core/services/application.service';
import { environment } from '../../../core/config/environment.config';
import { ApplicationCode, Persona } from '../../../core/models/application.models';

@Component({
  selector: 'app-user-profile-menu',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="user-menu-wrapper">
      <button
        type="button"
        class="avatar-trigger-btn"
        (click)="toggleMenu($event)"
        [attr.aria-expanded]="isOpen()"
        aria-haspopup="true"
        aria-label="User profile menu"
      >
        <div class="avatar-circle">
          {{ userInitials() }}
        </div>
      </button>

      @if (isOpen()) {
        <div class="user-menu-dropdown surface-card animate-slide-up" (click)="$event.stopPropagation()">
          <!-- User Info Header -->
          <div class="menu-user-header">
            <div class="header-avatar">{{ userInitials() }}</div>
            <div class="header-meta">
              <span class="user-name">{{ user()?.username || 'Administrator' }}</span>
              <span class="user-email text-truncate">{{ user()?.email || 'admin@ecommerce.platform' }}</span>
              <div class="user-roles-list">
                @for (role of user()?.roles || ['PLATFORM_ADMIN']; track role) {
                  <span class="role-pill">{{ role }}</span>
                }
              </div>
            </div>
          </div>

          <!-- Active Persona Preview (Development Only) -->
          @if (isDevelopment && currentPersona()) {
            <div class="persona-section">
              <div class="persona-header">
                <span class="persona-label">Active Simulation Persona</span>
                <span class="dev-tag">DEV MODE</span>
              </div>
              <div class="persona-card">
                <div class="persona-meta">
                  <span class="persona-title-text">{{ currentPersona()?.name }}</span>
                  <span class="persona-desc-text">{{ currentPersona()?.role }}</span>
                </div>
              </div>
            </div>
          }

          <div class="menu-divider"></div>

          <!-- Accessible Applications Checklist / Switcher -->
          <div class="menu-section">
            <div class="section-header-row">
              <span class="section-label">Accessible Applications ({{ appService.availableApplications().length }})</span>
            </div>
            <div class="apps-mini-list">
              @for (app of appService.availableApplications(); track app.code) {
                <button
                  type="button"
                  class="app-mini-item"
                  [class.active]="appService.activeApplication().code === app.code"
                  (click)="selectApp(app.code)"
                >
                  <span class="app-mini-dot" [style.background]="app.accentColor"></span>
                  <span class="app-mini-name">{{ app.name }}</span>
                  @if (appService.activeApplication().code === app.code) {
                    <span class="app-mini-badge">Current</span>
                  }
                </button>
              }
            </div>
          </div>

          <div class="menu-divider"></div>

          <!-- Navigation Preference Selection -->
          <div class="menu-section">
            <span class="section-label">Navigation Style</span>
            <div class="pref-options-group">
              <button
                type="button"
                class="pref-option-btn"
                [class.active]="prefService.preferences().navigationMode === 'SIDEBAR'"
                (click)="prefService.setNavigationMode('SIDEBAR')"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="pref-icon">
                  <rect width="18" height="18" x="3" y="3" rx="2"/>
                  <line x1="9" x2="9" y1="3" y2="21"/>
                </svg>
                Sidebar
              </button>
              <button
                type="button"
                class="pref-option-btn"
                [class.active]="prefService.preferences().navigationMode === 'TOP_NAV'"
                (click)="prefService.setNavigationMode('TOP_NAV')"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="pref-icon">
                  <rect width="18" height="18" x="3" y="3" rx="2"/>
                  <line x1="3" x2="21" y1="9" y2="9"/>
                </svg>
                Top Nav
              </button>
            </div>
          </div>

          <div class="menu-divider"></div>

          <!-- Theme Preference Selection -->
          <div class="menu-section">
            <span class="section-label">Theme</span>
            <div class="pref-options-group">
              <button
                type="button"
                class="pref-option-btn"
                [class.active]="prefService.preferences().theme === 'LIGHT'"
                (click)="prefService.setTheme('LIGHT')"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="pref-icon">
                  <circle cx="12" cy="12" r="4"/>
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
                </svg>
                Light
              </button>
              <button
                type="button"
                class="pref-option-btn"
                [class.active]="prefService.preferences().theme === 'DARK'"
                (click)="prefService.setTheme('DARK')"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="pref-icon">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
                </svg>
                Dark
              </button>
              <button
                type="button"
                class="pref-option-btn"
                [class.active]="prefService.preferences().theme === 'SYSTEM'"
                (click)="prefService.setTheme('SYSTEM')"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="pref-icon">
                  <rect width="20" height="14" x="2" y="3" rx="2"/>
                  <line x1="8" x2="16" y1="21" y2="21"/>
                  <line x1="12" x2="12" y1="17" y2="21"/>
                </svg>
                Auto
              </button>
            </div>
          </div>

          <div class="menu-divider"></div>

          <div class="menu-links">
            <button type="button" class="menu-link-item logout-item" (click)="logout($event)">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="link-icon">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              Sign Out
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .user-menu-wrapper {
      position: relative;
    }

    .avatar-trigger-btn {
      background: transparent;
      border: none;
      padding: 0;
      cursor: pointer;
      outline: none;
    }

    .avatar-circle {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-full);
      background: var(--color-primary-gradient);
      color: #ffffff;
      font-weight: var(--font-weight-semibold);
      font-size: var(--font-size-sm);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: var(--shadow-xs);
      transition: transform var(--transition-fast), box-shadow var(--transition-fast);

      &:hover {
        transform: scale(1.05);
        box-shadow: var(--shadow-sm);
      }
    }

    .user-menu-dropdown {
      position: absolute;
      top: calc(100% + var(--space-2));
      right: 0;
      width: 310px;
      max-height: 85vh;
      overflow-y: auto;
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-xl);
      background-color: var(--bg-surface);
      border: 1px solid var(--border-default);
      z-index: 1080;
      padding: var(--space-3) 0;
    }

    .menu-user-header {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
      padding: var(--space-3) var(--space-4);
    }

    .header-avatar {
      width: 40px;
      height: 40px;
      border-radius: var(--radius-full);
      background: var(--color-primary-gradient);
      color: #ffffff;
      font-weight: var(--font-weight-bold);
      font-size: var(--font-size-base);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .header-meta {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .user-name {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .user-email {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      margin-bottom: var(--space-1);
    }

    .user-roles-list {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }

    .role-pill {
      font-size: 10px;
      font-weight: var(--font-weight-medium);
      padding: 1px 6px;
      border-radius: var(--radius-xs);
      background-color: var(--color-primary-light);
      color: var(--color-primary);
    }

    .persona-section {
      margin: var(--space-2) var(--space-3);
      padding: var(--space-2) var(--space-3);
      background-color: var(--color-primary-light);
      border: 1px solid var(--color-primary-border);
      border-radius: var(--radius-md);
    }

    .persona-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 4px;
    }

    .persona-label {
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--color-primary);
    }

    .dev-tag {
      font-size: 9px;
      font-weight: 700;
      background: var(--color-primary);
      color: #ffffff;
      padding: 1px 4px;
      border-radius: var(--radius-xs);
    }

    .persona-title-text {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      display: block;
    }

    .persona-desc-text {
      font-size: 11px;
      color: var(--text-muted);
      display: block;
    }

    .menu-divider {
      height: 1px;
      background-color: var(--border-subtle);
      margin: var(--space-2) 0;
    }

    .menu-section {
      padding: var(--space-2) var(--space-4);
    }

    .section-label {
      font-size: 11px;
      font-weight: var(--font-weight-semibold);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--text-muted);
      display: block;
      margin-bottom: var(--space-2);
    }

    .apps-mini-list {
      display: flex;
      flex-direction: column;
      gap: 3px;
      max-height: 160px;
      overflow-y: auto;
    }

    .app-mini-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 8px;
      border-radius: var(--radius-md);
      border: 1px solid transparent;
      background: transparent;
      cursor: pointer;
      width: 100%;
      text-align: left;
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      transition: all var(--transition-fast);

      &:hover {
        background-color: var(--bg-surface-hover);
        color: var(--text-primary);
      }

      &.active {
        background-color: var(--bg-inset);
        border-color: var(--border-default);
        color: var(--text-primary);
        font-weight: var(--font-weight-semibold);
      }
    }

    .app-mini-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .app-mini-name {
      flex: 1;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .app-mini-badge {
      font-size: 9px;
      font-weight: 600;
      padding: 1px 5px;
      border-radius: var(--radius-xs);
      background-color: var(--color-primary-light);
      color: var(--color-primary);
    }

    .pref-options-group {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(60px, 1fr));
      gap: var(--space-1);
      background-color: var(--bg-inset);
      padding: 3px;
      border-radius: var(--radius-md);
    }

    .pref-option-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      padding: 5px 8px;
      border-radius: var(--radius-sm);
      border: none;
      background: transparent;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      color: var(--text-secondary);
      cursor: pointer;
      transition: all var(--transition-fast);

      &:hover {
        color: var(--text-primary);
      }

      &.active {
        background-color: var(--bg-surface);
        color: var(--color-primary);
        box-shadow: var(--shadow-xs);
      }
    }

    .pref-icon {
      width: 13px;
      height: 13px;
    }

    .menu-links {
      display: flex;
      flex-direction: column;
      padding: var(--space-1) var(--space-2);
    }

    .menu-link-item {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-2) var(--space-3);
      border-radius: var(--radius-md);
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      text-decoration: none;
      background: transparent;
      border: none;
      width: 100%;
      cursor: pointer;
      text-align: left;
      transition: all var(--transition-fast);

      &:hover {
        background-color: var(--bg-surface-hover);
        color: var(--text-primary);
      }

      &.logout-item {
        color: var(--color-danger);

        &:hover {
          background-color: var(--color-danger-bg);
          color: var(--color-danger-hover);
        }
      }
    }

    .link-icon {
      width: 16px;
      height: 16px;
    }
  `]
})
export class UserProfileMenuComponent {
  private readonly elementRef = inject(ElementRef);
  readonly authService = inject(AuthService);
  readonly prefService = inject(PreferenceService);
  readonly appService = inject(ApplicationService);

  readonly isOpen = signal<boolean>(false);
  readonly user = this.authService.currentUser;
  readonly isDevelopment = !environment.production && environment.enableMockLogin;
  readonly currentPersona = computed(() => (typeof this.authService.activePersona === 'function' ? this.authService.activePersona() : null));

  userInitials(): string {
    const name = this.user()?.username || 'Admin';
    return name.substring(0, 2).toUpperCase();
  }

  toggleMenu(event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    this.isOpen.update(v => !v);
  }

  closeMenu(): void {
    this.isOpen.set(false);
  }

  selectApp(code: ApplicationCode): void {
    this.closeMenu();
    this.appService.switchApplication(code);
  }

  logout(event?: MouseEvent): void {
    if (event) {
      event.stopPropagation();
    }
    this.closeMenu();
    this.authService.logout().subscribe();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(e: MouseEvent): void {
    if (this.isOpen() && !this.elementRef.nativeElement.contains(e.target as Node)) {
      this.closeMenu();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isOpen()) {
      this.closeMenu();
    }
  }
}
