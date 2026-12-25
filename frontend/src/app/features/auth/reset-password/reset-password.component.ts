import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card surface-card animate-slide-up">
        <div class="auth-header">
          <h2 class="auth-title">Set New Password</h2>
          <p class="auth-desc">Enter your password reset token and choose a strong new password.</p>
        </div>

        @if (errorMessage()) {
          <div class="alert-error animate-fade-in" role="alert">
            <span>{{ errorMessage() }}</span>
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label for="resetToken" class="form-label">Reset Token</label>
            <input
              id="resetToken"
              type="text"
              class="form-control font-mono"
              placeholder="Paste the reset token"
              formControlName="resetToken"
              [class.is-invalid]="f['resetToken'].touched && f['resetToken'].invalid"
            />
            @if (f['resetToken'].touched && f['resetToken'].errors?.['required']) {
              <span class="form-error">Reset token is required</span>
            }
          </div>

          <div class="form-group">
            <label for="newPassword" class="form-label">New Password</label>
            <input
              id="newPassword"
              type="password"
              class="form-control"
              placeholder="Minimum 8 characters"
              formControlName="newPassword"
              [class.is-invalid]="f['newPassword'].touched && f['newPassword'].invalid"
            />
            @if (f['newPassword'].touched && f['newPassword'].errors?.['required']) {
              <span class="form-error">Password is required</span>
            }
            @if (f['newPassword'].touched && f['newPassword'].errors?.['minlength']) {
              <span class="form-error">Password must be at least 8 characters</span>
            }
          </div>

          <button type="submit" class="btn btn-primary btn-lg submit-btn" [disabled]="loading() || form.invalid">
            @if (loading()) {
              <span class="spinner"></span>
              Updating Password...
            } @else {
              Reset Password
            }
          </button>
        </form>

        <div class="auth-footer">
          <a routerLink="/login" class="back-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="back-icon">
              <line x1="19" y1="12" x2="5" y2="12"></line>
              <polyline points="12 19 5 12 12 5"></polyline>
            </svg>
            Back to Sign In
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-wrapper {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: var(--bg-canvas);
      padding: var(--space-6);
    }

    .auth-card {
      width: 100%;
      max-width: 440px;
      padding: var(--space-8);
      border-radius: var(--radius-2xl);
    }

    .auth-header {
      text-align: center;
      margin-bottom: var(--space-6);
    }

    .auth-title {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-bold);
      color: var(--text-primary);
      margin-bottom: var(--space-2);
    }

    .auth-desc {
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      margin: 0;
    }

    .alert-error {
      padding: var(--space-3) var(--space-4);
      background-color: var(--color-danger-bg);
      border: 1px solid var(--color-danger-border);
      border-radius: var(--radius-md);
      color: var(--color-danger);
      font-size: var(--font-size-sm);
      margin-bottom: var(--space-4);
    }

    .submit-btn {
      width: 100%;
      margin-top: var(--space-4);
    }

    .auth-footer {
      margin-top: var(--space-6);
      text-align: center;
      border-top: 1px solid var(--border-subtle);
      padding-top: var(--space-4);
    }

    .back-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: var(--font-size-sm);
      color: var(--text-secondary);
      text-decoration: none;

      &:hover {
        color: var(--color-primary);
      }
    }

    .back-icon {
      width: 16px;
      height: 16px;
    }
  `]
})
export class ResetPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly notificationService = inject(NotificationService);
  private readonly router = inject(Router);

  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form: FormGroup = this.fb.group({
    resetToken: ['', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]]
  });

  get f() {
    return this.form.controls;
  }

  onSubmit(): void {
    if (this.form.invalid) return;

    this.loading.set(true);
    this.errorMessage.set(null);

    const { resetToken, newPassword } = this.form.value;

    this.authService.resetPassword({ resetToken, newPassword }).subscribe({
      next: () => {
        this.loading.set(false);
        this.notificationService.success('Password successfully reset! Please sign in with your new password.');
        this.router.navigate(['/login']);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err?.error?.message || 'Invalid or expired reset token');
      }
    });
  }
}
