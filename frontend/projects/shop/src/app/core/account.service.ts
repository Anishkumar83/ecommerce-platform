import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, shareReplay, tap, throwError } from 'rxjs';
import { ApiResponse } from './models';

interface Session { accessToken: string; refreshToken: string; email: string }
interface SignedIn { accessToken: string; refreshToken: string; user: { email: string; roles: string[] | null } | null }

const KEY = 'shop.session';

/** Who is shopping. Kept apart from the back office, which runs at another address. */
@Injectable({ providedIn: 'root' })
export class AccountService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<Session | null>(read());
  private refreshing: Observable<string> | null = null;

  readonly signedIn = computed(() => !!this.session());
  readonly email = computed(() => this.session()?.email ?? '');

  /** Stands for the customer where there is no room for more. */
  readonly initial = computed(() => this.email().charAt(0).toUpperCase());

  get accessToken(): string | null {
    return this.session()?.accessToken ?? null;
  }

  signIn(email: string, password: string): Observable<void> {
    return this.start('login', { username: email, password });
  }

  /** Sends a code to the address. The account follows once the code is confirmed. */
  register(email: string, password: string): Observable<unknown> {
    return this.http.post('/api/v1/auth/register', { email, password });
  }

  confirm(email: string, code: string): Observable<void> {
    return this.start('register/confirm', { email, code });
  }

  /** Answers the same whether or not the account exists. */
  forgotPassword(email: string): Observable<unknown> {
    return this.http.post('/api/v1/auth/forgot-password', { usernameOrEmail: email });
  }

  resetPassword(resetToken: string, newPassword: string): Observable<unknown> {
    return this.http.post('/api/v1/auth/reset-password', { resetToken, newPassword });
  }

  private start(path: string, body: object): Observable<void> {
    return this.http.post<ApiResponse<SignedIn>>(`/api/v1/auth/${path}`, body).pipe(
      map(({ data }) => {
        if (!data.user?.roles?.includes('CUSTOMER')) {
          throw { status: 403, error: { message: 'This account is for staff and sellers. Create a customer account to shop.' } };
        }
        this.store({ accessToken: data.accessToken, refreshToken: data.refreshToken, email: data.user.email });
      }),
    );
  }

  /** Several requests can run into an old token at once. They share one refresh. */
  refresh(): Observable<string> {
    const session = this.session();
    if (!session) return throwError(() => new Error('Not signed in'));
    // Another tab may have refreshed already. Its token replaced ours, so ours would be refused.
    const stored = read();
    if (stored && stored.refreshToken !== session.refreshToken) {
      this.session.set(stored);
      return of(stored.accessToken);
    }
    this.refreshing ??= this.http.post<ApiResponse<SignedIn>>('/api/v1/auth/refresh-token', { refreshToken: session.refreshToken }).pipe(
      tap(({ data }) => this.store({ ...session, accessToken: data.accessToken, refreshToken: data.refreshToken ?? session.refreshToken })),
      map(({ data }) => data.accessToken),
      finalize(() => (this.refreshing = null)),
      shareReplay(1),
    );
    return this.refreshing;
  }

  signOut(): void {
    const session = this.session();
    if (session) {
      this.http
        .post('/api/v1/auth/logout', { refreshToken: session.refreshToken }, { headers: { Authorization: `Bearer ${session.accessToken}` } })
        .pipe(catchError(() => of(null)))
        .subscribe();
    }
    this.forget();
  }

  forget(): void {
    this.store(null);
  }

  private store(session: Session | null): void {
    this.session.set(session);
    if (session) localStorage.setItem(KEY, JSON.stringify(session));
    else localStorage.removeItem(KEY);
  }
}

function read(): Session | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}
