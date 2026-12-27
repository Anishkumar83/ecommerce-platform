import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AccountService } from '../core/account.service';
import { CartService } from '../core/cart.service';
import { countryName } from '../core/countries';
import { Order, problem, STATUS_WORDS } from '../core/models';
import { SavedService } from '../core/saved.service';
import { ShopService } from '../core/shop.service';
import { PictureComponent } from '../parts/product-picture.component';

/** The customer's own corner: who they are, what is on its way, and how to get in and out. */
@Component({
  selector: 'shop-profile',
  imports: [CurrencyPipe, DatePipe, RouterLink, PictureComponent],
  template: `
    <div class="page">
      <header>
        <span class="face" aria-hidden="true">{{ account.initial() }}</span>
        <div><h1>Your profile</h1><p>{{ account.email() }}</p></div>
        <button type="button" class="btn btn-secondary" (click)="signOut()">Sign out</button>
      </header>
      <div class="two-col">
        <section aria-labelledby="recent">
          <div class="section-head"><h2 id="recent">Latest orders</h2>@if (orders()?.length) { <a class="link" routerLink="/orders">See all {{ total() }}</a> }</div>
          @if (failed()) {
            <p>Your orders did not load. <button type="button" class="link" (click)="load()">Try again</button></p>
          } @else if (orders(); as all) {
            <ul class="lines">
              @for (o of all; track o.referenceId) {
                <li>
                  <shop-picture [image]="o.lines[0].imageReferenceId" />
                  <div>
                    <a [routerLink]="['/orders', o.referenceId]">{{ words[o.statusCode] }}</a>
                    <span>{{ o.lines[0].productName }}{{ o.lines.length > 1 ? ' and ' + (o.lines.length - 1) + ' more' : '' }}</span>
                    <small>Ordered {{ o.createdAt | date: 'd MMMM y' }}</small>
                  </div>
                  <span class="price">{{ o.totalAmount | currency: o.currencyCode }}</span>
                </li>
              } @empty { <li class="none"><p>You have not ordered anything yet. <a routerLink="/search">Start shopping</a></p></li> }
            </ul>
          } @else {
            <div class="skeleton-box" aria-busy="true"></div>
          }
        </section>
        <aside>
          <nav aria-label="Yours"><a routerLink="/saved"><b>{{ saved.count() }}</b>Saved</a><a routerLink="/cart"><b>{{ cart.count() }}</b>In your bag</a></nav>
          @if (address(); as a) {
            <section aria-labelledby="where">
              <h2 id="where">Last delivery address</h2>
              <address>{{ a.recipientName }}<br />{{ a.line1 }}<br />@if (a.line2) { {{ a.line2 }}<br /> }{{ a.postalCode }} {{ a.city }}@if (a.state) {, {{ a.state }}}<br />{{ country(a.countryCode) }}<br />{{ a.phone }}</address>
              <small>Checkout fills this in for you. You can change it there.</small>
            </section>
          }
          <section aria-labelledby="secret">
            <h2 id="secret">Password</h2>
            <div aria-live="polite">
              @if (sent()) { <p>Check your email. The link to choose a new password works for 15 minutes.</p> }
              @if (error()) { <p class="gone">{{ error() }}</p> }
            </div>
            @if (!sent()) { <p>We email you a link to choose a new one.</p><button type="button" class="btn btn-secondary" [disabled]="busy()" (click)="newPassword()">Change password</button> }
          </section>
        </aside>
      </div>
    </div>
  `,
  styles: [`
    header { display: flex; align-items: center; gap: var(--space-4); padding-bottom: var(--space-5); border-bottom: 1px solid var(--border-default); } header > div { flex: 1; min-width: 0; } header p { overflow-wrap: anywhere; color: var(--text-muted); }
    .face { flex: none; display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; background: var(--powder); color: var(--on-powder); font: 400 1.5rem/1 var(--font-display); }
    li { position: relative; display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; align-items: center; gap: var(--space-4); padding-block: var(--space-3); border-top: 1px solid var(--border-subtle); } li.none { display: block; }
    li div { display: grid; } li div a { color: var(--text-primary); font-weight: 600; } li div a::after { content: ''; position: absolute; inset: 0; } li:hover div a { color: var(--color-primary); } small { color: var(--text-muted); font-size: var(--font-size-sm); }
    .skeleton-box { height: 240px; }
    aside { display: grid; gap: var(--space-5); } aside section { display: grid; justify-items: start; gap: var(--space-2); padding-top: var(--space-4); border-top: 1px solid var(--border-default); } aside h2 { font: 600 var(--font-size-md) var(--font-family); letter-spacing: 0; } aside p { color: var(--text-secondary); } address { font-style: normal; line-height: 1.6; }
    nav { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-3); } nav a { display: grid; padding: var(--space-3) var(--space-4); background: var(--bg-inset); color: var(--text-secondary); transition: background 200ms; } nav a:hover { background: var(--bg-surface-active); color: var(--color-primary); } nav b { color: var(--text-primary); font: 400 1.5rem/1.2 var(--font-display); }
  `],
})
export class ProfilePage {
  private readonly shop = inject(ShopService);
  private readonly router = inject(Router);
  readonly account = inject(AccountService);
  readonly saved = inject(SavedService);
  readonly cart = inject(CartService);
  readonly words = STATUS_WORDS;
  readonly country = countryName;
  readonly orders = signal<Order[] | null>(null);
  readonly total = signal(0);
  readonly failed = signal(false);
  readonly address = computed(() => this.orders()?.[0]?.address);
  readonly busy = signal(false);
  readonly sent = signal(false);
  readonly error = signal('');

  constructor() {
    this.load();
  }

  load(): void {
    this.failed.set(false);
    this.shop.orders(0, 4).subscribe({
      next: (page) => {
        this.total.set(page.totalElements);
        this.orders.set(page.items);
      },
      error: () => this.failed.set(true),
    });
  }

  newPassword(): void {
    this.busy.set(true);
    this.error.set('');
    this.account.forgotPassword(this.account.email()).subscribe({
      next: () => this.sent.set(true),
      error: (err) => {
        this.busy.set(false);
        this.error.set(problem(err, 'The email could not be sent. Try again.'));
      },
    });
  }

  signOut(): void {
    this.account.signOut();
    void this.router.navigate(['/']);
  }
}
