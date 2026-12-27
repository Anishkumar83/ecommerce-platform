import { Injectable, inject, signal, computed } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { Application, ApplicationCode, ApplicationNavigationItem, Persona } from '../models/application.models';
import { APPLICATION_CATALOG, DEVELOPMENT_PERSONAS } from '../config/application-catalog.config';

const ACTIVE_APP_STORAGE_KEY = 'ecom_active_app';
const ACTIVE_PERSONA_STORAGE_KEY = 'ecom_active_persona';

@Injectable({
  providedIn: 'root'
})
export class ApplicationService {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);

  readonly allApplications = signal<Application[]>(APPLICATION_CATALOG);
  readonly personas = signal<Persona[]>(DEVELOPMENT_PERSONAS);

  readonly activePersona = signal<Persona | null>(this.loadStoredPersona());

  private getUserRoles(): string[] {
    if (typeof this.authService.userRoles === 'function') {
      return this.authService.userRoles() || [];
    }
    if (typeof this.authService.currentUser === 'function') {
      return this.authService.currentUser()?.roles || [];
    }
    return [];
  }

  // Available applications based on the logged-in user's roles/permissions
  readonly availableApplications = computed<Application[]>(() => {
    const apps = this.allApplications();
    const roles = this.getUserRoles();

    // Platform admin has access to all applications
    if (roles.includes('PLATFORM_ADMIN') || roles.includes('ROLE_PLATFORM_ADMIN')) {
      return apps.filter(a => a.enabled);
    }

    return apps.filter(app => {
      if (!app.enabled) return false;
      if (!app.requiredRoles || app.requiredRoles.length === 0) return true;

      // Check if user has any required role
      return app.requiredRoles.some(reqRole =>
        roles.includes(reqRole) || roles.includes('ROLE_' + reqRole)
      );
    });
  });

  // Current active application
  readonly activeApplication = signal<Application>(this.resolveInitialApplication());

  // Current navigation items for the active application
  readonly currentNavigation = computed<ApplicationNavigationItem[]>(() => {
    const app = this.activeApplication();
    if (!app) return [];

    const roles = this.getUserRoles();
    const isPlatformAdmin = roles.includes('PLATFORM_ADMIN') || roles.includes('ROLE_PLATFORM_ADMIN');

    return (app.navigation || []).filter(item => {
      if (item.visible === false) return false;
      if (isPlatformAdmin) return true;
      if (item.requiredPermission && !this.authService.hasPermission(item.requiredPermission)) return false;
      if (item.requiredRoles && item.requiredRoles.length > 0) {
        const hasRole = item.requiredRoles.some(r => roles.includes(r) || roles.includes('ROLE_' + r));
        if (!hasRole) return false;
      }
      return true;
    });
  });

  constructor() {
    // Listen to route changes to keep activeApplication in sync with current URL
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.syncActiveAppWithUrl(event.urlAfterRedirects || event.url);
      });
  }

  /** Where to send someone after sign-in: the first page of the first application they may use. */
  homeRoute(): string {
    const apps = this.availableApplications();
    // For a seller the parties application is a single record, so their products are the better start.
    const app = (!this.authService.hasPermission('PARTY_ALL') && apps.find((a) => a.code === 'PRODUCT')) || apps[0];
    if (!app) return '/no-access';
    const isAdmin = this.getUserRoles().includes('PLATFORM_ADMIN');
    const page = (app.navigation || []).find(
      (item) =>
        isAdmin ||
        ((!item.requiredPermission || this.authService.hasPermission(item.requiredPermission)) &&
          (!item.requiredRoles?.length || item.requiredRoles.some((r) => this.getUserRoles().includes(r)))),
    );
    return page?.route ?? app.route;
  }

  /**
   * Switch the active application and navigate to its default dashboard
   */
  switchApplication(code: ApplicationCode, navigate: boolean = true): void {
    const available = this.availableApplications();
    const target = available.find(a => a.code === code) || this.allApplications().find(a => a.code === code);

    if (!target) {
      console.warn(`[ApplicationService] Application ${code} not found or not available.`);
      return;
    }

    this.activeApplication.set(target);
    localStorage.setItem(ACTIVE_APP_STORAGE_KEY, target.code);

    if (navigate && target.route) {
      this.router.navigateByUrl(target.route);
    }
  }

  /**
   * Get application definition by code
   */
  getApplication(code: ApplicationCode): Application | undefined {
    return this.allApplications().find(a => a.code === code);
  }

  /**
   * Check if a specific application code is authorized for the current user
   */
  isApplicationAuthorized(code: ApplicationCode): boolean {
    const roles = this.getUserRoles();
    if (roles.includes('PLATFORM_ADMIN') || roles.includes('ROLE_PLATFORM_ADMIN')) {
      return true;
    }
    return this.availableApplications().some(a => a.code === code);
  }

  /**
   * Set active persona for development quick login/switch
   */
  setActivePersona(persona: Persona | null): void {
    this.activePersona.set(persona);
    if (persona) {
      localStorage.setItem(ACTIVE_PERSONA_STORAGE_KEY, JSON.stringify(persona));
    } else {
      localStorage.removeItem(ACTIVE_PERSONA_STORAGE_KEY);
    }
  }

  /**
   * Synchronize active application state when URL changes
   */
  private syncActiveAppWithUrl(url: string): void {
    const path = url.split('?')[0];

    let targetCode: ApplicationCode | null = null;
    if (path.startsWith('/admin') || path === '/dashboard' || path.startsWith('/users') || path.startsWith('/roles') || path.startsWith('/permissions') || path.startsWith('/sessions') || path.startsWith('/audit-logs') || path.startsWith('/settings')) {
      targetCode = 'ADMIN';
    } else if (path.startsWith('/party') || path.startsWith('/parties')) {
      targetCode = 'PARTY';
    } else if (path.startsWith('/workflow') || path.startsWith('/workflows')) {
      targetCode = 'WORKFLOW';
    } else if (path.startsWith('/product')) {
      targetCode = 'PRODUCT';
    } else if (path.startsWith('/order')) {
      targetCode = 'ORDER';
    } else if (path.startsWith('/payment')) {
      targetCode = 'PAYMENT';
    } else if (path.startsWith('/campaign')) {
      targetCode = 'CAMPAIGN';
    } else if (path.startsWith('/reports')) {
      targetCode = 'REPORTING';
    }

    if (targetCode && targetCode !== this.activeApplication().code) {
      const match = this.allApplications().find(a => a.code === targetCode);
      if (match) {
        this.activeApplication.set(match);
        localStorage.setItem(ACTIVE_APP_STORAGE_KEY, match.code);
      }
    }
  }

  /**
   * Resolve initial application from storage or available apps
   */
  private resolveInitialApplication(): Application {
    const storedCode = localStorage.getItem(ACTIVE_APP_STORAGE_KEY) as ApplicationCode | null;
    if (storedCode) {
      const match = this.allApplications().find(a => a.code === storedCode);
      if (match) return match;
    }

    return this.allApplications()[0] || APPLICATION_CATALOG[0];
  }

  private loadStoredPersona(): Persona | null {
    try {
      const raw = localStorage.getItem(ACTIVE_PERSONA_STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
