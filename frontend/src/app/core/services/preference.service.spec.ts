import { TestBed } from '@angular/core/testing';
import { PreferenceService } from './preference.service';

describe('PreferenceService', () => {
  let service: PreferenceService;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    TestBed.configureTestingModule({
      providers: [PreferenceService]
    });
    service = TestBed.inject(PreferenceService);
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('should initialize with default preferences', () => {
    const prefs = service.preferences();
    expect(prefs.navigationMode).toBe('SIDEBAR');
    expect(prefs.sidebarCollapsed).toBe(false);
  });

  it('should update theme and apply data-theme attribute on dark mode', () => {
    service.setTheme('DARK');
    TestBed.flushEffects();

    expect(service.preferences().theme).toBe('DARK');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    service.setTheme('LIGHT');
    TestBed.flushEffects();

    expect(service.preferences().theme).toBe('LIGHT');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });

  it('should switch navigation mode', () => {
    service.setNavigationMode('TOP_NAV');
    expect(service.preferences().navigationMode).toBe('TOP_NAV');

    service.setNavigationMode('SIDEBAR');
    expect(service.preferences().navigationMode).toBe('SIDEBAR');
  });

  it('should toggle sidebar collapsed state', () => {
    expect(service.preferences().sidebarCollapsed).toBe(false);
    service.toggleSidebar();
    expect(service.preferences().sidebarCollapsed).toBe(true);
    service.toggleSidebar();
    expect(service.preferences().sidebarCollapsed).toBe(false);
  });
});
