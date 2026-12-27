import { Component, effect, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AccountService } from '../core/account.service';
import { problem } from '../core/models';
import { ShopService } from '../core/shop.service';
import { PictureComponent } from '../parts/product-picture.component';

/** The rules identity-service applies. */
export const STRONG = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,100}$/;

@Component({
  selector: 'shop-sign-in',
  imports: [ReactiveFormsModule, RouterLink, PictureComponent],
  template: `
    <div class="door">
      <div class="look" aria-hidden="true">@if (look(); as l) { <shop-picture [image]="l.imageReferences[0]" [eager]="true" /> }</div>
      <div class="page">
      @if (sent()) {
        <h1>Check your email</h1>
        <p>We sent a six-digit code to <b>{{ sent() }}</b>. It works for 15 minutes. Look in the spam folder too.</p>
        <form (submit)="confirm($event, code.value)" novalidate>
          <div class="form-group">
            <label class="form-label" for="code">Code</label>
            <input #code class="form-control code" id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" [class.is-invalid]="!!error()" [attr.aria-invalid]="!!error()" (input)="typed($event, code.value)" />
          </div>
          @if (error()) { <div class="notice notice-danger" role="alert">{{ error() }}</div> }
          @if (again()) { <div class="notice notice-info" role="status">A new code is on its way. The old one no longer works.</div> }
          <button type="submit" class="btn btn-primary btn-lg" [disabled]="busy()">Finish creating my account</button>
        </form>
        <p class="more"><button type="button" class="link" [disabled]="busy()" (click)="resend()">Send a new code</button><button type="button" class="link" (click)="startOver()">Use another email</button></p>
      } @else {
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
        <button type="submit" class="btn btn-primary btn-lg" [disabled]="busy()">{{ creating() ? 'Continue' : 'Sign in' }}</button>
      </form>
      @if (!creating()) { <p class="more"><a class="link" routerLink="/forgot-password">Forgot your password?</a></p> }
      }
      </div>
    </div>
  `,
  styles: [
    `
      .door { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: var(--space-16); align-items: center; padding-block: var(--space-8) var(--space-16); }
      .look { height: min(720px, 76vh); background: var(--bg-inset); } .look shop-picture { height: 100%; aspect-ratio: auto; animation: open 1000ms var(--drape); }
      @keyframes open { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0); } }
      .page { width: 100%; max-width: 440px; gap: var(--space-6); padding: 0; }
      .code { width: 9.6em; font-size: 1.6rem; font-variant-numeric: tabular-nums; letter-spacing: 0.32em; }
      .more { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-6); }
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
  /** The address a code went to. */
  readonly sent = signal('');
  readonly again = signal(false);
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
    if (creating) {
      this.askForCode(email.trim(), password);
      return;
    }
    this.account.signIn(email.trim(), password).subscribe({
      next: () => this.goOn(),
      error: (err) => this.fail(err.status === 401 ? 'The email or password is not right.' : this.words(err)),
    });
  }

  private askForCode(email: string, password: string, again = false): void {
    this.account.register(email, password).subscribe({
      next: () => {
        this.busy.set(false);
        this.sent.set(email);
        this.again.set(again);
        setTimeout(() => document.getElementById('code')?.focus());
      },
      error: (err) => this.fail(this.words(err)),
    });
  }

  /** The sixth digit sends the code, so pasting it is enough. */
  typed(event: Event, code: string): void {
    this.error.set('');
    if (/^\d{6}$/.test(code)) this.confirm(event, code);
  }

  confirm(event: Event, code: string): void {
    event.preventDefault();
    if (this.busy()) return;
    if (!/^\d{6}$/.test(code.trim())) {
      this.error.set('Enter the six digits from the email.');
      return;
    }
    this.busy.set(true);
    this.again.set(false);
    this.error.set('');
    this.account.confirm(this.sent(), code.trim()).subscribe({ next: () => this.goOn(), error: (err) => this.fail(this.words(err)) });
  }

  resend(): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    this.askForCode(this.sent(), this.form.getRawValue().password, true);
  }

  startOver(): void {
    this.sent.set('');
    this.error.set('');
    this.tried.set(false);
  }

  private goOn(): void {
    // Only addresses inside the shop, so a link cannot send somebody elsewhere after signing in.
    const next = this.next();
    void this.router.navigateByUrl(next?.startsWith('/') && !next.startsWith('//') ? next : '/', { replaceUrl: true });
  }

  private words(err: unknown): string {
    return problem(err, 'That did not work. Check your connection and try again.');
  }

  private fail(message: string): void {
    this.busy.set(false);
    this.error.set(message);
  }
}
