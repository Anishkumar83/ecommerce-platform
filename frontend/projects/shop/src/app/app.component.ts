import { afterNextRender, Component, computed, effect, ElementRef, inject, Injector, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationSkipped, NavigationStart, Router, RouterLink, RouterOutlet } from '@angular/router';
import { catchError, filter, map, of } from 'rxjs';
import { IconComponent } from '../../../../src/app/shared/components/icon/icon.component';
import { AccountService } from './core/account.service';
import { BRAND } from './core/brand';
import { CartService } from './core/cart.service';
import { pathTo } from './core/filters';
import { Category, Product } from './core/models';
import { MotionService } from './core/motion.service';
import { Panels } from './core/panels';
import { SavedService } from './core/saved.service';
import { ShopService } from './core/shop.service';
import { AislePanelComponent } from './parts/aisle-panel.component';
import { BagDrawerComponent } from './parts/bag-drawer.component';
import { MenuComponent } from './parts/menu.component';
import { SearchPanelComponent } from './parts/search-panel.component';

@Component({
  selector: 'shop-root',
  imports: [RouterLink, RouterOutlet, AislePanelComponent, BagDrawerComponent, IconComponent, MenuComponent, SearchPanelComponent],
  host: { '(document:pointerdown)': 'pressed($event)' },
  template: `
    <a class="skip" href="#main" (click)="skip($event)">Skip to content</a>
    @if (travelling()) { <div class="progress" aria-hidden="true"></div> }
    <header (pointerleave)="hide()" (focusout)="left($event)" (keydown.escape)="hide(true)">
      <div class="wrap bar">
        <button type="button" class="menu" aria-label="Categories" (click)="panels.open.set('menu')"><app-icon name="menu" [size]="20" /></button>
        <a routerLink="/" class="mark" [attr.aria-label]="brand + ', home'">{{ brand }}</a>
        <nav class="aisles" aria-label="Categories">
          <a routerLink="/search" [class.here]="place() === 'all'" (pointerenter)="hide()">Everything</a>
          @for (c of categories(); track c.referenceId) {
            <span class="aisle">
              <a routerLink="/search" [queryParams]="{ category: c.referenceId }" [class.here]="place() === c.referenceId" (pointerenter)="point($event, c)">{{ c.name }}</a>
              @if (c.children.length) {
                <button type="button" [attr.aria-label]="'More in ' + c.name" [attr.aria-expanded]="peek()?.category === c" (click)="unfold(c)"><app-icon name="chevron-down" [size]="16" /></button>
              }
            </span>
          }
        </nav>
        <button type="button" class="seek" aria-label="Search" (click)="panels.open.set('search')"><app-icon name="search" [size]="17" /><span>Search</span></button>
        <nav class="mine" aria-label="Your account">
          <div class="profile" (focusout)="leftProfile($event)" (keydown.escape)="closeProfile()">
            <button type="button" id="profile-button" [class.in]="account.signedIn()" [attr.aria-label]="account.signedIn() ? 'Profile, ' + account.email() : 'Profile'" [attr.aria-expanded]="profile()" aria-controls="profile-menu" (click)="profile.set(!profile())">
              @if (account.signedIn()) { <i aria-hidden="true">{{ account.initial() }}</i> } @else { <app-icon name="user" [size]="19" /> }<span>Profile</span>
            </button>
            @if (profile()) {
              <div class="card" id="profile-menu" animate.leave="closing">
                @if (account.signedIn()) {
                  <p>Signed in as<b>{{ account.email() }}</b></p>
                  <a routerLink="/profile" (click)="profile.set(false)"><app-icon name="user" [size]="17" />Your profile</a>
                  <a routerLink="/orders" (click)="profile.set(false)"><app-icon name="package" [size]="17" />Your orders</a>
                  <a routerLink="/saved" (click)="profile.set(false)"><app-icon name="heart" [size]="17" />Saved</a>
                  <button type="button" class="out" (click)="profile.set(false); signOut()"><app-icon name="logout" [size]="17" />Sign out</button>
                } @else {
                  <p>Sign in to follow your orders and send things back.</p>
                  <a class="btn btn-primary" routerLink="/sign-in" [queryParams]="{ next: '/profile' }" (click)="profile.set(false)">Sign in or create an account</a>
                }
              </div>
            }
          </div>
          <a routerLink="/saved" [attr.aria-label]="'Saved, ' + saved.count()"><app-icon name="heart" [size]="19" />@for (n of saved.count() ? [saved.count()] : []; track n) { <b class="soft">{{ n }}</b> }</a>
          <button type="button" id="bag-button" [attr.aria-label]="'Bag, ' + cart.count() + (cart.count() === 1 ? ' item' : ' items')" (click)="panels.open.set('bag')">
            @for (n of [cart.count()]; track n) { <app-icon [class.nod]="n" name="bag" [size]="19" />@if (n) { <b>{{ n }}</b> } }
          </button>
        </nav>
      </div>
      @if (peek(); as p) {
        <div class="peek" animate.leave="closing" (pointerenter)="stay()">
          <div class="wrap">
            @for (one of [p]; track one.category.referenceId) { <shop-aisle-panel [category]="one.category" [products]="one.products" /> }
          </div>
        </div>
      }
    </header>
    <main id="main" tabindex="-1"><div [class.wrap]="!home()"><router-outlet /></div></main>
    <footer>
      <div class="wrap">
        <div><span class="mark">{{ brand }}</span><p>You pay when it arrives. If it does not fit, send it back within 30 days.</p></div>
        <nav aria-label="More">
          <div class="many">@for (c of categories(); track c.referenceId) { <a routerLink="/search" [queryParams]="{ category: c.referenceId }">{{ c.name }}</a> }</div>
          <div><a routerLink="/profile">Your profile</a><a routerLink="/orders">Your orders</a><a routerLink="/saved">Saved</a><a routerLink="/cart">Your bag</a>@if (account.signedIn()) { <button type="button" (click)="signOut()">Sign out</button> }</div>
        </nav>
      </div>
    </footer>

    <dialog #bag class="drawer" aria-labelledby="bag-title" (close)="closed('bag')" (click)="outside($event)">
      @if (panels.open() === 'bag') {
        <div class="head"><h2 id="bag-title">Your bag</h2><button type="button" class="round" aria-label="Close" (click)="bag.close()"><app-icon name="x" [size]="20" /></button></div>
        <shop-bag-drawer />
      }
    </dialog>
    <dialog #menu class="full" aria-label="Categories" (close)="closed('menu')">
      @if (panels.open() === 'menu') {
        <div class="head"><span class="mark" aria-hidden="true">{{ brand }}</span><button type="button" class="round" aria-label="Close" (click)="menu.close()"><app-icon name="x" [size]="20" /></button></div>
        <shop-menu [categories]="categories()" />
      }
    </dialog>
    <dialog #search class="sheet" aria-label="Search" (close)="closed('search')" (click)="outside($event)">
      @if (panels.open() === 'search') {
        <button type="button" class="round close" aria-label="Close" (click)="search.close()"><app-icon name="x" [size]="20" /></button>
        <shop-search-panel />
      }
    </dialog>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; min-height: 100vh; }
    main { flex: 1; outline: none; }
    .skip { position: absolute; left: -999px; }
    .skip:focus { left: var(--space-4); top: var(--space-4); z-index: 20; padding: var(--space-3); background: var(--bg-surface); }
    .progress { position: fixed; inset: 0 0 auto; z-index: 30; height: 2px; background: var(--color-primary); transform-origin: left; animation: load 8s cubic-bezier(0, 0.9, 0.2, 1) 120ms backwards; }
    @keyframes load { from { transform: scaleX(0); } to { transform: scaleX(0.95); } }

    /* One row: name, categories, search, your things. */
    header { position: sticky; top: 0; z-index: 10; view-transition-name: site-header; border-bottom: 1px solid var(--border-subtle); background: var(--bg-surface); }
    .bar { display: flex; align-items: center; gap: var(--space-5); height: var(--header); }
    .mark { flex: none; color: var(--color-primary); font: 500 1.5rem/1 var(--font-display); letter-spacing: 0.01em; }
    .bar button { padding: 0; border: 0; background: none; color: var(--text-primary); font: inherit; cursor: pointer; }
    .aisles { flex: 1; min-width: 0; align-self: stretch; display: flex; justify-content: safe center; gap: clamp(12px, 1.4vw, 22px); overflow-x: auto; scrollbar-width: none; }
    .aisle { position: relative; flex: none; display: grid; }
    /* The way into the panel for people who use the keyboard. The pointer opens it anyway. */
    .aisle button { position: absolute; inset: 14px -22px 14px auto; width: 22px; display: grid; place-items: center; background: var(--bg-surface); color: var(--color-primary); opacity: 0; pointer-events: none; }
    .aisle button:focus-visible { opacity: 1; }
    .aisles a { position: relative; flex: none; display: grid; place-items: center; color: var(--text-secondary); font-size: var(--font-size-sm); transition: color 200ms; }
    .aisles a::after { content: ''; position: absolute; inset: auto 0 0; height: 2px; background: var(--color-primary); transform: scaleX(0); transform-origin: right; transition: transform 320ms var(--swift); }
    .aisles a:hover, .aisles a.here { color: var(--color-primary); }
    .aisles a:hover::after, .aisles a.here::after { transform: none; transform-origin: left; }
    .bar .seek { flex: none; display: flex; align-items: center; gap: var(--space-2); width: 150px; height: 34px; padding-inline: 10px; background: var(--bg-inset); color: var(--text-muted); font-size: var(--font-size-sm); transition: background 200ms, color 200ms; }
    .bar .seek:hover { background: var(--bg-surface-active); color: var(--color-primary); }
    .bar .menu { display: none; }
    .mine { flex: none; display: flex; }
    .mine > :not(.profile) { position: relative; display: grid; place-items: center; width: 38px; height: 40px; color: var(--text-primary); transition: color 200ms; }
    .mine > :hover:not(.profile) { color: var(--color-primary); }
    .profile { position: relative; }
    #profile-button { display: flex; align-items: center; gap: 6px; height: 40px; padding-inline: 8px; font-size: var(--font-size-sm); transition: color 200ms; } #profile-button:hover, #profile-button[aria-expanded='true'] { color: var(--color-primary); }
    .profile i { display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: var(--color-primary); color: var(--on-primary); font-size: 0.75rem; font-style: normal; font-weight: 600; }
    .card { position: absolute; top: calc(100% + 6px); right: 0; z-index: 3; display: grid; width: 250px; padding: var(--space-2); border: 1px solid var(--border-default); background: var(--bg-surface); box-shadow: var(--shadow-xl); transform-origin: 100% 0; animation: open 220ms var(--swift); } .card.closing { animation: open 140ms ease-in reverse forwards; }
    @keyframes open { from { opacity: 0; transform: translateY(-8px) scale(0.97); } }
    .card p { padding: var(--space-2) var(--space-3) var(--space-3); color: var(--text-muted); font-size: var(--font-size-sm); } .card p b { display: block; overflow-wrap: anywhere; color: var(--text-primary); font-weight: 600; }
    .card > a:not(.btn), .card .out { display: flex; align-items: center; gap: var(--space-3); min-height: 38px; padding-inline: var(--space-3); color: var(--text-primary); text-align: left; transition: background 180ms, color 180ms; } .card > a:not(.btn):hover, .card .out:hover { background: var(--bg-surface-active); color: var(--color-primary); }
    .card .out { margin-top: var(--space-1); border-top: 1px solid var(--border-subtle); } .card .btn { height: 40px; margin: 0 var(--space-2) var(--space-2); } .card .btn, .card .btn:hover { color: var(--on-primary); }
    .mine > * > b { position: absolute; top: 2px; right: 1px; min-width: 16px; padding: 0 4px; border-radius: 8px; background: var(--color-primary); color: var(--on-primary); font-size: 0.6875rem; line-height: 16px; text-align: center; animation: pop 420ms var(--swift); }
    .mine > * > b.soft { background: var(--powder); color: var(--on-powder); }
    .nod { transform-origin: 50% 0; animation: nod 620ms var(--swift); }
    @keyframes pop { from { scale: 0; } 60% { scale: 1.3; } }
    @keyframes nod { 25% { rotate: -16deg; } 55% { rotate: 11deg; } 80% { rotate: -5deg; } }

    .peek { position: absolute; inset: 100% 0 auto; border-bottom: 1px solid var(--border-default); background: var(--bg-surface); box-shadow: 0 30px 40px -30px rgba(42, 7, 22, 0.3); animation: unroll 340ms var(--swift); }
    .peek.closing { animation: unroll 180ms ease-in reverse forwards; }
    .peek .wrap { padding-block: var(--space-5); }
    @keyframes unroll { from { clip-path: inset(0 0 100%); } to { clip-path: inset(0 0 -60px); } }

    footer { background: var(--wine); color: var(--wine-text); font-size: var(--font-size-sm); }
    footer .wrap { display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--space-8) var(--space-16); padding-block: var(--space-10); }
    footer .mark { color: #fff; } footer p { max-width: 36ch; margin-top: var(--space-3); color: inherit; }
    footer nav { display: flex; gap: var(--space-12); }
    footer nav div { display: grid; align-content: start; gap: 2px var(--space-10); } footer .many { grid-template-columns: auto auto; }
    footer button { padding: 0; border: 0; background: none; font: inherit; text-align: left; cursor: pointer; }
    footer a, footer button { padding-block: 4px; color: var(--wine-text); transition: color 200ms; }
    footer a:hover, footer button:hover { color: #fff; }
    footer :focus-visible { outline-color: var(--powder); }

    .close { position: absolute; top: var(--space-3); right: var(--space-4); z-index: 1; }

    @media (max-width: 1320px) { .bar .seek { width: 38px; padding: 0; justify-content: center; background: none; color: var(--text-primary); } .seek span, #profile-button span { display: none; } }
    @media (max-width: 1180px) {
      .bar { gap: 0; } .bar .menu { display: grid; place-items: center; width: 40px; height: 44px; margin-left: -10px; } .bar .mark { margin-inline: var(--space-1) auto; }
      .aisles, .peek { display: none; } .bar .seek, .mine > :not(.profile) { width: 42px; height: 44px; } #profile-button { height: 44px; } .card > a:not(.btn), .card .out { min-height: 44px; }
    }
    @media (max-width: 480px) { .card { position: fixed; top: calc(var(--header) + 4px); right: var(--space-3); } footer nav { gap: var(--space-8); } footer a, footer button { padding-block: 8px; } }
  `],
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
  private readonly menu = viewChild.required<ElementRef<HTMLDialogElement>>('menu');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  readonly travelling = signal(false);
  readonly profile = signal(false);
  readonly peek = signal<{ category: Category; products: Product[] } | null>(null);
  private wanted: Category | null = null;
  private pause?: ReturnType<typeof setTimeout>;

  private readonly url = toSignal(
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), map(() => this.router.parseUrl(this.router.url))),
    { initialValue: null },
  );
  private readonly path = computed(() => this.url()?.root.children['primary']?.segments[0]?.path ?? '');
  readonly home = computed(() => !!this.url() && !this.path());
  readonly place = computed(() => {
    const params = this.url()?.queryParams;
    if (this.path() !== 'search' || params?.['q']) return '';
    return params?.['category'] ? pathTo(this.categories(), params['category'])[0]?.referenceId : 'all';
  });

  constructor() {
    const dark = window.matchMedia?.('(prefers-color-scheme: dark)');
    const apply = () => (dark?.matches ? document.documentElement.setAttribute('data-theme', 'dark') : document.documentElement.removeAttribute('data-theme'));
    apply();
    dark?.addEventListener('change', apply);
    inject(MotionService).ripples();

    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart) this.travelling.set(true);
      // Skipped means the link leads to the page that is open already.
      if (event instanceof NavigationStart || event instanceof NavigationSkipped) {
        this.panels.open.set(null);
        this.hide();
      }
      if (event instanceof NavigationEnd || event instanceof NavigationCancel || event instanceof NavigationError) {
        this.travelling.set(false);
        this.raiseCurtain();
      }
    });
    effect(() => {
      const open = this.panels.open();
      for (const [name, dialog] of [['bag', this.bag()], ['search', this.search()], ['menu', this.menu()]] as const) {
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

  /** With a panel open, the pointer has to rest on another category: on its way into the panel it crosses a few. */
  point(event: PointerEvent, category: Category): void {
    if (event.pointerType !== 'mouse') return;
    clearTimeout(this.pause);
    if (this.peek()?.category === category) return;
    this.pause = setTimeout(() => this.show(category), this.peek() ? 160 : 60);
  }

  show(category: Category, then?: () => void): void {
    this.wanted = category;
    const open = (products: Product[]) => {
      if (this.wanted !== category) return;
      this.peek.set({ category, products });
      if (then) afterNextRender(then, { injector: this.injector });
    };
    this.shop.taste(category.referenceId).subscribe({
      next: open,
      error: () => category.children.length && open([]), // Without subcategories there is nothing to show, but the link still works.
    });
  }

  /** The pointer has arrived in the panel, so the categories it crossed do not matter. */
  stay(): void {
    clearTimeout(this.pause);
  }

  hide(goBack = false): void {
    clearTimeout(this.pause);
    this.wanted = null;
    if (goBack && this.peek()) this.host.nativeElement.querySelector<HTMLElement>('.aisle [aria-expanded="true"]')?.focus();
    this.peek.set(null);
  }

  /** Opened from the keyboard, so the keyboard goes along into the panel. */
  unfold(category: Category): void {
    if (this.peek()?.category === category) return this.hide();
    this.show(category, () => this.host.nativeElement.querySelector<HTMLElement>('.peek a')?.focus());
  }

  left(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (to && !(event.currentTarget as Element).contains(to)) this.hide();
  }

  /** Back to the button, so the keyboard does not lose its place. */
  closeProfile(): void {
    if (!this.profile()) return;
    this.profile.set(false);
    document.getElementById('profile-button')?.focus();
  }

  leftProfile(event: FocusEvent): void {
    const to = event.relatedTarget as Node | null;
    if (to && !(event.currentTarget as Element).contains(to)) this.profile.set(false);
  }

  /** A press anywhere else closes the menu. */
  pressed(event: Event): void {
    if (this.profile() && !(event.target as Element).closest('.profile')) this.profile.set(false);
  }

  closed(panel: 'bag' | 'search' | 'menu'): void {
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
