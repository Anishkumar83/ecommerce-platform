import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card surface-card animate-slide-up">
        <div class="auth-header">
          <h2 class="auth-title">Reset Password</h2>
          <p class="auth-desc">Enter your username or email address and we'll send instructions to reset your password.</p>
        </div>

        @if (submitted()) {
          <div class="success-box animate-fade-in">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="success-icon">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            <p>If an account exists for this identifier, password reset instructions have been generated.</p>
            <a routerLink="/reset-password" class="btn btn-primary" style="margin-top: var(--space-4);">Enter Reset Token</a>
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="form-group">
              <label for="identifier" class="form-label">Username or Email</label>
              <input
                id="identifier"
                type="text"
                class="form-control"
                placeholder="Enter username or email"
                formControlName="usernameOrEmail"
                [class.is-invalid]="f['usernameOrEmail'].touched && f['usernameOrEmail'].invalid"
              />
              @if (f['usernameOrEmail'].touched && f['usernameOrEmail'].errors?.['required']) {
                <span class="form-error">This field is required</span>
              }
            </div>

            <button type="submit" class="btn btn-primary btn-lg submit-btn" [disabled]="loading() || form.invalid">
              @if (loading()) {
                <span class="spinner"></span>
                Sending...
              } @else {
                Send Instructions
              }
            </button>
          </form>
        }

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

    .submit-btn {
      width: 100%;
      margin-top: var(--space-4);
    }

    .success-box {
      text-align: center;
      padding: var(--space-4);
      background-color: var(--color-success-bg);
      border: 1px solid var(--color-success-border);
      border-radius: var(--radius-lg);
      color: var(--color-success);
      font-size: var(--font-size-sm);
    }

    .success-icon {
      width: 36px;
      height: 36px;
      margin-bottom: var(--space-2);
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
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  readonly loading = signal<boolean>(false);
  readonly submitted = signal<boolean>(false);

  readonly form: FormGroup = this.fb.group({
    usernameOrEmail: ['', [Validators.required]]
  });

  get f() {
    return this.form.controls;
  }

  onSubmit(): void {
    if (this.form.invalid) return;

    this.loading.set(true);
    this.authService.forgotPassword(this.form.value.usernameOrEmail).subscribe({
      next: () => {
        this.loading.set(false);
        this.submitted.set(true);
      },
      error: () => {
        this.loading.set(false);
        this.submitted.set(true);
      }
    });
  }
}
