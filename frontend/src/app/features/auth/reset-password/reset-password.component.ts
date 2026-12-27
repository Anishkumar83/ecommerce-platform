import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { AuthFrameComponent } from '../auth-frame/auth-frame.component';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterModule, AuthFrameComponent, IconComponent],
  template: `
    <app-auth-frame title="Choose a new password" [subtitle]="fromLink ? '' : 'Paste the token from the link in your email.'">
      <form class="auth-form" [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
        @if (errorMessage()) {
          <div class="notice notice-danger" role="alert">{{ errorMessage() }}</div>
        }
        @if (!fromLink) {
        <div class="form-group">
          <label for="resetToken" class="form-label">Reset token<span class="required">*</span></label>
          <input
            id="resetToken"
            type="text"
            class="form-control font-mono"
            formControlName="resetToken"
            autocomplete="one-time-code"
            spellcheck="false"
            aria-describedby="resetToken-error"
            [class.is-invalid]="showError('resetToken')"
            [attr.aria-invalid]="showError('resetToken')"
          />
          @if (showError('resetToken')) {
            <span id="resetToken-error" class="form-error">Paste your reset token</span>
          }
        </div>
        }
        <div class="form-group">
          <label for="newPassword" class="form-label">New password<span class="required">*</span></label>
          <div class="with-toggle">
            <input
              id="newPassword"
              [type]="showPassword() ? 'text' : 'password'"
              class="form-control"
              formControlName="newPassword"
              autocomplete="new-password"
              aria-describedby="newPassword-help"
              [class.is-invalid]="showError('newPassword')"
              [attr.aria-invalid]="showError('newPassword')"
            />
            <button
              type="button"
              class="btn-icon"
              (click)="showPassword.set(!showPassword())"
              [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
            >
              <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" />
            </button>
          </div>
          <span id="newPassword-help" [class]="showError('newPassword') ? 'form-error' : 'form-hint'">
            @if (showError('newPassword') && !form.value.newPassword) {
              Enter a new password
            } @else {
              Use at least 8 characters, with upper and lower case letters, a number and a symbol.
            }
          </span>
        </div>
        <button type="submit" class="btn btn-primary btn-lg" [disabled]="loading()">
          @if (loading()) {
            <span class="spinner"></span>
          }
          Reset password
        </button>
        <a routerLink="/login" class="btn btn-ghost">Back to sign in</a>
      </form>
    </app-auth-frame>
  `,
  styles: [
    `
      .auth-form { display: flex; flex-direction: column; gap: var(--space-5); margin-top: var(--space-8); }
      .with-toggle { position: relative; }
      .with-toggle .form-control { padding-right: 40px; }
      .with-toggle .btn-icon { position: absolute; top: 2px; right: 2px; }
    `,
  ],
})
export class ResetPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  /** The link from the email brings the token along. */
  readonly fromLink = !!this.route.snapshot.queryParamMap.get('token');

  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly showPassword = signal<boolean>(false);

  readonly form: FormGroup = this.fb.group({
    resetToken: [this.route.snapshot.queryParamMap.get('token') ?? '', [Validators.required]],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
  });

  showError(name: string): boolean {
    const control = this.form.controls[name];
    return control.touched && control.invalid;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    const { resetToken, newPassword } = this.form.value;

    this.authService.resetPassword({ resetToken, newPassword }).subscribe({
      next: () => {
        this.loading.set(false);
        // Toasts live in the shell, so the sign-in page shows the confirmation itself.
        this.router.navigate(['/login'], { state: { passwordReset: true } });
      },
      error: (err) => {
        this.loading.set(false);
        // The interceptor swaps the 401 for a rejected token with its own "no refresh token" error.
        const rejected = !(err instanceof HttpErrorResponse);
        this.errorMessage.set(
          rejected
            ? 'This reset token is not valid or has expired. Request a new one.'
            : err.error?.message || 'The password could not be reset. Try again in a moment.',
        );
      },
    });
  }
}
