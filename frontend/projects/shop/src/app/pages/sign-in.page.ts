import { Component, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AccountService } from '../core/account.service';
import { problem } from '../core/models';
import { ShopService } from '../core/shop.service';
import { PictureComponent } from '../parts/product-picture.component';

/** The rules identity-service applies. */
const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,100}$/;

@Component({
  selector: 'shop-sign-in',
  imports: [ReactiveFormsModule, PictureComponent],
  template: `
    <div class="door">
      <div class="look" aria-hidden="true">@if (look(); as l) { <shop-picture [image]="l.imageReferences[0]" [eager]="true" /> }</div>
      <div class="page">
      <h1>{{ creating() ? 'Create your account' : 'Sign in' }}</h1>
      @if (next() === '/checkout') { <p>Your bag is waiting. You need an account so you can follow and cancel your order.</p> }
      <div class="segmented" role="group" aria-label="Do you have an account?">
        <button type="button" [attr.aria-pressed]="!creating()" (click)="switchTo(false)">I have an account</button>
        <button type="button" [attr.aria-pressed]="creating()" (click)="switchTo(true)">I am new here</button>
      </div>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <div class="form-group">
          <label class="form-label" for="email">Email</label>
          <input class="form-control" id="email" [type]="creating() ? 'email' : 'text'" formControlName="email" autocomplete="username" [class.is-invalid]="wrong('email')" [attr.aria-invalid]="wrong('email')" aria-describedby="email-error" />
          @if (wrong('email')) { <span class="form-error" id="email-error">Enter your email address</span> }
        </div>
        <div class="form-group">
          <label class="form-label" for="password">Password</label>
          <input class="form-control" id="password" type="password" formControlName="password" [attr.autocomplete]="creating() ? 'new-password' : 'current-password'" [class.is-invalid]="weak()" [attr.aria-invalid]="weak()" aria-describedby="password-help" />
          <span id="password-help" [class]="weak() ? 'form-error' : 'form-hint'">
            @if (creating()) { At least 8 characters, with a capital letter, a small letter, a number and a symbol. } @else if (weak()) { Enter your password }
          </span>
        </div>
        @if (error()) { <div class="notice notice-danger" role="alert">{{ error() }}</div> }
        <button type="submit" class="btn btn-primary btn-lg" [disabled]="busy()">{{ creating() ? 'Create account' : 'Sign in' }}</button>
      </form>
      </div>
    </div>
  `,
  styles: [
    `
      .door { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--space-16); align-items: center; padding-block: var(--space-8) var(--space-16); }
      .look { height: min(720px, 76vh); background: var(--bg-inset); } .look shop-picture { height: 100%; aspect-ratio: auto; animation: open 1000ms var(--drape); }
      @keyframes open { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
      .page { width: 100%; max-width: 440px; gap: var(--space-6); padding: 0; }
      form { display: flex; flex-direction: column; gap: var(--space-5); }
      .segmented button { flex: 1; min-height: 50px; font-size: 1rem; }
      @media (max-width: 860px) { .door { grid-template-columns: minmax(0, 1fr); } .look { display: none; } .page { max-width: none; } }
    `,
  ],
})
export class SignInPage {
  private readonly account = inject(AccountService);
  private readonly router = inject(Router);
  readonly next = input<string>();
  readonly new = input<string>();

  /** The newest arrival keeps the form company. */
  readonly look = toSignal(inject(ShopService).newest().pipe(map((all) => all.find((p) => p.imageReferences.length)), catchError(() => of(undefined))));
  readonly creating = signal(false);
  readonly busy = signal(false);
  readonly error = signal('');
  private readonly tried = signal(false);
  readonly form = inject(FormBuilder).nonNullable.group({ email: ['', [Validators.required, Validators.maxLength(150)]], password: ['', Validators.required] });

  constructor() {
    effect(() => this.creating.set(!!this.new()));
  }

  switchTo(creating: boolean): void {
    this.creating.set(creating);
    this.tried.set(false);
    this.error.set('');
  }

  wrong(_field: 'email'): boolean {
    const email = this.form.controls.email;
    return this.tried() && (email.invalid || (this.creating() && !/^\S+@\S+\.\S+$/.test(email.value.trim())));
  }

  weak(): boolean {
    const password = this.form.controls.password.value;
    return this.tried() && (this.creating() ? !STRONG.test(password) : !password);
  }

  submit(): void {
    if (this.busy()) return;
    this.tried.set(true);
    this.error.set('');
    if (this.wrong('email') || this.weak()) return;
    const { email, password } = this.form.getRawValue();
    const creating = this.creating();
    this.busy.set(true);
    (creating ? this.account.register(email.trim(), password) : this.account.signIn(email.trim(), password)).subscribe({
      next: () => {
        // Only addresses inside the shop, so a link cannot send somebody elsewhere after signing in.
        const next = this.next();
        void this.router.navigateByUrl(next?.startsWith('/') && !next.startsWith('//') ? next : '/', { replaceUrl: true });
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(
          creating && err.status === 409 ? 'There is already an account with this email. Sign in instead.'
            : !creating && err.status === 401 ? 'The email or password is not right.'
            : problem(err, 'That did not work. Check your connection and try again.'),
        );
      },
    });
  }
}
