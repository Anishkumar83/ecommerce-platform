import { AvatarComponent } from '../../../shared/components/avatar/avatar.component';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { environment } from '../../../core/config/environment.config';
import { ApplicationService } from '../../../core/services/application.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { AuthFrameComponent } from '../auth-frame/auth-frame.component';

export interface DemoAccount {
  name: string;
  username: string;
  password: string;
  organization: string;
  roleName: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [AvatarComponent, ReactiveFormsModule, RouterModule, AuthFrameComponent, IconComponent],
  template: `
    <app-auth-frame title="Sign in">
      <form class="auth-form" [formGroup]="loginForm" (ngSubmit)="onSubmit()" novalidate>
        @if (passwordReset && !errorMessage()) {
          <div class="notice notice-success" role="status">Password reset. Sign in with your new password.</div>
        }
        @if (errorMessage()) {
          <div class="notice notice-danger" role="alert">{{ errorMessage() }}</div>
        }

        <div class="form-group">
          <label for="username" class="form-label">Username or email<span class="required">*</span></label>
          <input
            id="username"
            type="text"
            class="form-control"
            formControlName="username"
            autocomplete="username"
            autocapitalize="none"
            spellcheck="false"
            aria-describedby="username-error"
            [class.is-invalid]="showError('username')"
            [attr.aria-invalid]="showError('username')"
          />
          @if (showError('username')) {
            <span id="username-error" class="form-error">Enter your username or email</span>
          }
        </div>

        <div class="form-group">
          <div class="flex justify-between">
            <label for="password" class="form-label">Password<span class="required">*</span></label>
            <a routerLink="/forgot-password" class="forgot">Forgot password?</a>
          </div>
          <div class="with-toggle">
            <input
              id="password"
              [type]="showPassword() ? 'text' : 'password'"
              class="form-control"
              formControlName="password"
              autocomplete="current-password"
              aria-describedby="password-error"
              [class.is-invalid]="showError('password')"
              [attr.aria-invalid]="showError('password')"
            />
            <button
              type="button"
              class="btn-icon"
              (click)="togglePasswordVisibility()"
              [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
            >
              <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" />
            </button>
          </div>
          @if (showError('password')) {
            <span id="password-error" class="form-error">Enter your password</span>
          }
        </div>


        <button type="submit" class="btn btn-primary btn-lg" [disabled]="loading()">
          @if (loading()) {
            <span class="spinner"></span>
          }
          Sign in
        </button>
      </form>

      @if (isDevelopment) {
        <details class="demo">
          <summary>Demo accounts</summary>
          <p>For local development. Select a name to fill in the form, or sign in directly.</p>
          <ul>
            @for (account of demoAccounts; track account.username) {
              <li [class.selected]="selectedDemoUsername() === account.username">
                <button type="button" class="account" (click)="fillCredentials(account)">
                  <span class="person">
                    <app-avatar [name]="account.name" />
                    <span>
                      <span class="cell-main">{{ account.name }}</span>
                      <span class="cell-sub">{{ account.roleName }}</span>
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  class="btn btn-ghost btn-sm"
                  [disabled]="loading()"
                  (click)="quickSignIn(account)"
                  [attr.aria-label]="'Sign in as ' + account.name"
                >
                  Sign in
                </button>
              </li>
            }
          </ul>
        </details>
      }
    </app-auth-frame>
  `,
  styles: [
    `
      .auth-form { display: flex; flex-direction: column; gap: var(--space-5); margin-top: var(--space-8); }
      .forgot { font-size: var(--font-size-sm); }
      .with-toggle { position: relative; }
      .with-toggle .form-control { padding-right: 40px; }
      .with-toggle .btn-icon { position: absolute; top: 2px; right: 2px; }
      summary { width: fit-content; color: var(--text-muted); font-size: var(--font-size-sm); cursor: pointer; }
      summary:hover { color: var(--text-primary); }
      .demo { margin-top: var(--space-8); padding-top: var(--space-5); border-top: 1px solid var(--border-default); }
      .demo p { margin-top: var(--space-2); color: var(--text-muted); font-size: var(--font-size-sm); }
      .demo ul { margin: var(--space-3) 0 0; padding: 0; list-style: none; }
      .demo li { display: flex; align-items: center; gap: var(--space-2); border-top: 1px solid var(--border-subtle); }
      .demo li:hover { background: var(--bg-surface-hover); }
      .demo li.selected { background: var(--color-primary-light); }
      .account { flex: 1; min-width: 0; padding: var(--space-2); border: 0; background: none; font: inherit; text-align: left; cursor: pointer; }
    `,
  ],
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly appService = inject(ApplicationService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);

  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal<boolean>(false);
  readonly selectedDemoUsername = signal<string | null>(null);

  readonly passwordReset = !!this.router.currentNavigation()?.extras.state?.['passwordReset'];
  readonly isDevelopment = !environment.production && environment.enableMockLogin;

  readonly demoAccounts: DemoAccount[] = [
    {
      name: 'Platform Root Admin',
      username: 'platform.admin',
      password: 'Admin@123',
      organization: 'E-Commerce Platform',
      roleName: 'Platform administrator',
    },
    {
      name: 'Admin',
      username: 'admin',
      password: 'Admin@123',
      organization: 'E-Commerce Platform',
      roleName: 'Platform administrator',
    },
    {
      name: 'Alice Partner',
      username: 'alice.partner',
      password: 'Partner@123',
      organization: 'Partner Alpha',
      roleName: 'Partner administrator',
    },
    {
      name: 'Bob Partner',
      username: 'bob.partner',
      password: 'PartnerOp@123',
      organization: 'Partner Alpha',
      roleName: 'Partner operator',
    },
    {
      name: 'Beta Admin',
      username: 'beta.admin',
      password: 'Beta@123',
      organization: 'Partner Beta',
      roleName: 'Partner administrator',
    },
    {
      name: 'Charlie Seller',
      username: 'charlie.seller',
      password: 'Seller@123',
      organization: 'Seller Alpha',
      roleName: 'Seller administrator',
    },
    {
      name: 'David Seller',
      username: 'david.seller',
      password: 'SellerOp@123',
      organization: 'Seller Alpha',
      roleName: 'Seller operator',
    },
    {
      name: 'Emma Creator',
      username: 'emma.creator',
      password: 'Creator@123',
      organization: 'Creator Studio Alpha',
      roleName: 'Creator administrator',
    },
    {
      name: 'Grace Influencer',
      username: 'grace.influencer',
      password: 'Influencer@123',
      organization: 'Influencer Network Alpha',
      roleName: 'Influencer administrator',
    },
    {
      name: 'Customer One',
      username: 'customer.one',
      password: 'Customer@123',
      organization: 'Customer One',
      roleName: 'Customer',
    },
  ];

  readonly loginForm: FormGroup = this.fb.group({
    organization: [''],
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
  });

  showError(name: string): boolean {
    const control = this.loginForm.controls[name];
    return control.touched && control.invalid;
  }

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  fillCredentials(account: DemoAccount): void {
    this.loginForm.patchValue({
      organization: account.organization,
      username: account.username,
      password: account.password,
    });
    this.selectedDemoUsername.set(account.username);
    this.errorMessage.set(null);
  }

  quickSignIn(account: DemoAccount): void {
    this.fillCredentials(account);
    this.onSubmit();
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const { username, password } = this.loginForm.value;

    this.authService.login({ username, password }).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.appService.setActivePersona(null);
        this.notificationService.success(`Signed in as ${res.data?.user?.username || username}`);

        // Route appropriately based on user role
        const roles = res.data?.user?.roles || [];
        if (
          roles.includes('PLATFORM_ADMIN') ||
          roles.includes('ROLE_PLATFORM_ADMIN') ||
          roles.includes('ADMIN')
        ) {
          this.appService.switchApplication('ADMIN', false);
          this.router.navigateByUrl('/admin/dashboard');
        } else if (
          roles.includes('PARTNER_ADMIN') ||
          roles.includes('PARTNER_OPERATOR') ||
          roles.includes('SELLER_ADMIN') ||
          roles.includes('SELLER_OPERATOR') ||
          roles.includes('CREATOR_ADMIN') ||
          roles.includes('INFLUENCER_ADMIN') ||
          roles.includes('CUSTOMER')
        ) {
          this.appService.switchApplication('PARTY', false);
          this.router.navigateByUrl('/party/dashboard');
        } else {
          const currentApp = this.appService.activeApplication();
          this.router.navigateByUrl(currentApp?.route || '/admin/dashboard');
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(
          err?.error?.message || 'Sign-in could not be completed. Check your connection and try again.',
        );
      },
    });
  }
}
