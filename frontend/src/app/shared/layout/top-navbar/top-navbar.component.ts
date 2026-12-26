import { Component, computed, inject, output } from '@angular/core';
import { RouterModule } from '@angular/router';
import { environment } from '../../../core/config/environment.config';
import { ApplicationService } from '../../../core/services/application.service';
import { AuthService } from '../../../core/services/auth.service';
import { PreferenceService } from '../../../core/services/preference.service';
import { CommandPaletteComponent } from '../../components/command-palette/command-palette.component';
import { IconComponent } from '../../components/icon/icon.component';
import { ApplicationSwitcherComponent } from '../application-switcher/application-switcher.component';
import { UserProfileMenuComponent } from '../user-profile-menu/user-profile-menu.component';

@Component({
  selector: 'app-top-navbar',
  standalone: true,
  imports: [
    RouterModule,
    ApplicationSwitcherComponent,
    CommandPaletteComponent,
    IconComponent,
    UserProfileMenuComponent,
  ],
  template: `
    <header class="bar">
      <button
        type="button"
        class="btn-icon menu"
        (click)="toggleMobileMenu.emit()"
        aria-label="Toggle navigation menu"
      >
        <app-icon name="menu" [size]="18" />
      </button>

      <app-application-switcher />

      @if (prefService.preferences().navigationMode === 'TOP_NAV') {
        <nav class="tabs" aria-label="Application navigation">
          @for (item of appService.currentNavigation(); track item.route) {
            <a [routerLink]="item.route" routerLinkActive="active" ariaCurrentWhenActive="page">{{ item.label }}</a>
          }
        </nav>
      }

      <span class="spacer"></span>

      @if (isDevelopment && currentPersona(); as persona) {
        <span class="tag persona" [title]="'Simulated role: ' + persona.role">Viewing as {{ persona.name }}</span>
      }

      <button type="button" class="jump" (click)="palette.open()">
        <app-icon name="search" />
        <span>Go to page</span>
        <kbd>Ctrl K</kbd>
      </button>
      <button
        type="button"
        class="btn-icon"
        (click)="cycleTheme()"
        [attr.aria-label]="isDark() ? 'Use light theme' : 'Use dark theme'"
      >
        <app-icon [name]="isDark() ? 'sun' : 'moon'" [size]="18" />
      </button>
      <app-user-profile-menu />
    </header>
    <app-command-palette #palette />
  `,
  styles: [
    `
      :host {
        position: sticky;
        top: 0;
        z-index: 1000;
      }
      .bar {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        height: var(--navbar-height);
        padding: 0 var(--space-8);
        border-bottom: 1px solid var(--border-default);
        background: var(--bg-surface);
      }
      .menu {
        display: none;
      }
      .spacer {
        flex: 1;
      }
      .tabs {
        display: flex;
        align-self: stretch;
        gap: var(--space-5);
        margin-left: var(--space-4);
        overflow-x: auto;
      }
      .tabs a {
        display: flex;
        align-items: center;
        border-bottom: 3px solid transparent;
        border-top: 3px solid transparent;
        color: var(--text-secondary);
        white-space: nowrap;
      }
      .tabs a:hover {
        color: var(--text-primary);
      }
      .tabs a.active {
        border-bottom-color: var(--color-signal);
        color: var(--text-primary);
        font-weight: 550;
      }
      .jump {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        height: 32px;
        padding: 0 6px 0 10px;
        border: 1px solid var(--border-default);
        border-radius: var(--radius-md);
        background: var(--bg-subtle);
        color: var(--text-muted);
        font: inherit;
        font-size: var(--font-size-sm);
        cursor: pointer;
      }
      .jump:hover {
        border-color: var(--border-hover);
        color: var(--text-primary);
      }
      kbd {
        margin-left: var(--space-6);
        padding: 1px 5px;
        border: 1px solid var(--border-default);
        border-radius: var(--radius-xs);
        background: var(--bg-surface);
        font-family: var(--font-family);
        font-size: 11px;
      }
      @media (max-width: 1024px) {
        .menu {
          display: inline-grid;
        }
        .bar {
          padding: 0 var(--space-4);
        }
        .tabs {
          display: none;
        }
      }
      @media (max-width: 640px) {
        .jump span,
        kbd,
        .persona {
          display: none;
        }
        .jump {
          padding: 0 8px;
          border-color: transparent;
          background: none;
        }
      }
    `,
  ],
})
export class TopNavbarComponent {
  readonly prefService = inject(PreferenceService);
  readonly appService = inject(ApplicationService);
  readonly authService = inject(AuthService);
  readonly toggleMobileMenu = output<void>();

  readonly isDevelopment = !environment.production && environment.enableMockLogin;
  readonly currentPersona = computed(() =>
    typeof this.authService.activePersona === 'function' ? this.authService.activePersona() : null,
  );

  isDark(): boolean {
    const theme = this.prefService.preferences().theme;
    return theme === 'SYSTEM'
      ? !!window.matchMedia?.('(prefers-color-scheme: dark)').matches
      : theme === 'DARK';
  }

  cycleTheme(): void {
    this.prefService.setTheme(this.isDark() ? 'LIGHT' : 'DARK');
  }
}
