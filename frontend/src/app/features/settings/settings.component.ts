import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { PreferenceService } from '../../core/services/preference.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, PageHeaderComponent],
  template: `
    <div class="settings-page animate-fade-in">
      <app-page-header
        title="Settings & Workspace Preferences"
        subtitle="Customize your platform layout, visual themes, and explore security protocols"
        [breadcrumbs]="[{ label: 'Dashboard', url: '/dashboard' }, { label: 'Settings' }]"
      ></app-page-header>

      <div class="settings-grid">
        <!-- Section: Navigation Style -->
        <div class="surface-card setting-card">
          <div class="card-header">
            <div class="icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect width="18" height="18" x="3" y="3" rx="2"/>
                <line x1="9" x2="9" y1="3" y2="21"/>
              </svg>
            </div>
            <div>
              <h3 class="card-title">Navigation Layout</h3>
              <p class="card-subtitle">Choose between a persistent sidebar or a streamlined top navbar.</p>
            </div>
          </div>

          <div class="nav-mode-selector">
            <button
              type="button"
              class="mode-card"
              [class.active]="prefService.preferences().navigationMode === 'SIDEBAR'"
              (click)="prefService.setNavigationMode('SIDEBAR')"
            >
              <div class="mode-preview sidebar-preview">
                <div class="preview-side"></div>
                <div class="preview-main"></div>
              </div>
              <div class="mode-info">
                <span class="mode-name">Sidebar Layout</span>
                <span class="mode-desc">Best for desktop administration and large monitors</span>
              </div>
            </button>

            <button
              type="button"
              class="mode-card"
              [class.active]="prefService.preferences().navigationMode === 'TOP_NAV'"
              (click)="prefService.setNavigationMode('TOP_NAV')"
            >
              <div class="mode-preview topnav-preview">
                <div class="preview-top"></div>
                <div class="preview-main"></div>
              </div>
              <div class="mode-info">
                <span class="mode-name">Top Navigation Layout</span>
                <span class="mode-desc">Maximizes horizontal table and grid width</span>
              </div>
            </button>
          </div>
        </div>

        <!-- Section: Appearance / Theme -->
        <div class="surface-card setting-card">
          <div class="card-header">
            <div class="icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="4"/>
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
              </svg>
            </div>
            <div>
              <h3 class="card-title">Color Theme</h3>
              <p class="card-subtitle">Select your preferred color palette or synchronize with your operating system.</p>
            </div>
          </div>

          <div class="theme-options-grid">
            <button
              type="button"
              class="theme-pill"
              [class.active]="prefService.preferences().theme === 'LIGHT'"
              (click)="prefService.setTheme('LIGHT')"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="theme-icon">
                <circle cx="12" cy="12" r="4"/>
                <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
              </svg>
              <span>Light Mode</span>
            </button>

            <button
              type="button"
              class="theme-pill"
              [class.active]="prefService.preferences().theme === 'DARK'"
              (click)="prefService.setTheme('DARK')"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="theme-icon">
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
              </svg>
              <span>Dark Mode</span>
            </button>

            <button
              type="button"
              class="theme-pill"
              [class.active]="prefService.preferences().theme === 'SYSTEM'"
              (click)="prefService.setTheme('SYSTEM')"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="theme-icon">
                <rect width="20" height="14" x="2" y="3" rx="2"/>
                <line x1="8" x2="16" y1="21" y2="21"/>
                <line x1="12" x2="12" y1="17" y2="21"/>
              </svg>
              <span>System Sync</span>
            </button>
          </div>
        </div>

        <!-- Section: Security Architecture -->
        <div class="surface-card setting-card">
          <div class="card-header">
            <div class="icon-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
            </div>
            <div>
              <h3 class="card-title">Security & Session Protocols</h3>
              <p class="card-subtitle">Overview of the security mechanisms enforced by Identity Service.</p>
            </div>
          </div>

          <div class="security-specs-list">
            <div class="spec-row">
              <span class="spec-name">Access Token Lifespan:</span>
              <span class="spec-val font-mono">15 Minutes (HMAC-SHA256 JWT)</span>
            </div>
            <div class="spec-row">
              <span class="spec-name">Refresh Token Lifespan:</span>
              <span class="spec-val font-mono">7 Days (SHA-256 One-Way Hash)</span>
            </div>
            <div class="spec-row">
              <span class="spec-name">Refresh Rotation & Replay Mitigation:</span>
              <span class="spec-val text-success">Enabled (Single-use token rotation)</span>
            </div>
            <div class="spec-row">
              <span class="spec-name">API Protocol Invariant:</span>
              <span class="spec-val font-mono">Strictly HTTP POST-Only (23 Endpoints)</span>
            </div>
            <div class="spec-row">
              <span class="spec-name">Entity Identity Contract:</span>
              <span class="spec-val font-mono">Reference IDs (USR, ROL, PERM, SES, RTK)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .settings-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
      max-width: 900px;
    }

    .settings-grid {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .setting-card {
      padding: var(--space-6);
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
    }

    .card-header {
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
    }

    .icon-wrap {
      width: 40px;
      height: 40px;
      border-radius: var(--radius-md);
      background-color: var(--color-primary-light);
      color: var(--color-primary);
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;

      svg {
        width: 20px;
        height: 20px;
      }
    }

    .card-title {
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
      margin: 0;
    }

    .card-subtitle {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      margin: 2px 0 0 0;
    }

    .nav-mode-selector {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-4);

      @media (max-width: 640px) {
        grid-template-columns: 1fr;
      }
    }

    .mode-card {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      padding: var(--space-4);
      border: 2px solid var(--border-default);
      border-radius: var(--radius-lg);
      background-color: var(--bg-surface);
      cursor: pointer;
      text-align: left;
      transition: all var(--transition-fast);

      &:hover {
        border-color: var(--border-strong);
      }

      &.active {
        border-color: var(--color-primary);
        background-color: var(--color-primary-light);
      }
    }

    .mode-preview {
      height: 70px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border-default);
      background-color: var(--bg-inset);
      display: flex;
      overflow: hidden;
    }

    .sidebar-preview {
      .preview-side {
        width: 25%;
        background-color: var(--border-default);
      }
      .preview-main {
        flex: 1;
        background-color: var(--bg-surface);
      }
    }

    .topnav-preview {
      flex-direction: column;
      .preview-top {
        height: 25%;
        background-color: var(--border-default);
      }
      .preview-main {
        flex: 1;
        background-color: var(--bg-surface);
      }
    }

    .mode-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .mode-name {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--text-primary);
    }

    .mode-desc {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
    }

    .theme-options-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: var(--space-3);

      @media (max-width: 640px) {
        grid-template-columns: 1fr;
      }
    }

    .theme-pill {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      padding: var(--space-3);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-md);
      background-color: var(--bg-surface);
      cursor: pointer;
      color: var(--text-secondary);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      transition: all var(--transition-fast);

      &:hover {
        border-color: var(--border-strong);
        color: var(--text-primary);
      }

      &.active {
        border-color: var(--color-primary);
        background-color: var(--color-primary-light);
        color: var(--color-primary);
        font-weight: var(--font-weight-semibold);
      }
    }

    .theme-icon {
      width: 16px;
      height: 16px;
    }

    .security-specs-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      background-color: var(--bg-inset);
      padding: var(--space-4);
      border-radius: var(--radius-md);
    }

    .spec-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: var(--font-size-sm);
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .spec-name {
      color: var(--text-secondary);
    }

    .spec-val {
      font-size: var(--font-size-xs);
      color: var(--text-primary);
    }

    .text-success {
      color: var(--color-success);
      font-weight: var(--font-weight-medium);
    }
  `]
})
export class SettingsComponent {
  readonly prefService = inject(PreferenceService);
}
