import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, provideRouter, withComponentInputBinding, withInMemoryScrolling, withViewTransitions } from '@angular/router';
import { provideIndia } from '../../../src/app/shared/india';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { tokenInterceptor } from './app/core/token.interceptor';

/** What a page is about. Sorting, filtering and turning pages keep it, and then only the products move. */
function subject(route: ActivatedRouteSnapshot): string {
  while (route.firstChild) route = route.firstChild;
  return JSON.stringify([route.url.join('/'), route.queryParams['category'], route.queryParams['q']]);
}

bootstrapApplication(AppComponent, {
  providers: [
    provideIndia(),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }), withViewTransitions({
      skipInitialTransition: true,
      onViewTransitionCreated: ({ transition, from, to }) => { if (subject(from) === subject(to)) transition.skipTransition(); },
    })),
    provideHttpClient(withInterceptors([tokenInterceptor])),
  ],
}).catch((err) => {
  console.error(err);
  document.getElementById('curtain')?.remove();
});
