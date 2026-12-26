import { Component, ElementRef, HostListener, computed, inject, signal } from '@angular/core';
import { environment } from '../../../core/config/environment.config';
import { ApplicationCode } from '../../../core/models/application.models';
import { ApplicationService } from '../../../core/services/application.service';
import { AuthService } from '../../../core/services/auth.service';
import { PreferenceService } from '../../../core/services/preference.service';
import { AvatarComponent } from '../../components/avatar/avatar.component';
import { LabelPipe } from '../../pipes/label.pipe';
import { IconComponent } from '../../components/icon/icon.component';

@Component({
  selector: 'app-user-profile-menu',
  standalone: true,
  imports: [AvatarComponent, IconComponent, LabelPipe],
  template: `
    <div class="wrap">
      <button
        type="button"
        class="avatar-trigger-btn"
        (click)="toggleMenu($event)"
        [attr.aria-expanded]="isOpen()"
        aria-haspopup="true"
        aria-label="Account menu"
      >
        <app-avatar [name]="user()?.username || 'Admin'" [size]="34" />
      </button>

      @if (isOpen()) {
        <div class="user-menu-dropdown animate-slide-up" (click)="$event.stopPropagation()">
          <div class="who">
            <app-avatar class="big" [name]="user()?.username || 'Admin'" [size]="48" />
            <span class="user-name">{{ user()?.username || 'Administrator' }}</span>
            <span class="email">{{ user()?.email }}</span>
            <span class="roles">
              @for (role of user()?.roles || []; track role) {
                <span class="tag">{{ role | label }}</span>
              }
            </span>
            @if (isDevelopment && currentPersona(); as persona) {
              <span class="email">Viewing as {{ persona.name }}, {{ persona.role }}</span>
            }
          </div>
          <div class="pref">
            <span>Theme</span>
            <div class="segmented">
              <button type="button" [class.active]="prefService.preferences().theme === 'LIGHT'" [attr.aria-pressed]="prefService.preferences().theme === 'LIGHT'" (click)="prefService.setTheme('LIGHT')">Light</button>
              <button type="button" [class.active]="prefService.preferences().theme === 'DARK'" [attr.aria-pressed]="prefService.preferences().theme === 'DARK'" (click)="prefService.setTheme('DARK')">Dark</button>
              <button type="button" [class.active]="prefService.preferences().theme === 'SYSTEM'" [attr.aria-pressed]="prefService.preferences().theme === 'SYSTEM'" (click)="prefService.setTheme('SYSTEM')">Auto</button>
            </div>
          </div>
          <div class="pref">
            <span>Navigation</span>
            <div class="segmented">
              <button type="button" [class.active]="prefService.preferences().navigationMode === 'SIDEBAR'" [attr.aria-pressed]="prefService.preferences().navigationMode === 'SIDEBAR'" (click)="prefService.setNavigationMode('SIDEBAR')">Side</button>
              <button type="button" [class.active]="prefService.preferences().navigationMode === 'TOP_NAV'" [attr.aria-pressed]="prefService.preferences().navigationMode === 'TOP_NAV'" (click)="prefService.setNavigationMode('TOP_NAV')">Top</button>
            </div>
          </div>
          <button type="button" class="logout-item" (click)="logout($event)">
            <app-icon name="logout" />
            Sign out
          </button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .wrap {
        position: relative;
      }
      .avatar-trigger-btn {
        display: grid;
        place-items: center;
        margin-left: var(--space-2);
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: none;
        cursor: pointer;
        transition: transform var(--transition-spring), box-shadow var(--transition-normal);
      }
      .avatar-trigger-btn:hover,
      .avatar-trigger-btn[aria-expanded='true'] {
        transform: scale(1.06);
        box-shadow: 0 0 0 2px var(--bg-surface), 0 0 0 4px var(--color-signal);
      }
      .big {
        margin-bottom: var(--space-3);
      }
      .user-menu-dropdown {
        position: absolute;
        top: calc(100% + 8px);
        right: 0;
        z-index: 1050;
        width: 288px;
        border: 1px solid var(--border-default);
        border-radius: var(--radius-lg);
        background: var(--bg-surface-elevated);
        box-shadow: var(--shadow-lg);
        overflow: hidden;
      }
      .who {
        display: flex;
        flex-direction: column;
        padding: var(--space-4);
        border-bottom: 1px solid var(--border-subtle);
        overflow-wrap: anywhere;
      }
      .user-name {
        font-weight: 620;
      }
      .email {
        font-size: var(--font-size-sm);
        color: var(--text-muted);
      }
      .roles {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
        margin-top: var(--space-2);
      }
      .pref {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: var(--space-2) var(--space-4);
      }
      .logout-item {
        display: flex;
        align-items: center;
        gap: var(--space-2);
        width: 100%;
        height: 44px;
        margin-top: var(--space-2);
        padding: 0 var(--space-4);
        border: 0;
        border-top: 1px solid var(--border-subtle);
        background: none;
        color: var(--text-primary);
        font: inherit;
        cursor: pointer;
      }
      .logout-item:hover {
        background: var(--bg-surface-hover);
      }
    `,
  ],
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
