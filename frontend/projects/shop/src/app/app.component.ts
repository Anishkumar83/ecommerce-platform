import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router, RouterLink, RouterOutlet } from '@angular/router';
import { catchError, filter, map, of } from 'rxjs';
import { IconComponent } from '../../../../src/app/shared/components/icon/icon.component';
import { AccountService } from './core/account.service';
import { BRAND } from './core/brand';
import { CartService } from './core/cart.service';
import { Product } from './core/models';
import { MotionService } from './core/motion.service';
import { Panels } from './core/panels';
import { SavedService } from './core/saved.service';
import { ShopService } from './core/shop.service';
import { BagDrawerComponent } from './parts/bag-drawer.component';
import { PictureComponent } from './parts/product-picture.component';
import { SearchPanelComponent } from './parts/search-panel.component';

@Component({
  selector: 'shop-root',
  imports: [RouterLink, RouterOutlet, BagDrawerComponent, IconComponent, PictureComponent, SearchPanelComponent],
  host: { '(window:scroll)': 'scrolled()' },
  template: `
    <a class="skip" href="#main" (click)="skip($event)">Skip to content</a>
    @if (travelling()) { <div class="progress" aria-hidden="true"></div> }
    <header [class.tucked]="tucked()" (pointerleave)="peek.set(null)">
      <div class="wrap bar">
        <button type="button" class="seek" (click)="panels.open.set('search')"><app-icon name="search" [size]="21" /><span>Search</span></button>
        <a routerLink="/" class="mark" [attr.aria-label]="brand + ', home'">{{ brand }}</a>
        <nav aria-label="Your account">
          @if (account.signedIn()) {
            <a routerLink="/orders" aria-label="Your orders"><app-icon name="package" [size]="21" /></a>
            <button type="button" class="wide-only" aria-label="Sign out" (click)="signOut()"><app-icon name="logout" [size]="21" /></button>
          } @else {
            <a routerLink="/sign-in" aria-label="Sign in"><app-icon name="user" [size]="21" /></a>
          }
          <a routerLink="/saved" [attr.aria-label]="'Saved, ' + saved.count()"><app-icon name="heart" [size]="21" />@for (n of saved.count() ? [saved.count()] : []; track n) { <b class="soft">{{ n }}</b> }</a>
          <button type="button" id="bag-button" [attr.aria-label]="'Bag, ' + cart.count() + (cart.count() === 1 ? ' item' : ' items')" (click)="panels.open.set('bag')">
            @for (n of [cart.count()]; track n) { <app-icon [class.nod]="n" name="bag" [size]="22" />@if (n) { <b>{{ n }}</b> } }
          </button>
        </nav>
      </div>
      <nav class="wrap aisles" aria-label="Categories">
        <a routerLink="/search" [class.here]="place() === 'all'" (pointerenter)="peek.set(null)">Everything</a>
        @for (c of categories(); track c.referenceId) {
          <a routerLink="/search" [queryParams]="{ category: c.referenceId }" [class.here]="place() === c.referenceId" (pointerenter)="show($event, c.referenceId)">{{ c.name }}</a>
        }
      </nav>
      @if (peek(); as p) {
        <div class="peek" animate.leave="closing">
          <div class="wrap">
            @for (item of p.products; track item.referenceId) {
              <a [style.--i]="$index" [routerLink]="['/product', item.referenceId]" tabindex="-1"><shop-picture [image]="item.imageReferences[0]" [eager]="true" /><span>{{ item.name }}</span></a>
            }
          </div>
        </div>
      }
    </header>
    <main id="main" tabindex="-1"><div [class.wrap]="!home()"><router-outlet /></div></main>
    <footer>
      <div class="wrap">
        <p class="promise">You pay when it arrives. Until the seller has packed it, you can cancel it yourself.</p>
        <nav aria-label="More">
          <div>@for (c of categories(); track c.referenceId) { <a routerLink="/search" [queryParams]="{ category: c.referenceId }">{{ c.name }}</a> }</div>
          <div><a routerLink="/orders">Your orders</a><a routerLink="/saved">Saved</a><a routerLink="/cart">Your bag</a>@if (account.signedIn()) { <button type="button" (click)="signOut()">Sign out</button> }</div>
        </nav>
        <span class="giant" aria-hidden="true">{{ brand }}</span>
      </div>
    </footer>

    <dialog #bag class="drawer" aria-labelledby="bag-title" (close)="closed('bag')" (click)="outside($event)">
      @if (panels.open() === 'bag') {
        <div class="head"><h2 id="bag-title">Your bag</h2><button type="button" class="round" aria-label="Close" (click)="bag.close()"><app-icon name="x" [size]="20" /></button></div>
        <shop-bag-drawer />
      }
    </dialog>
    <dialog #search class="sheet" aria-label="Search" (close)="closed('search')" (click)="outside($event)">
      @if (panels.open() === 'search') {
        <button type="button" class="round close" aria-label="Close" (click)="search.close()"><app-icon name="x" [size]="20" /></button>
        <shop-search-panel />
      }
    </dialog>
  `,
  styles: [
    `
      :host { display: flex; flex-direction: column; min-height: 100vh; }
      main { flex: 1; outline: none; }
      .skip { position: absolute; left: -999px; }
      .skip:focus { left: var(--space-4); top: var(--space-4); z-index: 20; padding: var(--space-3); background: var(--bg-surface); }
      .progress { position: fixed; inset: 0 0 auto; z-index: 30; height: 3px; background: var(--color-primary); transform-origin: left; animation: load 8s cubic-bezier(0, 0.9, 0.2, 1) 120ms backwards; }
      @keyframes load { from { transform: scaleX(0); } to { transform: scaleX(0.95); } }

      header { position: sticky; top: 0; z-index: 10; view-transition-name: site-header; border-bottom: 1px solid var(--border-subtle); background: var(--bg-surface); transition: transform 420ms var(--swift); }
      header.tucked { transform: translateY(-46px); }
      header.tucked .bar { transform: translateY(46px); }
      .bar { position: relative; z-index: 2; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; height: 76px; background: var(--bg-surface); transition: transform 420ms var(--swift); }
      .mark { color: var(--color-primary); font: 500 2.1rem/1 var(--font-display); letter-spacing: 0.01em; transition: letter-spacing 500ms var(--swift); }
      .mark:hover { letter-spacing: 0.07em; }
      .bar nav { justify-self: end; display: flex; gap: var(--space-1); }
      .bar nav > *, .seek { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2); min-width: 46px; height: 46px; padding: 0; border: 0; background: none; color: var(--text-primary); font: inherit; cursor: pointer; transition: color 200ms, transform 260ms var(--swift); }
      .bar nav > *:hover, .seek:hover { color: var(--color-primary); transform: translateY(-2px); }
      .seek { justify-self: start; justify-content: flex-start; }
      .bar b { position: absolute; top: 3px; right: 1px; min-width: 19px; padding: 0 5px; border-radius: 10px; background: var(--color-primary); color: var(--on-primary); font-size: 0.72rem; line-height: 19px; text-align: center; animation: pop 420ms var(--swift); }
      .bar b.soft { background: var(--powder); color: var(--on-powder); }
      .nod { transform-origin: 50% 0; animation: nod 620ms var(--swift); }
      @keyframes pop { from { scale: 0; } 60% { scale: 1.3; } }
      @keyframes nod { 25% { rotate: -16deg; } 55% { rotate: 11deg; } 80% { rotate: -5deg; } }

      .aisles { position: relative; z-index: 1; display: flex; justify-content: safe center; gap: var(--space-8); height: 46px; overflow-x: auto; scrollbar-width: none; }
      .aisles a { position: relative; flex: none; display: grid; place-items: center; color: var(--text-secondary); font-size: var(--font-size-md); transition: color 200ms; }
      .aisles a::after { content: ''; position: absolute; inset: auto 0 6px; height: 2px; background: var(--color-primary); transform: scaleX(0); transform-origin: right; transition: transform 380ms var(--swift); }
      .aisles a:hover, .aisles a.here { color: var(--color-primary); }
      .aisles a:hover::after, .aisles a.here::after { transform: none; transform-origin: left; }

      .peek { position: absolute; inset: 100% 0 auto; border-bottom: 1px solid var(--border-default); background: var(--bg-surface); box-shadow: 0 40px 50px -30px rgba(42, 7, 22, 0.3); animation: unroll 420ms var(--swift); }
      .peek.closing { animation: unroll 200ms ease-in reverse forwards; }
      .peek .wrap { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--space-4); padding-block: var(--space-6); }
      .peek a { color: var(--text-primary); line-height: 1.3; animation: up 460ms calc(var(--i) * 40ms) var(--swift) backwards; }
      .peek span { display: block; margin-top: var(--space-2); }
      .peek a:hover span { text-decoration: underline; text-underline-offset: 4px; }
      @keyframes unroll { from { clip-path: inset(0 0 100%); } to { clip-path: inset(0 0 -60px); } }
      @keyframes up { from { opacity: 0; transform: translateY(22px); } }

      footer { overflow: hidden; background: var(--wine); color: var(--wine-text); }
      footer .wrap { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: var(--space-10) var(--space-16); padding-top: var(--space-16); }
      .promise { max-width: 24ch; color: #fff; font: 400 clamp(1.5rem, 1.1rem + 1.2vw, 2.2rem)/1.2 var(--font-display); }
      footer nav { display: flex; gap: var(--space-16); }
      footer nav div { display: grid; align-content: start; gap: var(--space-2); }
      footer button { padding: 0; border: 0; background: none; font: inherit; text-align: left; cursor: pointer; }
      footer a, footer button { color: var(--wine-text); transition: color 200ms, translate 300ms var(--swift); }
      footer a:hover, footer button:hover { color: #fff; translate: 5px; }
      footer :focus-visible { outline-color: var(--powder); }
      .giant { grid-column: 1 / -1; margin-bottom: -0.13em; color: var(--wine-line); font: 400 min(25vw, 23rem)/1 var(--font-display); letter-spacing: -0.03em; text-align: center; }

      dialog { max-width: none; max-height: none; margin: 0; padding: 0; border: 0; background: var(--bg-surface); color: var(--text-primary); transition: transform 520ms var(--swift), display 520ms allow-discrete, overlay 520ms allow-discrete; }
      dialog::backdrop { background: rgba(42, 7, 22, 0.5); opacity: 0; transition: opacity 400ms, display 400ms allow-discrete, overlay 400ms allow-discrete; }
      dialog[open]::backdrop { opacity: 1; }
      dialog[open] { transform: none; }
      .drawer { inset: 0 0 0 auto; width: min(460px, 100vw); height: 100dvh; transform: translateX(100%); }
      .drawer[open] { display: flex; flex-direction: column; }
      .sheet { inset: 0 0 auto; width: 100%; transform: translateY(-100%); }
      @starting-style { .drawer[open] { transform: translateX(100%); } .sheet[open] { transform: translateY(-100%); } dialog[open]::backdrop { opacity: 0; } }
      .head { display: flex; align-items: center; justify-content: space-between; padding: var(--space-5) var(--space-6); border-bottom: 1px solid var(--border-subtle); }
      .close { position: absolute; top: var(--space-3); right: var(--space-4); z-index: 1; }

      @media (max-width: 760px) {
        .bar { height: 62px; padding-inline: var(--space-2) !important; }
        .bar nav { gap: 0; } .bar nav > * { min-width: 38px; }
        .wide-only { display: none !important; } .mark { font-size: 1.6rem; }
        .seek { padding-left: var(--space-2); } .seek span { display: none; }
        .aisles { justify-content: flex-start; gap: var(--space-6); }
        .peek { display: none; }
        footer .wrap { grid-template-columns: minmax(0, 1fr); }
      }
    `,
  ],
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly shop = inject(ShopService);
  readonly brand = BRAND;
  readonly account = inject(AccountService);
  readonly cart = inject(CartService);
  readonly saved = inject(SavedService);
  readonly panels = inject(Panels);
  readonly categories = toSignal(this.shop.categories.pipe(catchError(() => of([]))), { initialValue: [] });

  private readonly bag = viewChild.required<ElementRef<HTMLDialogElement>>('bag');
  private readonly search = viewChild.required<ElementRef<HTMLDialogElement>>('search');

  readonly travelling = signal(false);
  readonly tucked = signal(false);
  readonly peek = signal<{ category: string; products: Product[] } | null>(null);
  private wanted = '';
  private lastScroll = 0;

  private readonly url = toSignal(
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.parseUrl(this.router.url))),
    { initialValue: null },
  );
  private readonly path = computed(() => this.url()?.root.children['primary']?.segments[0]?.path ?? '');
  readonly home = computed(() => !!this.url() && !this.path());
  readonly place = computed(() => {
    const params = this.url()?.queryParams;
    return this.path() !== 'search' || params?.['q'] ? '' : (params?.['category'] ?? 'all');
  });

  constructor() {
    const dark = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = () => (dark?.matches ? document.documentElement.setAttribute('data-theme', 'dark') : document.documentElement.removeAttribute('data-theme'));
    apply();
    dark?.addEventListener('change', apply);
    inject(MotionService).ripples();

    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.travelling.set(true);
        this.panels.open.set(null);
        this.peek.set(null);
        this.wanted = '';
      }
      if (event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError) {
        this.travelling.set(false);
        this.raiseCurtain();
      }
    });
    effect(() => {
      const open = this.panels.open();
      for (const [name, dialog] of [['bag', this.bag()], ['search', this.search()]] as const) {
        const element = dialog.nativeElement;
        if (open === name && !element.open) element.showModal();
        if (open !== name && element.open) element.close();
      }
    });
  }

  /** The letters get a moment on the first visit. Later ones only wait for the page. */
  private raiseCurtain(): void {
    const curtain = document.getElementById('curtain');
    if (!curtain || curtain.classList.contains('up')) return;
    const known = sessionStorage.getItem('shop.opened');
    sessionStorage.setItem('shop.opened', '1');
    setTimeout(() => {
      curtain.classList.add('up');
      setTimeout(() => curtain.remove(), 1000);
    }, known ? 0 : Math.max(0, 1250 - performance.now()));
  }

  scrolled(): void {
    const y = window.scrollY;
    if (Math.abs(y - this.lastScroll) < 8) return;
    this.tucked.set(y > 220 && y > this.lastScroll);
    if (this.tucked()) this.peek.set(null);
    this.lastScroll = y;
  }

  show(event: PointerEvent, category: string): void {
    if (event.pointerType !== 'mouse') return;
    this.wanted = category;
    this.shop.taste(category).subscribe({
      next: (products) => this.wanted === category && this.peek.set({ category, products }),
      error: () => undefined, // The link itself still works.
    });
  }

  closed(panel: 'bag' | 'search'): void {
    if (this.panels.open() === panel) this.panels.open.set(null);
  }

  /** A click on the dark part around a panel closes it. */
  outside(event: MouseEvent): void {
    if (event.target === event.currentTarget) (event.currentTarget as HTMLDialogElement).close();
  }

  skip(event: Event): void {
    event.preventDefault();
    document.getElementById('main')?.focus();
  }

  signOut(): void {
    this.account.signOut();
    void this.router.navigate(['/']);
  }
}
