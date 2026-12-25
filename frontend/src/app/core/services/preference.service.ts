import { Injectable, signal, effect } from '@angular/core';
import { UserPreferences } from '../models/identity.models';

const STORAGE_KEY = 'ecom_user_preferences';

const DEFAULT_PREFERENCES: UserPreferences = {
  navigationMode: 'SIDEBAR',
  sidebarCollapsed: false,
  theme: 'SYSTEM'
};

@Injectable({
  providedIn: 'root'
})
export class PreferenceService {
  readonly preferences = signal<UserPreferences>(this.loadPreferences());

  constructor() {
    // React to theme changes and apply them to DOM
    effect(() => {
      const prefs = this.preferences();
      this.applyTheme(prefs.theme);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    });

    // Listen for OS color scheme change when SYSTEM theme is selected
    if (typeof window !== 'undefined' && window.matchMedia) {
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (this.preferences().theme === 'SYSTEM') {
          this.applyTheme('SYSTEM');
        }
      });
    }
  }

  setTheme(theme: 'LIGHT' | 'DARK' | 'SYSTEM'): void {
    this.preferences.update(p => ({ ...p, theme }));
  }

  setNavigationMode(mode: 'SIDEBAR' | 'TOP_NAV'): void {
    this.preferences.update(p => ({ ...p, navigationMode: mode }));
  }

  toggleSidebar(): void {
    this.preferences.update(p => ({ ...p, sidebarCollapsed: !p.sidebarCollapsed }));
  }

  setSidebarCollapsed(collapsed: boolean): void {
    this.preferences.update(p => ({ ...p, sidebarCollapsed: collapsed }));
  }

  private loadPreferences(): UserPreferences {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
      }
    } catch {
      // Fallback on corrupt JSON or blocked storage
    }
    return DEFAULT_PREFERENCES;
  }

  private applyTheme(theme: 'LIGHT' | 'DARK' | 'SYSTEM'): void {
    if (typeof document === 'undefined') return;

    let effectiveTheme = theme;
    if (theme === 'SYSTEM') {
      const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      effectiveTheme = prefersDark ? 'DARK' : 'LIGHT';
    }

    if (effectiveTheme === 'DARK') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }
}
