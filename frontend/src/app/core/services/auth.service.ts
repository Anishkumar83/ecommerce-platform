import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError, of } from 'rxjs';
import { ApiResponse } from '../models/api-response.model';
import {
  LoginRequest,
  LoginResponse,
  RefreshTokenRequest,
  LogoutRequest,
  ValidateTokenRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  TokenValidationResponse,
  UserResponse
} from '../models/identity.models';
import { Persona } from '../models/application.models';

const ACCESS_TOKEN_KEY = 'ecom_access_token';
const REFRESH_TOKEN_KEY = 'ecom_refresh_token';
const USER_KEY = 'ecom_current_user';
const DEVICE_ID_KEY = 'ecom_device_id';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  readonly currentUser = signal<UserResponse | null>(this.loadUserFromStorage());
  readonly isAuthenticated = computed(() => !!this.currentUser() && !!this.getAccessToken());
  readonly userRoles = signal<string[]>(this.currentUser()?.roles ?? []);
  readonly userPermissions = signal<string[]>(permissionsIn(this.getAccessToken()));
  readonly activePersona = signal<Persona | null>(this.loadPersonaFromStorage());

  constructor() {
    // If authenticated on bootstrap, validate the token to refresh user roles/permissions
    if (this.getAccessToken()) {
      this.validateToken().subscribe({
        next: (res) => {
          if (res.data?.permissions) {
            this.userPermissions.set(res.data.permissions);
          }
          if (res.data?.roles) {
            this.userRoles.set(res.data.roles);
          }
        },
        error: () => {
          // Token will be refreshed on demand by interceptor
        }
      });
    }
  }

  getDeviceId(): string {
    let deviceId = localStorage.getItem(DEVICE_ID_KEY);
    if (!deviceId) {
      deviceId = 'dev-' + Math.random().toString(36).substring(2, 12) + '-' + Date.now();
      localStorage.setItem(DEVICE_ID_KEY, deviceId);
    }
    return deviceId;
  }

  getAccessToken(): string | null {
    return localStorage.getItem(ACCESS_TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  login(request: LoginRequest): Observable<ApiResponse<LoginResponse>> {
    const payload: LoginRequest = {
      ...request,
      deviceId: request.deviceId || this.getDeviceId()
    };

    return this.http.post<ApiResponse<LoginResponse>>('/api/v1/auth/login', payload).pipe(
      tap((res) => {
        if (res.success && res.data) {
          this.setSession(res.data);
        }
      })
    );
  }

  refreshToken(): Observable<ApiResponse<LoginResponse>> {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      this.clearSession();
      return throwError(() => new Error('No refresh token available'));
    }

    const payload: RefreshTokenRequest = {
      refreshToken,
      deviceId: this.getDeviceId()
    };

    return this.http.post<ApiResponse<LoginResponse>>('/api/v1/auth/refresh-token', payload).pipe(
      tap((res) => {
        if (res.success && res.data) {
          this.setSession(res.data);
        }
      }),
      catchError((err) => {
        this.clearSession();
        this.router.navigate(['/login']);
        return throwError(() => err);
      })
    );
  }

  logout(allSessions: boolean = false): Observable<ApiResponse<void>> {
    const refreshToken = this.getRefreshToken() || '';
    const payload: LogoutRequest = {
      refreshToken,
      allSessions
    };

    return this.http.post<ApiResponse<void>>('/api/v1/auth/logout', payload).pipe(
      tap(() => {
        this.clearSession();
        this.router.navigate(['/login']);
      }),
      catchError((err) => {
        this.clearSession();
        this.router.navigate(['/login']);
        return of({ success: true, code: 'LOGOUT_CLIENT_FALLBACK', message: 'Logged out locally', data: undefined as unknown as void });
      })
    );
  }

  validateToken(token?: string): Observable<ApiResponse<TokenValidationResponse>> {
    const targetToken = token || this.getAccessToken() || '';
    const payload: ValidateTokenRequest = { token: targetToken };

    return this.http.post<ApiResponse<TokenValidationResponse>>('/api/v1/auth/validate-token', payload);
  }

  forgotPassword(usernameOrEmail: string): Observable<ApiResponse<void>> {
    const payload: ForgotPasswordRequest = { usernameOrEmail };
    return this.http.post<ApiResponse<void>>('/api/v1/auth/forgot-password', payload);
  }

  resetPassword(request: ResetPasswordRequest): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>('/api/v1/auth/reset-password', request);
  }

  hasRole(role: string): boolean {
    const roles = this.userRoles();
    return roles.includes(role) || roles.includes('ROLE_' + role) || roles.includes('PLATFORM_ADMIN');
  }

  hasPermission(permission: string): boolean {
    if (this.hasRole('PLATFORM_ADMIN')) return true;
    return this.userPermissions().includes(permission);
  }

  loginAsPersona(persona: Persona): void {
    const mockUser: UserResponse = {
      referenceId: 'persona-' + persona.id,
      username: persona.name.toLowerCase().replace(/\s+/g, '.'),
      email: persona.id + '@ecommerce.platform',
      statusCode: 'ACTIVE',
      activeCode: 'ACTIVE',
      emailVerified: true,
      failedLoginCount: 0,
      version: 1,
      roles: persona.roles,
      createdAt: new Date().toISOString()
    };

    const mockResponse: LoginResponse = {
      accessToken: 'dev-token-' + persona.id + '-' + Date.now(),
      refreshToken: 'dev-refresh-' + persona.id + '-' + Date.now(),
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: mockUser
    };

    this.setSession(mockResponse);
    this.userPermissions.set(persona.permissions);
    this.activePersona.set(persona);
    localStorage.setItem('ecom_active_persona', JSON.stringify(persona));
  }

  private setSession(authData: LoginResponse): void {
    localStorage.setItem(ACCESS_TOKEN_KEY, authData.accessToken);
    this.userPermissions.set(permissionsIn(authData.accessToken));
    if (authData.refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, authData.refreshToken);
    }
    if (authData.user) {
      localStorage.setItem(USER_KEY, JSON.stringify(authData.user));
      this.currentUser.set(authData.user);
      this.userRoles.set(authData.user.roles || []);
    }
  }

  private clearSession(): void {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem('ecom_active_persona');
    this.currentUser.set(null);
    this.userRoles.set([]);
    this.userPermissions.set([]);
    this.activePersona.set(null);
  }

  private loadUserFromStorage(): UserResponse | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  private loadPersonaFromStorage(): Persona | null {
    try {
      const raw = localStorage.getItem('ecom_active_persona');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}

/** Reads the permissions the server put in the token. Only for hiding controls: the server checks them itself. */
function permissionsIn(token: string | null): string[] {
  try {
    const payload = token!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const permissions = JSON.parse(atob(payload)).permissions;
    return Array.isArray(permissions) ? permissions : [];
  } catch {
    return [];
  }
}
