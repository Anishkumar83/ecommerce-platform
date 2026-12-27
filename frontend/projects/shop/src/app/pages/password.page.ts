import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AccountService } from '../core/account.service';
import { problem } from '../core/models';
import { STRONG } from './sign-in.page';

/** Without a token: asks for the link. With the token from the email: sets a new password. */
@Component({
  selector: 'shop-password',
  imports: [RouterLink],
  template: `
    <div class="page">
      @if (done() && token()) {
        <h1>Your new password works</h1>
        <p>You were signed out everywhere else, to be safe.</p>
        <div><a routerLink="/sign-in" class="btn btn-primary btn-lg">Sign in</a></div>
      } @else if (done()) {
        <h1>Check your email</h1>
        <p>If there is an account for <b>{{ done() }}</b>, a link to choose a new password is on its way. It works for 15 minutes.</p>
      } @else {
        <h1>{{ token() ? 'Choose a new password' : 'Forgot your password?' }}</h1>
        @if (!token()) { <p>Tell us your email address, and we send you a link to choose a new one.</p> }
        <form (submit)="send($event, field.value)" novalidate>
          <div class="form-group">
            <label class="form-label" for="field">{{ token() ? 'New password' : 'Email' }}</label>
            <input #field class="form-control" id="field" [type]="token() ? 'password' : 'email'" [attr.autocomplete]="token() ? 'new-password' : 'username'" [class.is-invalid]="!!error()" [attr.aria-invalid]="!!error()" aria-describedby="help" />
            @if (token()) { <span class="form-hint" id="help">At least 8 characters, with a capital letter, a small letter, a number and a symbol.</span> }
          </div>
          @if (error()) { <div class="notice notice-danger" role="alert">{{ error() }} @if (token() && refused()) { <a routerLink="/forgot-password">Get a new link</a> }</div> }
          <button type="submit" class="btn btn-primary btn-lg" [disabled]="busy()">{{ token() ? 'Save new password' : 'Send me the link' }}</button>
        </form>
      }
    </div>
  `,
  styles: [`.page { max-width: 400px; margin-inline: auto; gap: var(--space-4); } form { display: flex; flex-direction: column; gap: var(--space-4); }`],
})
export class PasswordPage {
  private readonly account = inject(AccountService);
  readonly token = input<string>();
  readonly busy = signal(false);
  readonly error = signal('');
  readonly refused = signal(false);
  readonly done = signal('');

  send(event: Event, value: string): void {
    event.preventDefault();
    const token = this.token();
    if (this.busy()) return;
    if (token ? !STRONG.test(value) : !/^\S+@\S+\.\S+$/.test(value.trim())) {
      this.error.set(token ? 'This password is too easy to guess.' : 'Enter your email address.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    (token ? this.account.resetPassword(token, value) : this.account.forgotPassword(value.trim())).subscribe({
      next: () => this.done.set(token ? 'yes' : value.trim()),
      error: (err) => {
        this.busy.set(false);
        this.refused.set(err.status === 401);
        this.error.set(err.status === 401 ? 'This link no longer works.' : problem(err, 'That did not work. Check your connection and try again.'));
      },
    });
  }
}
