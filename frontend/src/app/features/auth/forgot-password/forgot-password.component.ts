import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { AuthFrameComponent } from '../auth-frame/auth-frame.component';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterModule, AuthFrameComponent],
  template: `
    @if (submitted()) {
      <app-auth-frame title="Request received">
        <div class="auth-form">
          <p role="status">
            If an active account matches <strong>{{ form.value.usernameOrEmail }}</strong
            >, a reset token has been created for it. Enter the token to choose a new password.
          </p>
          <a routerLink="/reset-password" class="btn btn-primary btn-lg">Enter reset token</a>
          <a routerLink="/login" class="btn btn-ghost">Back to sign in</a>
        </div>
      </app-auth-frame>
    } @else {
      <app-auth-frame title="Forgot your password?" subtitle="Tell us which account it is and we will create a reset token.">
        <form class="auth-form" [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>
          @if (errorMessage()) {
            <div class="notice notice-danger" role="alert">{{ errorMessage() }}</div>
          }
          <div class="form-group">
            <label for="identifier" class="form-label">Username or email<span class="required">*</span></label>
            <input
              id="identifier"
              type="text"
              class="form-control"
              formControlName="usernameOrEmail"
              autocomplete="username"
              aria-describedby="identifier-error"
              [class.is-invalid]="showError()"
              [attr.aria-invalid]="showError()"
            />
            @if (showError()) {
              <span id="identifier-error" class="form-error">Enter your username or email</span>
            }
          </div>
          <button type="submit" class="btn btn-primary btn-lg" [disabled]="loading()">
            @if (loading()) {
              <span class="spinner"></span>
            }
            Request reset token
          </button>
          <a routerLink="/login" class="btn btn-ghost">Back to sign in</a>
        </form>
      </app-auth-frame>
    }
  `,
  styles: [`.auth-form { display: flex; flex-direction: column; gap: var(--space-5); margin-top: var(--space-8); }`],
})
export class ForgotPasswordComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  readonly loading = signal<boolean>(false);
  readonly submitted = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form: FormGroup = this.fb.group({
    usernameOrEmail: ['', [Validators.required]],
  });

  showError(): boolean {
    const control = this.form.controls['usernameOrEmail'];
    return control.touched && control.invalid;
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.authService.forgotPassword(this.form.value.usernameOrEmail).subscribe({
      next: () => {
        this.loading.set(false);
        this.submitted.set(true);
      },
      error: () => {
        // The backend answers "success" for unknown accounts, so an error here is a real failure.
        this.loading.set(false);
        this.errorMessage.set('The request could not be sent. Try again in a moment.');
      },
    });
  }
}
