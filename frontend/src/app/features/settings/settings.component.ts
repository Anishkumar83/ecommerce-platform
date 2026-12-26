import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { UserPreferences } from '../../core/models/identity.models';
import { AuthService } from '../../core/services/auth.service';
import { PreferenceService } from '../../core/services/preference.service';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { LabelPipe } from '../../shared/pipes/label.pipe';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [DatePipe, LabelPipe, PageHeaderComponent, StatusBadgeComponent],
  template: `
    <div class="page page-narrow">
      <app-page-header title="Settings" subtitle="Changes apply straight away and are kept in this browser." />

      <div class="panel">
        <section class="form-section">
          <div class="form-section-intro">
            <h2 id="theme-heading">Theme</h2>
            <p>The colours used on every page.</p>
          </div>
          <div class="flex flex-col gap-2" role="radiogroup" aria-labelledby="theme-heading">
            @for (option of themes; track option.value) {
              <label class="choice">
                <input
                  type="radio"
                  name="theme"
                  [value]="option.value"
                  [checked]="prefService.preferences().theme === option.value"
                  (change)="prefService.setTheme(option.value)"
                />
                <span>
                  <span class="cell-main">{{ option.label }}</span>
                  <span class="cell-sub">{{ option.hint }}</span>
                </span>
              </label>
            }
          </div>
        </section>

        <section class="form-section">
          <div class="form-section-intro">
            <h2 id="navigation-heading">Navigation</h2>
            <p>Where the menu sits. Small screens always use the menu button.</p>
          </div>
          <div class="flex flex-col gap-2">
            <div class="flex flex-col gap-2" role="radiogroup" aria-labelledby="navigation-heading">
              @for (option of navigationModes; track option.value) {
                <label class="choice">
                  <input
                    type="radio"
                    name="navigationMode"
                    [value]="option.value"
                    [checked]="prefService.preferences().navigationMode === option.value"
                    (change)="prefService.setNavigationMode(option.value)"
                  />
                  <span>
                    <span class="cell-main">{{ option.label }}</span>
                    <span class="cell-sub">{{ option.hint }}</span>
                  </span>
                </label>
              }
            </div>
            @if (prefService.preferences().navigationMode === 'SIDEBAR') {
              <label class="collapse">
                <input
                  type="checkbox"
                  [checked]="prefService.preferences().sidebarCollapsed"
                  (change)="prefService.toggleSidebar()"
                />
                Collapse the sidebar to icons
              </label>
            }
          </div>
        </section>

        @if (user(); as account) {
          <section class="form-section">
            <div class="form-section-intro">
              <h2>Your account</h2>
              <p>As it was when you signed in. An administrator can change these details.</p>
            </div>
            <dl class="facts">
              <div>
                <dt>Username</dt>
                <dd>{{ account.username }}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{{ account.email }}</dd>
              </div>
              <div>
                <dt>Roles</dt>
                <dd class="flex flex-wrap gap-1">
                  @for (role of account.roles; track role) {
                    <span class="tag">{{ role | label }}</span>
                  } @empty {
                    No roles
                  }
                </dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd><app-status-badge [status]="account.statusCode" /></dd>
              </div>
              @if (account.lastLoginAt) {
                <div>
                  <dt>Signed in</dt>
                  <dd>{{ account.lastLoginAt | date: 'd MMM y, HH:mm' }}</dd>
                </div>
              }
              <div>
                <dt>Reference</dt>
                <dd><span class="ref">{{ account.referenceId }}</span></dd>
              </div>
            </dl>
          </section>
        }
      </div>
    </div>
  `,
  styles: [`.collapse { display: flex; align-items: center; gap: var(--space-3); padding: var(--space-2) var(--space-4); cursor: pointer; }`],
})
export class SettingsComponent {
  readonly prefService = inject(PreferenceService);
  readonly user = inject(AuthService).currentUser;

  readonly themes: { value: UserPreferences['theme']; label: string; hint: string }[] = [
    { value: 'SYSTEM', label: 'Match my device', hint: 'Follows the light or dark setting of your computer or phone' },
    { value: 'LIGHT', label: 'Light', hint: 'Dark text on a light background' },
    { value: 'DARK', label: 'Dark', hint: 'Light text on a dark background' },
  ];

  readonly navigationModes: { value: UserPreferences['navigationMode']; label: string; hint: string }[] = [
    { value: 'SIDEBAR', label: 'Sidebar', hint: 'The menu stays on the left' },
    { value: 'TOP_NAV', label: 'Top bar', hint: 'The menu runs across the top, leaving more width for tables' },
  ];
}
