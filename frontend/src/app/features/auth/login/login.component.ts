import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ApplicationService } from '../../../core/services/application.service';
import { NotificationService } from '../../../core/services/notification.service';
import { environment } from '../../../core/config/environment.config';
import { Persona } from '../../../core/models/application.models';

export interface DemoAccount {
  id: string;
  name: string;
  username: string;
  password: string;
  organization: string;
  roleCode: string;
  roleName: string;
  tag: string;
  avatarBg: string;
  description: string;
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="login-wrapper">
      <div class="ambient-glow glow-1"></div>
      <div class="ambient-glow glow-2"></div>

      <div class="login-card surface-card animate-slide-up wide-card">
        <div class="login-brand">
          <div class="brand-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="brand-icon">
              <polygon points="12 2 2 7 12 12 22 7 12 2"/>
              <polyline points="2 17 12 22 22 17"/>
              <polyline points="2 12 12 17 22 12"/>
            </svg>
          </div>
          <h2 class="brand-name">E-Commerce Platform</h2>
          <p class="brand-tagline">Sign in to access your business applications & services</p>
        </div>

        @if (errorMessage()) {
          <div class="alert-error animate-fade-in" role="alert">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="alert-icon">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <div class="alert-content">
              <span>{{ errorMessage() }}</span>
              @if (isDevelopment && selectedDemoAccount()) {
                <button
                  type="button"
                  class="dev-fallback-btn"
                  (click)="loginWithDevMock()"
                >
                  Dev Fallback: Sign in with Mock Session for {{ selectedDemoAccount()?.name }} &rarr;
                </button>
              }
            </div>
          </div>
        }

        <form [formGroup]="loginForm" (ngSubmit)="onSubmit()" class="login-form">
          <div class="form-group">
            <label for="organization" class="form-label">
              Organization / Tenant
              <span class="optional-tag">(Optional)</span>
            </label>
            <input
              id="organization"
              type="text"
              class="form-control"
              placeholder="e.g. E-Commerce Platform or Partner Alpha"
              formControlName="organization"
              autocomplete="organization"
            />
          </div>

          <div class="form-group">
            <label for="username" class="form-label">
              Username or Email
              <span class="required">*</span>
            </label>
            <input
              id="username"
              type="text"
              class="form-control"
              placeholder="e.g. platform.admin or alice.partner"
              formControlName="username"
              [class.is-invalid]="f['username'].touched && f['username'].invalid"
              autocomplete="username"
            />
            @if (f['username'].touched && f['username'].errors?.['required']) {
              <span class="form-error">Username or email is required</span>
            }
          </div>

          <div class="form-group">
            <div class="password-label-wrapper">
              <label for="password" class="form-label">
                Password
                <span class="required">*</span>
              </label>
              <a routerLink="/forgot-password" class="forgot-link">Forgot password?</a>
            </div>
            <div class="password-input-wrapper">
              <input
                id="password"
                [type]="showPassword() ? 'text' : 'password'"
                class="form-control"
                placeholder="Enter your password"
                formControlName="password"
                [class.is-invalid]="f['password'].touched && f['password'].invalid"
                autocomplete="current-password"
              />
              <button
                type="button"
                class="password-toggle-btn"
                (click)="togglePasswordVisibility()"
                aria-label="Toggle password visibility"
              >
                @if (showPassword()) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="pwd-icon">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                    <line x1="1" y1="1" x2="23" y2="23"/>
                  </svg>
                } @else {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="pwd-icon">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                }
              </button>
            </div>
            @if (f['password'].touched && f['password'].errors?.['required']) {
              <span class="form-error">Password is required</span>
            }
          </div>

          <div class="remember-row">
            <label class="remember-label">
              <input type="checkbox" formControlName="rememberMe" />
              <span>Remember this device</span>
            </label>
          </div>

          <button
            type="submit"
            class="btn btn-primary btn-lg submit-btn"
            [disabled]="loading() || loginForm.invalid"
          >
            @if (loading()) {
              <span class="spinner"></span>
              Authenticating with Identity Service...
            } @else {
              Sign In
            }
          </button>
        </form>

        <!-- Development Demo Accounts Quick-Fill -->
        @if (isDevelopment) {
          <div class="dev-quick-section animate-fade-in">
            <div class="dev-divider">
              <span class="dev-divider-text">DEMO ACCOUNTS (QUICK-FILL CREDENTIALS)</span>
            </div>
            <p class="dev-instruction">
              Click an account card to auto-fill Organization, Username, and Password, then click <strong>Sign In</strong>:
            </p>

            <div class="demo-accounts-grid">
              @for (account of demoAccounts; track account.username) {
                <div
                  class="demo-account-card"
                  [class.active-selected]="selectedDemoUsername() === account.username"
                  (click)="fillCredentials(account)"
                  [title]="account.description"
                >
                  <div class="account-card-left">
                    <div
                      class="account-avatar"
                      [style.background]="account.avatarBg"
                    >
                      {{ getInitials(account.name) }}
                    </div>
                    <div class="account-meta">
                      <div class="account-header-line">
                        <span class="account-name">{{ account.name }}</span>
                        <span class="account-role-tag">{{ account.tag }}</span>
                      </div>
                      <div class="account-org-line">
                        <span class="account-org font-mono">{{ account.organization }}</span>
                      </div>
                      <div class="account-credentials-line">
                        <span class="account-user font-mono">{{ account.username }}</span>
                        <span class="account-pwd-hint">&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    class="demo-direct-login-btn"
                    (click)="quickSignIn(account, $event)"
                    title="Direct Sign-In with {{ account.name }}"
                  >
                    Sign In &rarr;
                  </button>
                </div>
              }
            </div>
          </div>
        }

        <div class="login-footer">
          <span class="security-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="sec-icon">
              <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            Protected by Identity Service JWT & Role-Based Access Control
          </span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: var(--bg-canvas);
      padding: var(--space-6);
      position: relative;
      overflow: hidden;
    }

    .ambient-glow {
      position: absolute;
      width: 520px;
      height: 520px;
      border-radius: 50%;
      filter: blur(120px);
      opacity: 0.12;
      pointer-events: none;
    }

    .glow-1 {
      top: -120px;
      right: -80px;
      background: #4f46e5;
    }

    .glow-2 {
      bottom: -120px;
      left: -80px;
      background: #06b6d4;
    }

    .login-card {
      width: 100%;
      max-width: 580px;
      padding: var(--space-8);
      background-color: var(--bg-surface);
      border-radius: var(--radius-2xl);
      box-shadow: var(--shadow-xl);
      position: relative;
      z-index: 10;
      max-height: 94vh;
      overflow-y: auto;
    }

    .login-brand {
      text-align: center;
      margin-bottom: var(--space-5);
    }

    .brand-badge {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-xl);
      background: var(--color-primary-gradient);
      color: #ffffff;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: var(--space-2);
      box-shadow: 0 8px 16px -4px rgba(79, 70, 229, 0.4);
    }

    .brand-icon {
      width: 24px;
      height: 24px;
    }

    .brand-name {
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin: 0 0 var(--space-1) 0;
      letter-spacing: -0.02em;
    }

    .brand-tagline {
      font-size: var(--font-size-xs);
      color: var(--text-secondary);
      margin: 0;
    }

    .alert-error {
      display: flex;
      align-items: flex-start;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-4);
      background-color: var(--color-danger-bg);
      border: 1px solid var(--color-danger-border);
      border-radius: var(--radius-md);
      color: var(--color-danger);
      font-size: var(--font-size-sm);
      margin-bottom: var(--space-4);
    }

    .alert-icon {
      width: 18px;
      height: 18px;
      flex-shrink: 0;
      margin-top: 2px;
    }

    .alert-content {
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
    }

    .dev-fallback-btn {
      align-self: flex-start;
      background: transparent;
      border: 1px solid currentColor;
      color: var(--color-danger);
      font-size: 11px;
      font-weight: 600;
      padding: 3px 8px;
      border-radius: var(--radius-sm);
      cursor: pointer;
      margin-top: 4px;
      transition: all 150ms ease;

      &:hover {
        background-color: rgba(239, 68, 68, 0.1);
      }
    }

    .login-form {
      display: flex;
      flex-direction: column;
    }

    .optional-tag {
      font-size: 11px;
      color: var(--text-muted);
      font-weight: 400;
      margin-left: 4px;
    }

    .password-label-wrapper {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .forgot-link {
      font-size: var(--font-size-xs);
      color: var(--color-primary);
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }

    .password-input-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }

    .password-toggle-btn {
      position: absolute;
      right: var(--space-3);
      background: transparent;
      border: none;
      color: var(--text-muted);
      cursor: pointer;
      padding: 0;
      display: flex;
      align-items: center;

      &:hover {
        color: var(--text-primary);
      }
    }

    .pwd-icon {
      width: 18px;
      height: 18px;
    }

    .remember-row {
      display: flex;
      align-items: center;
      margin-bottom: var(--space-5);
    }

    .remember-label {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      cursor: pointer;
      user-select: none;
    }

    .submit-btn {
      width: 100%;
      height: 44px;
      font-size: var(--font-size-base);
    }

    /* Dev Demo Accounts Quick-Fill */
    .dev-quick-section {
      margin-top: var(--space-6);
      padding-top: var(--space-4);
    }

    .dev-divider {
      position: relative;
      text-align: center;
      margin-bottom: var(--space-3);

      &::before {
        content: '';
        position: absolute;
        top: 50%;
        left: 0;
        right: 0;
        height: 1px;
        background-color: var(--border-default);
      }
    }

    .dev-divider-text {
      position: relative;
      background-color: var(--bg-surface);
      padding: 0 var(--space-3);
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.08em;
      color: var(--color-primary);
    }

    .dev-instruction {
      font-size: var(--font-size-xs);
      color: var(--text-muted);
      text-align: center;
      margin: 0 0 var(--space-3) 0;

      strong {
        color: var(--text-primary);
      }
    }

    .demo-accounts-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 8px;
      max-height: 260px;
      overflow-y: auto;
      padding-right: 4px;
    }

    .demo-account-card {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-subtle);
      background-color: var(--bg-inset);
      cursor: pointer;
      text-align: left;
      transition: all 180ms ease;

      &:hover {
        background-color: var(--bg-surface-hover);
        border-color: var(--color-primary);
        transform: translateY(-1px);
        box-shadow: var(--shadow-sm);
      }

      &.active-selected {
        border-color: var(--color-primary);
        background-color: var(--color-primary-light);
        box-shadow: 0 0 0 1px var(--color-primary);
      }
    }

    .account-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      color: #ffffff;
      font-weight: 700;
      font-size: 11px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .account-meta {
      flex: 1;
      min-width: 0;
    }

    .account-header-line {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
    }

    .account-name {
      font-size: var(--font-size-xs);
      font-weight: 600;
      color: var(--text-primary);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .account-role-tag {
      font-size: 9px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: var(--radius-xs);
      background-color: var(--color-primary-light);
      color: var(--color-primary);
      white-space: nowrap;
    }

    .account-org-line {
      margin-top: 1px;
    }

    .account-org {
      font-size: 10px;
      color: var(--text-secondary);
      display: block;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .account-credentials-line {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-top: 1px;
    }

    .account-user {
      font-size: 10px;
      color: var(--text-muted);
    }

    .account-pwd-hint {
      font-size: 8px;
      color: var(--text-muted);
      letter-spacing: -1px;
    }

    .account-card-left {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1;
      min-width: 0;
    }

    .demo-direct-login-btn {
      background: var(--color-primary-light);
      color: var(--color-primary);
      border: 1px solid var(--color-primary-border);
      border-radius: var(--radius-md);
      padding: 5px 8px;
      font-size: 11px;
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: all 160ms ease;

      &:hover {
        background: var(--color-primary);
        color: #ffffff;
        box-shadow: 0 4px 12px -1px var(--color-primary-glow);
      }
    }

    .login-footer {
      margin-top: var(--space-5);
      text-align: center;
      border-top: 1px solid var(--border-subtle);
      padding-top: var(--space-3);
    }

    .security-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      color: var(--text-muted);
    }

    .sec-icon {
      width: 13px;
      height: 13px;
    }
  `]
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

  readonly isDevelopment = !environment.production && environment.enableMockLogin;

  readonly demoAccounts: DemoAccount[] = [
    {
      id: 'platform-admin',
      name: 'Platform Root Admin',
      username: 'platform.admin',
      password: 'Admin@123',
      organization: 'E-Commerce Platform',
      roleCode: 'PLATFORM_ADMIN',
      roleName: 'Platform Administrator',
      tag: 'PLATFORM',
      avatarBg: '#4f46e5',
      description: 'Root administration across all ecosystem applications and infrastructure'
    },
    {
      id: 'admin-root',
      name: 'Admin (System Root)',
      username: 'admin',
      password: 'Admin@123',
      organization: 'E-Commerce Platform',
      roleCode: 'PLATFORM_ADMIN',
      roleName: 'System Administrator',
      tag: 'ADMIN',
      avatarBg: '#2563eb',
      description: 'Default platform administrator account (pre-configured root)'
    },
    {
      id: 'alice-partner',
      name: 'Alice Partner',
      username: 'alice.partner',
      password: 'Partner@123',
      organization: 'Partner Alpha',
      roleCode: 'PARTNER_ADMIN',
      roleName: 'Partner Administrator',
      tag: 'PARTNER',
      avatarBg: '#10b981',
      description: 'Executive management of Partner Alpha commercial ecosystem'
    },
    {
      id: 'bob-partner',
      name: 'Bob Partner',
      username: 'bob.partner',
      password: 'PartnerOp@123',
      organization: 'Partner Alpha',
      roleCode: 'PARTNER_OPERATOR',
      roleName: 'Partner Operator',
      tag: 'PARTNER_OP',
      avatarBg: '#059669',
      description: 'Operations and store onboarding within Partner Alpha'
    },
    {
      id: 'beta-admin',
      name: 'Beta Admin',
      username: 'beta.admin',
      password: 'Beta@123',
      organization: 'Partner Beta',
      roleCode: 'PARTNER_ADMIN',
      roleName: 'Partner Administrator',
      tag: 'PARTNER',
      avatarBg: '#0d9488',
      description: 'Executive authority for Partner Beta agency network'
    },
    {
      id: 'charlie-seller',
      name: 'Charlie Seller',
      username: 'charlie.seller',
      password: 'Seller@123',
      organization: 'Seller Alpha',
      roleCode: 'SELLER_ADMIN',
      roleName: 'Seller Administrator',
      tag: 'SELLER',
      avatarBg: '#f59e0b',
      description: 'Store manager for Seller Alpha catalog and merchant operations'
    },
    {
      id: 'david-seller',
      name: 'David Seller',
      username: 'david.seller',
      password: 'SellerOp@123',
      organization: 'Seller Alpha',
      roleCode: 'SELLER_OPERATOR',
      roleName: 'Seller Operator',
      tag: 'SELLER_OP',
      avatarBg: '#d97706',
      description: 'Fulfillment and order operations specialist for Seller Alpha'
    },
    {
      id: 'emma-creator',
      name: 'Emma Creator',
      username: 'emma.creator',
      password: 'Creator@123',
      organization: 'Creator Studio Alpha',
      roleCode: 'CREATOR_ADMIN',
      roleName: 'Creator Administrator',
      tag: 'CREATOR',
      avatarBg: '#8b5cf6',
      description: 'Creator studio media head and brand alliance coordinator'
    },
    {
      id: 'grace-influencer',
      name: 'Grace Influencer',
      username: 'grace.influencer',
      password: 'Influencer@123',
      organization: 'Influencer Network Alpha',
      roleCode: 'INFLUENCER_ADMIN',
      roleName: 'Influencer Administrator',
      tag: 'INFLUENCER',
      avatarBg: '#ec4899',
      description: 'Influencer network campaign coordinator and affiliate manager'
    },
    {
      id: 'customer-one',
      name: 'Customer One',
      username: 'customer.one',
      password: 'Customer@123',
      organization: 'Customer One',
      roleCode: 'CUSTOMER',
      roleName: 'Customer',
      tag: 'CUSTOMER',
      avatarBg: '#64748b',
      description: 'Consumer account for shopping, order tracking, and reviews'
    }
  ];

  readonly selectedDemoAccount = computed(() => {
    const username = this.selectedDemoUsername();
    return this.demoAccounts.find(a => a.username === username) || null;
  });

  readonly loginForm: FormGroup = this.fb.group({
    organization: [''],
    username: ['', [Validators.required]],
    password: ['', [Validators.required]],
    rememberMe: [true]
  });

  get f() {
    return this.loginForm.controls;
  }

  getInitials(name: string): string {
    return name
      .split(' ')
      .map(part => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  }

  togglePasswordVisibility(): void {
    this.showPassword.update(v => !v);
  }

  fillCredentials(account: DemoAccount): void {
    this.loginForm.patchValue({
      organization: account.organization,
      username: account.username,
      password: account.password
    });
    this.selectedDemoUsername.set(account.username);
    this.errorMessage.set(null);
    this.notificationService.info(`Credentials filled for ${account.name} (${account.username}). Click 'Sign In' to authenticate with Identity Service.`);
  }

  quickSignIn(account: DemoAccount, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.loginForm.patchValue({
      organization: account.organization,
      username: account.username,
      password: account.password
    });
    this.selectedDemoUsername.set(account.username);
    this.errorMessage.set(null);
    this.onSubmit();
  }

  loginWithDevMock(): void {
    const account = this.selectedDemoAccount();
    if (!account) return;

    const matchedPersona: Persona = {
      id: account.id,
      name: account.name,
      description: account.description,
      role: account.roleName,
      roles: [account.roleCode],
      permissions: account.roleCode === 'PLATFORM_ADMIN' ? ['*'] : ['PARTY_READ', 'PRODUCT_READ', 'ORDER_READ'],
      defaultApp: account.roleCode === 'PLATFORM_ADMIN' ? 'ADMIN' : 'PARTY',
      applications: account.roleCode === 'PLATFORM_ADMIN'
        ? ['ADMIN', 'PARTY', 'WORKFLOW', 'PRODUCT', 'ORDER', 'PAYMENT', 'CAMPAIGN', 'REPORTING']
        : ['PARTY', 'PRODUCT', 'ORDER'],
      avatarBg: account.avatarBg
    };

    this.authService.loginAsPersona(matchedPersona);
    this.appService.setActivePersona(matchedPersona);
    this.notificationService.success(`Signed in using dev session for ${account.name}`);
    if (account.roleCode === 'PLATFORM_ADMIN') {
      this.appService.switchApplication('ADMIN', false);
      this.router.navigateByUrl('/admin/dashboard');
    } else {
      this.appService.switchApplication('PARTY', false);
      this.router.navigateByUrl('/party/dashboard');
    }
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
        this.notificationService.success(`Welcome back, ${res.data?.user?.username || username}!`);

        // Route appropriately based on user role
        const roles = res.data?.user?.roles || [];
        if (roles.includes('PLATFORM_ADMIN') || roles.includes('ROLE_PLATFORM_ADMIN') || roles.includes('ADMIN')) {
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
        const backendMessage = err?.error?.message || err?.message || 'Invalid username or password';
        this.errorMessage.set(backendMessage);
      }
    });
  }
}
