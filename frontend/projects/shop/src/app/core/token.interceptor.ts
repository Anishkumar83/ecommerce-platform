import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AccountService } from './account.service';

/** Only orders need to know who is asking. Browsing sends no token, so an old one can never break it. */
export const tokenInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/v1/order/')) return next(request);
  const account = inject(AccountService);
  const router = inject(Router);
  const send = (token: string | null) => next(token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request);

  return send(account.accessToken).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || !account.signedIn()) return throwError(() => error);
      return account.refresh().pipe(
        catchError((refreshError: HttpErrorResponse) => {
          // Only a refused refresh ends the session. A lost connection does not.
          if (refreshError.status >= 400 && refreshError.status < 500) {
            account.forget();
            void router.navigate(['/sign-in'], { queryParams: { next: router.url } });
          }
          return throwError(() => error);
        }),
        switchMap((token) => send(token)),
      );
    }),
  );
};
