import { Component, inject, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApplicationService } from '../../../core/services/application.service';
import { Application } from '../../../core/models/application.models';

@Component({
  selector: 'app-application-switcher',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="app-switcher-wrapper">
      <!-- Header Switcher Trigger Button -->
      <button
        type="button"
        class="switcher-trigger-btn"
        (click)="toggleSwitcher($event)"
        [class.is-open]="isOpen()"
        [attr.aria-expanded]="isOpen()"
        aria-label="Open application launcher menu"
      >
        <div class="waffle-icon-box">
          <svg viewBox="0 0 24 24" fill="currentColor" class="waffle-icon">
            <circle cx="5" cy="5" r="2"/>
            <circle cx="12" cy="5" r="2"/>
            <circle cx="19" cy="5" r="2"/>
            <circle cx="5" cy="12" r="2"/>
            <circle cx="12" cy="12" r="2"/>
            <circle cx="19" cy="12" r="2"/>
            <circle cx="5" cy="19" r="2"/>
            <circle cx="12" cy="19" r="2"/>
            <circle cx="19" cy="19" r="2"/>
          </svg>
        </div>
        <span class="switcher-label">Applications</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="chevron-icon">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>

      <!-- Dropdown Launcher Dialog -->
      @if (isOpen()) {
        <div class="switcher-dropdown surface-card animate-slide-up" (click)="$event.stopPropagation()">
          <div class="switcher-header">
            <div class="header-title-wrap">
              <h3 class="switcher-title">Applications</h3>
              <p class="switcher-subtitle">Switch between authorized business applications</p>
            </div>
            <button type="button" class="btn-close-switcher" (click)="closeSwitcher()">&times;</button>
          </div>

          <!-- Quick Search Filter -->
          <div class="switcher-search-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="search-sm-icon">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              type="text"
              [(ngModel)]="searchQuery"
              placeholder="Search applications..."
              class="search-app-input"
            />
          </div>

          <!-- Applications List (Role-Aware) -->
          <div class="apps-grid">
            @for (app of filteredApplications(); track app.code) {
              <div
                class="app-card-item"
                [class.active-app]="appService.activeApplication().code === app.code"
                (click)="selectApp(app)"
                role="button"
                tabindex="0"
                (keydown.enter)="selectApp(app)"
              >
                <div class="app-icon-badge" [style.background]="app.accentColor">
                  @switch (app.icon) {
                    @case ('settings') {
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="12" cy="12" r="3"/>
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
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
                    @case ('workflow') {
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="3" width="6" height="6" rx="1"/>
                        <rect x="15" y="3" width="6" height="6" rx="1"/>
                        <rect x="9" y="15" width="6" height="6" rx="1"/>
                        <path d="M6 9v3a1 1 0 0 0 1 1h4m0 0h4a1 1 0 0 0 1-1V9m-5 4v2"/>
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
                    @case ('shopping-cart') {
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <circle cx="8" cy="21" r="1"/>
                        <circle cx="19" cy="21" r="1"/>
                        <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>
                      </svg>
                    }
                    @case ('credit-card') {
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect width="20" height="14" x="2" y="5" rx="2"/>
                        <line x1="2" x2="22" y1="10" y2="10"/>
                      </svg>
                    }
                    @case ('megaphone') {
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="m3 11 18-5v12L3 14v-3z"/>
                        <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>
                      </svg>
                    }
                    @case ('bar-chart') {
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="12" x2="12" y1="20" y2="10"/>
                        <line x1="18" x2="18" y1="20" y2="4"/>
                        <line x1="6" x2="6" y1="20" y2="16"/>
                      </svg>
                    }
                    @default {
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polygon points="12 2 2 7 12 12 22 7 12 2"/>
                        <polyline points="2 17 12 22 22 17"/>
                        <polyline points="2 12 12 17 22 12"/>
                      </svg>
                    }
                  }
                </div>

                <div class="app-card-details">
                  <div class="app-card-header">
                    <span class="app-card-name">{{ app.name }}</span>
                    @if (appService.activeApplication().code === app.code) {
                      <span class="current-pill">Active</span>
                    }
                  </div>
                  <span class="app-card-desc">{{ app.description }}</span>
                </div>
              </div>
            }
          </div>

          <div class="switcher-footer">
            <span class="footer-hint">Role-based business applications</span>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .app-switcher-wrapper {
      position: relative;
    }

    .switcher-trigger-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      border-radius: var(--radius-md);
      background: var(--bg-surface-elevated);
      border: 1px solid var(--border-default);
      color: var(--text-primary);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all var(--transition-fast);

      &:hover, &.is-open {
        background: var(--bg-surface-hover);
        border-color: var(--color-primary);
        color: var(--color-primary);
      }
    }

    .waffle-icon-box {
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .waffle-icon {
      width: 16px;
      height: 16px;
      opacity: 0.85;
    }

    .switcher-label {
      letter-spacing: -0.01em;
    }

    .chevron-icon {
      width: 13px;
      height: 13px;
      opacity: 0.6;
      transition: transform 150ms ease;
    }

    .switcher-trigger-btn.is-open .chevron-icon {
      transform: rotate(180deg);
    }

    /* DROPDOWN LAUNCHER */
    .switcher-dropdown {
      position: absolute;
      top: calc(100% + 8px);
      left: 0;
      width: 360px;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      box-shadow: var(--shadow-xl);
      z-index: 1000;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      animation: fadeInFast 120ms ease;
    }

    .switcher-header {
      padding: 14px 16px;
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      border-bottom: 1px solid var(--border-subtle);
      background: var(--bg-surface-elevated);
    }

    .header-title-wrap {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .switcher-title {
      margin: 0;
      font-size: 14px;
      font-weight: 700;
      color: var(--text-primary);
    }

    .switcher-subtitle {
      margin: 0;
      font-size: 11px;
      color: var(--text-muted);
    }

    .btn-close-switcher {
      background: transparent;
      border: none;
      font-size: 20px;
      color: var(--text-muted);
      cursor: pointer;
      line-height: 1;

      &:hover {
        color: var(--text-primary);
      }
    }

    .switcher-search-box {
      padding: 8px 14px;
      display: flex;
      align-items: center;
      gap: 8px;
      border-bottom: 1px solid var(--border-subtle);
      background: var(--bg-inset);
    }

    .search-sm-icon {
      width: 14px;
      height: 14px;
      color: var(--text-muted);
    }

    .search-app-input {
      flex: 1;
      border: none;
      background: transparent;
      font-size: 12px;
      color: var(--text-primary);
      outline: none;

      &::placeholder {
        color: var(--text-muted);
      }
    }

    .apps-grid {
      padding: 10px;
      max-height: 420px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .app-card-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: var(--radius-lg);
      cursor: pointer;
      background: transparent;
      border: 1px solid transparent;
      transition: all 120ms ease;

      &:hover {
        background: var(--bg-surface-hover);
        border-color: var(--border-default);
        transform: translateY(-1px);
      }

      &.active-app {
        background: var(--color-primary-light);
        border-color: var(--color-primary-border);
      }
    }

    .app-icon-badge {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      flex-shrink: 0;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.15);

      svg {
        width: 19px;
        height: 19px;
      }
    }

    .app-card-details {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 2px;
      overflow: hidden;
    }

    .app-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }

    .app-card-name {
      font-size: 13px;
      font-weight: 700;
      color: var(--text-primary);
      white-space: nowrap;
      text-overflow: ellipsis;
      overflow: hidden;
    }

    .current-pill {
      font-size: 9.5px;
      font-weight: 700;
      background: var(--color-primary);
      color: #ffffff;
      padding: 1px 6px;
      border-radius: 9999px;
      letter-spacing: 0.02em;
    }

    .app-card-desc {
      font-size: 11px;
      color: var(--text-muted);
      white-space: nowrap;
      text-overflow: ellipsis;
      overflow: hidden;
    }

    .switcher-footer {
      padding: 10px 14px;
      background: var(--bg-surface-elevated);
      border-top: 1px solid var(--border-subtle);
      text-align: center;
    }

    .footer-hint {
      font-size: 10.5px;
      font-weight: 600;
      color: var(--text-muted, #64748b);
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    @keyframes fadeInFast {
      from { opacity: 0; transform: translateY(-4px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class ApplicationSwitcherComponent {
  readonly appService = inject(ApplicationService);

  readonly isOpen = signal<boolean>(false);
  searchQuery = '';

  @HostListener('document:click')
  onDocumentClick(): void {
    this.isOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.isOpen.set(false);
  }

  toggleSwitcher(event: MouseEvent): void {
    event.stopPropagation();
    this.isOpen.update(v => !v);
  }

  closeSwitcher(): void {
    this.isOpen.set(false);
  }

  selectApp(app: Application): void {
    this.closeSwitcher();
    this.appService.switchApplication(app.code, true);
  }

  filteredApplications(): Application[] {
    const query = this.searchQuery.trim().toLowerCase();
    const available = this.appService.availableApplications();
    if (!query) return available;
    return available.filter(
      a => a.name.toLowerCase().includes(query) || a.description.toLowerCase().includes(query)
    );
  }
}
