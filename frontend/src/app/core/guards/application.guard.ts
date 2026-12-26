import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ApplicationService } from '../services/application.service';
import { ApplicationCode } from '../models/application.models';

/**
 * Reusable route guard that ensures the logged-in user is authorized to access the given application.
 * If unauthorized, redirects to the user's first authorized application dashboard.
 */
export function applicationAccessGuard(appCode: ApplicationCode): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const appService = inject(ApplicationService);
    const router = inject(Router);

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    if (appService.isApplicationAuthorized(appCode)) {
      return true;
    }

    return router.createUrlTree([appService.homeRoute()]);
  };
}

/** For single pages inside an application that need more than the application itself does. */
export function permissionGuard(permission: string): CanActivateFn {
  return () => inject(AuthService).hasPermission(permission) || inject(Router).createUrlTree([inject(ApplicationService).homeRoute()]);
}

/** Pages whose data only platform administrators may read. */
export const adminGuard: CanActivateFn = () =>
  inject(AuthService).hasRole('PLATFORM_ADMIN') || inject(Router).createUrlTree(['/admin/users']);
