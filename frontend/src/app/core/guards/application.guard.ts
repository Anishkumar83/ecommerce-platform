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

    // User is not authorized for this application: redirect to their first available authorized app
    const available = appService.availableApplications();
    if (available.length > 0) {
      return router.createUrlTree([available[0].route]);
    }

    // No authorized applications: redirect to login
    return router.createUrlTree(['/login']);
  };
}
