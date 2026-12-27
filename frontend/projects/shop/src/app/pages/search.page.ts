import { formatCurrency, getCurrencySymbol } from '@angular/common';
import { afterNextRender, Component, computed, effect, ElementRef, inject, Injector, input, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { Change, Chip, optionChips, pathTo, readOptions, readPrice, SORTS } from '../core/filters';
import { Facets, Page, Product, Sort } from '../core/models';
import { MotionService } from '../core/motion.service';
import { ShopService } from '../core/shop.service';
import { AisleTilesComponent } from '../parts/aisle-tiles.component';
import { CrumbsComponent } from '../parts/crumbs.component';
import { FilterPanelComponent } from '../parts/filter-panel.component';
import { MessageComponent } from '../parts/message.component';
import { ProductCardComponent } from '../parts/product-card.component';

/** Everything on this page lives in the address, so it can be shared and the back button works. */
@Component({
  selector: 'shop-search',
  imports: [RouterLink, AisleTilesComponent, CrumbsComponent, FilterPanelComponent, IconComponent, MessageComponent, ProductCardComponent],
  template: `
    <div class="page">
      <div class="top">
        <div>
          @if (path().length) { <shop-crumbs [path]="path()" /> }
          <h1>{{ title() }}</h1>
          <p class="count" aria-live="polite">{{ result() ? result()!.totalElements + (result()!.totalElements === 1 ? ' product' : ' products') : ' ' }}</p>
        </div>
        <div class="tools">
          @if (offered()) {
            <button type="button" class="btn btn-secondary opener" (click)="openTray()"><app-icon name="filter" [size]="16" />Filter{{ chosen() ? ' (' + chosen() + ')' : '' }}</button>
          }
          <label class="check"><input type="checkbox" [checked]="stock() === '1'" (change)="go({ stock: stock() === '1' ? null : '1' })" />In stock only</label>
          <label class="check"><input type="checkbox" [checked]="deals() === '1'" (change)="go({ deals: deals() === '1' ? null : '1' })" />Deals only</label>
          <div class="segmented" role="group" aria-label="Picture size">
            <button type="button" aria-label="Small pictures" [attr.aria-pressed]="!large()" (click)="large.set(false)"><app-icon name="grid" [size]="15" /></button>
            <button type="button" aria-label="Large pictures" [attr.aria-pressed]="large()" (click)="large.set(true)"><app-icon name="image" [size]="15" /></button>
          </div>
          <select class="form-control form-select" aria-label="Sort by" (change)="go({ sort: $any($event.target).value })">
            @for (s of sorts; track s[0]) { <option [value]="s[0]" [selected]="s[0] === (sort() ?? 'NEWEST')">{{ s[1] }}</option> }
          </select>
        </div>
      </div>
      @if (here(); as c) {
        @if (c.children.length && !forSomebody()) {
          <shop-aisle-tiles [category]="c" />
          @if (c.related?.length) {
            <nav class="beside" [attr.aria-label]="'More for ' + c.name.toLowerCase()">
              @for (r of c.related; track r.referenceId) { <a routerLink="/search" [queryParams]="{ category: r.referenceId, options: 'AUDIENCE-' + c.audienceCode }">{{ r.name }}</a> }
            </nav>
          }
        } @else if (path().length > 1) {
          <nav class="beside" [attr.aria-label]="'In ' + path()[0].name">
            <a routerLink="/search" [queryParams]="{ category: path()[0].referenceId, page: null }" queryParamsHandling="merge">All {{ path()[0].name.toLowerCase() }}</a>
            @for (b of path()[0].children; track b.referenceId) {
              <a routerLink="/search" [queryParams]="{ category: b.referenceId, page: null }" queryParamsHandling="merge" [class.here]="b === c" [attr.aria-current]="b === c ? 'page' : null">{{ b.name }}</a>
            }
          </nav>
        }
      }
      <div #floor class="floor" [class.parted]="offered() || waiting()">
        @if (offered(); as f) {
          <aside aria-label="Filters"><shop-filter-panel [facets]="f" [options]="chosenOptions()" [min]="lowest()" [max]="highest()" (changed)="go($event)" /></aside>
        } @else if (waiting()) {
          <aside aria-hidden="true"><div class="skeleton-box"></div></aside>
        }
        <div #results class="results" tabindex="-1">
          @if (chosen()) {
            <ul class="chips" aria-label="Chosen filters">
              @for (chip of chips(); track chip.key) {
                <li animate.leave="leaving"><button type="button" [attr.aria-label]="'Remove ' + chip.group + ': ' + chip.label" (click)="drop(chip)">@if (chip.colorHex) { <i [style.--shade]="chip.colorHex"></i> }{{ chip.label }}<app-icon name="x" [size]="15" /></button></li>
              }
              <li><button type="button" class="link" (click)="go(none); results.focus({ preventScroll: true })">Clear all</button></li>
            </ul>
          }
          @if (failed()) {
            <shop-message title="The products did not load" text="Check your connection and try again."><button type="button" class="btn btn-primary btn-lg" (click)="load()">Try again</button></shop-message>
          } @else if (result(); as r) {
            @if (r.items.length) {
              <div #shelf class="shelf" [class.large]="large()" [class.stale]="loading()">
                @for (p of r.items; track p.referenceId) { <shop-product-card [style.--i]="$index % 12" [product]="p" /> }
              </div>
              @if (r.totalPages > 1) {
                <nav class="pages" aria-label="Pages">
                  <button type="button" class="btn btn-secondary" [disabled]="pageNumber() === 0" (click)="go({ page: pageNumber() - 1 || null }, true)">Previous</button>
                  <span>Page {{ pageNumber() + 1 }} of {{ r.totalPages }}</span>
                  <button type="button" class="btn btn-secondary" [disabled]="pageNumber() + 1 >= r.totalPages" (click)="go({ page: pageNumber() + 1 }, true)">Next</button>
                </nav>
              }
            } @else {
              <p>{{ chosen() ? 'Nothing fits all of these together. Take one away to see more.' : deals() === '1' ? 'There are no deals here right now.' : stock() === '1' ? 'Nothing here is in stock right now. Try without the stock filter.' : 'Check the spelling, or try a shorter word.' }}</p>
              <div>
                @if (chosen()) { <button type="button" class="btn btn-primary btn-lg" (click)="go(none)">Clear all filters</button> } @else { <a routerLink="/search" class="btn btn-primary btn-lg">See everything</a> }
              </div>
            }
          } @else {
            <div class="shelf" aria-busy="true">@for (n of [1, 2, 3, 4, 5, 6, 7, 8]; track n) { <div class="skeleton-box ghost"></div> }</div>
          }
        </div>
      </div>
    </div>
    <dialog #tray class="tray" aria-labelledby="tray-title" (close)="trayOpen.set(false)" (click)="$event.target === tray && tray.close()">
      @if (trayOpen()) {
        <div class="head"><h2 id="tray-title">Filter</h2><button type="button" class="round" aria-label="Close" (click)="tray.close()"><app-icon name="x" [size]="20" /></button></div>
        <div class="choices">@if (offered(); as f) { <shop-filter-panel [facets]="f" [options]="chosenOptions()" [min]="lowest()" [max]="highest()" (changed)="go($event)" /> }</div>
        <div class="foot">
          <button type="button" class="btn btn-secondary btn-lg" [disabled]="!chosen()" (click)="go(none)">Clear all</button>
          <button type="button" class="btn btn-primary btn-lg" (click)="tray.close()">{{ loading() || !result() ? 'Show products' : result()!.totalElements === 1 ? 'Show 1 product' : 'Show ' + result()!.totalElements + ' products' }}</button>
        </div>
      }
    </dialog>
  `,
  styles: [
    `
      .top { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--space-3) var(--space-8); }
      h1 { display: inline-block; margin-right: var(--space-3); }
      .count { display: inline; color: var(--text-muted); }
      .tools { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2) var(--space-4); font-size: var(--font-size-sm); }
      .check { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 36px; cursor: pointer; }
      .check input { width: 16px; height: 16px; accent-color: var(--color-primary); }
      .segmented button { display: grid; place-items: center; width: 36px; height: 34px; padding: 0; }
      select { width: auto; min-width: 170px; height: 36px; font-size: var(--font-size-sm); }
      .beside { display: flex; gap: var(--space-6); overflow-x: auto; border-bottom: 1px solid var(--border-default); scrollbar-width: none; }
      .beside a { position: relative; flex: none; padding-block: var(--space-2); color: var(--text-secondary); transition: color 200ms; }
      .beside a::after { content: ''; position: absolute; inset: auto 0 0; height: 2px; background: var(--color-primary); transform: scaleX(0); transform-origin: right; transition: transform 380ms var(--swift); }
      .beside a:hover, .beside .here { color: var(--color-primary); } .beside a:hover::after, .beside .here::after { transform: none; transform-origin: left; }
      .opener { display: none; }
      .floor { display: grid; gap: var(--space-8); align-items: start; }
      .parted { grid-template-columns: 208px minmax(0, 1fr); }
      aside { position: sticky; top: calc(var(--header) + 12px); max-height: calc(100vh - var(--header) - 24px); overflow-y: auto; scrollbar-width: thin; padding-right: var(--space-3); }
      aside .skeleton-box { height: 60vh; }
      .results { display: grid; gap: var(--space-4); min-width: 0; outline: none; }
      .parted .shelf { grid-template-columns: repeat(5, minmax(0, 1fr)); }
      .chips { list-style: none; display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); margin: 0; padding: 0; }
      .chips li { animation: chip 380ms var(--swift); } .chips .leaving { animation: chip 200ms ease-in reverse forwards; }
      .chips button:not(.link) { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 32px; padding: 0 10px; border: 0; background: var(--powder); color: var(--on-powder); font: inherit; font-size: var(--font-size-md); cursor: pointer; }
      .chips app-icon { transition: rotate 360ms var(--swift); } .chips button:hover app-icon { rotate: 90deg; }
      .chips i { width: 12px; height: 12px; border: 1px solid var(--on-powder); background: var(--shade); }
      .chips .link { min-height: 32px; margin-left: var(--space-2); }
      @keyframes chip { from { opacity: 0; clip-path: inset(0 100% 0 0); transform: translateX(-10px); } to { clip-path: inset(0); } }
      .choices { flex: 1; min-height: 0; overflow-y: auto; padding-inline: var(--space-5); }
      .foot { display: flex; gap: var(--space-3); padding: var(--space-4) var(--space-5); border-top: 1px solid var(--border-default); } .foot :last-child { flex: 1; }
      .shelf { transition: opacity 300ms; }
      .shelf.large, .parted .shelf.large { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .stale { opacity: 0.4; }
      shop-product-card { animation: up 640ms calc(var(--i) * 25ms) var(--swift) backwards; }
      @keyframes up { from { opacity: 0; transform: translateY(18px); } }
      .pages { display: flex; align-items: center; justify-content: center; gap: var(--space-5); }
      .ghost { aspect-ratio: 3 / 4; }
      @media (max-width: 1240px) { .parted .shelf { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
      @media (max-width: 1000px) { .opener { display: inline-flex; } aside { display: none; } .parted { grid-template-columns: minmax(0, 1fr); } }
      @media (max-width: 760px) { .parted .shelf { grid-template-columns: repeat(3, minmax(0, 1fr)); } .shelf.large, .parted .shelf.large { grid-template-columns: repeat(2, minmax(0, 1fr)); } .chips button:not(.link) { min-height: 40px; } .tools { width: 100%; justify-content: space-between; } select { flex: 1 0 60%; order: -2; } .segmented { order: -1; } .tools { gap: var(--space-3); } .opener { padding-inline: 12px; } .segmented button { width: 44px; height: 42px; } .check { min-height: 44px; } }
      @media (max-width: 480px) { .parted .shelf { grid-template-columns: repeat(2, minmax(0, 1fr)); } .shelf.large, .parted .shelf.large { grid-template-columns: minmax(0, 1fr); } }
    `,
  ],
})
export class SearchPage {
  private readonly shop = inject(ShopService);
  private readonly router = inject(Router);
  private readonly motion = inject(MotionService);
  private readonly injector = inject(Injector);

  readonly q = input<string>();
  readonly category = input<string>();
  readonly sort = input<Sort>();
  readonly stock = input<string>();
  readonly page = input<string>();
  readonly deals = input<string>();
  readonly options = input<string>();
  readonly min = input<string>();
  readonly max = input<string>();

  private readonly shelf = viewChild<ElementRef<HTMLElement>>('shelf');
  private readonly floor = viewChild.required<ElementRef<HTMLElement>>('floor');
  private readonly results = viewChild.required<ElementRef<HTMLElement>>('results');
  private readonly tray = viewChild.required<ElementRef<HTMLDialogElement>>('tray');

  readonly sorts = Object.entries(SORTS);
  readonly none: Change = { options: null, min: null, max: null };
  readonly large = signal(false);
  readonly trayOpen = signal(false);
  readonly result = signal<Page<Product> | null>(null);
  readonly loading = signal(false);
  readonly failed = signal(false);
  /** Undefined until the server has answered, and null when it has no filters to offer. */
  readonly facets = signal<Facets | null | undefined>(this.shop.unfiltered ? null : undefined);
  readonly waiting = computed(() => this.facets() === undefined);
  /** The filters, unless there is nothing in them to choose. */
  readonly offered = computed(() => {
    const f = this.facets();
    return f && (f.attributes.length || (f.currencyCode && (f.maxPrice ?? 0) > (f.minPrice ?? 0))) ? f : null;
  });
  readonly pageNumber = computed(() => Math.max(0, Math.trunc(Number(this.page())) || 0));
  readonly chosenOptions = computed(() => readOptions(this.options()));
  /** The tiles cannot tell what suits whom, so they step aside when somebody shops for women or for men. */
  readonly forSomebody = computed(() => this.chosenOptions().some((o) => o.startsWith('AUDIENCE-')));
  readonly lowest = computed(() => readPrice(this.min()));
  readonly highest = computed(() => readPrice(this.max()));
  private readonly priced = computed(() => this.lowest() !== undefined || this.highest() !== undefined);
  readonly chosen = computed(() => this.chosenOptions().length + (this.priced() ? 1 : 0));
  readonly chips = computed<Chip[]>(() => {
    const chips = optionChips(this.facets() ?? null, this.chosenOptions());
    if (this.priced()) chips.push({ key: 'price', label: this.priceWords(), group: 'Price', colorHex: null, without: { min: null, max: null } });
    return chips;
  });
  private readonly categories = toSignal(this.shop.categories.pipe(catchError(() => of([]))), { initialValue: [] });
  readonly path = computed(() => pathTo(this.categories(), this.category()));
  readonly here = computed(() => this.path().at(-1));
  readonly title = computed(() => (this.q() ? `Results for “${this.q()}”` : (this.here()?.name ?? (this.deals() === '1' ? 'Deals' : 'Everything'))));

  /** What is being looked for. The filters depend on this, but not on the order or the page. */
  private readonly wanted = computed(() => ({
    query: this.q(), categoryReferenceId: this.category(), inStockOnly: this.stock() === '1', dealsOnly: this.deals() === '1' || undefined,
    optionReferenceIds: this.chosenOptions().length ? this.chosenOptions() : undefined, minPrice: this.lowest(), maxPrice: this.highest(),
  }));
  private latest = 0;

  constructor() {
    effect(() => this.load());
    effect((onCleanup) => {
      const wanted = this.wanted();
      const answer = untracked(() => this.shop.filters(wanted).subscribe((facets) => this.facets.set(facets)));
      onCleanup(() => answer.unsubscribe());
    });
  }

  load(): void {
    const mine = ++this.latest;
    const request = { ...this.wanted(), sort: this.sort(), page: this.pageNumber(), size: 24 };
    this.loading.set(true);
    this.failed.set(false);
    this.shop.search(request).subscribe({
      next: (result) => {
        if (mine !== this.latest) return;
        const glide = this.motion.places(this.shelf()?.nativeElement);
        this.result.set(result);
        this.loading.set(false);
        afterNextRender(glide, { injector: this.injector });
      },
      error: () => {
        if (mine !== this.latest) return;
        this.loading.set(false);
        this.failed.set(true);
      },
    });
  }

  /** Turning a page starts at the top. Any other change keeps the place, so the filters do not run away from the pointer. */
  go(change: Change, turning = false): void {
    void this.router.navigate([], { queryParams: turning ? change : { ...change, page: null }, queryParamsHandling: 'merge', scroll: turning ? 'after-transition' : 'manual' });
    if (!turning) this.motion.backTo(this.floor().nativeElement);
  }

  drop(chip: Chip): void {
    this.go(chip.without);
    this.results().nativeElement.focus({ preventScroll: true }); // The chip that had the focus is gone.
  }

  openTray(): void {
    this.trayOpen.set(true);
    this.tray().nativeElement.showModal();
  }

  private priceWords(): string {
    const code = this.facets()?.currencyCode;
    const words = (price: number) => (code ? formatCurrency(price, 'en-IN', getCurrencySymbol(code, 'wide'), code, '1.0-2') : String(price));
    const [low, high] = [this.lowest(), this.highest()];
    if (low === undefined) return `Up to ${words(high!)}`;
    return high === undefined ? `From ${words(low)}` : `${words(low)} to ${words(high)}`;
  }
}
