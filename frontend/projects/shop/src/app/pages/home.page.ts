import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { Category, HomeSection, Product, SectionKind } from '../core/models';
import { SavedService } from '../core/saved.service';
import { ShopService } from '../core/shop.service';
import { BannersComponent } from '../parts/banners.component';
import { DeckComponent } from '../parts/deck.component';
import { LookbookComponent, Story } from '../parts/lookbook.component';
import { MessageComponent } from '../parts/message.component';
import { ProductRowComponent } from '../parts/product-row.component';
import { PictureComponent } from '../parts/product-picture.component';
import { TilesComponent } from '../parts/tiles.component';
import { SpectrumComponent } from '../parts/spectrum.component';

const within = (product: Product, category: Category) => [product.categoryReferenceId, product.parentCategoryReferenceId].includes(category.referenceId);

const PLAIN: HomeSection[] = (['STORIES', 'PROMISES', 'CATEGORIES', 'COLOURS', 'GLANCE'] as SectionKind[]).map((kindCode) => ({ referenceId: kindCode, kindCode, title: null, subtitle: null, content: {}, products: null }));

@Component({
  selector: 'shop-home',
  imports: [RouterLink, BannersComponent, DeckComponent, IconComponent, LookbookComponent, MessageComponent, PictureComponent, ProductRowComponent, SpectrumComponent, TilesComponent],
  template: `
    @if (failed()) {
      <div class="wrap"><shop-message title="The shop did not load" text="Check your connection and try again."><button type="button" class="btn btn-primary btn-lg" (click)="load()">Try again</button></shop-message></div>
    } @else if (data(); as d) {
      @for (part of sections(); track part.referenceId) {
        @switch (part.kindCode) {
          @case ('BANNERS') { <shop-banners class="banner" [class.first]="$first" [section]="part" /> }
          @case ('TILES') {
            <section class="wrap rise">
              @if (part.title) { <div class="section-head"><div><h2>{{ part.title }}</h2>@if (part.subtitle) { <p>{{ part.subtitle }}</p> }</div></div> }
              <shop-tiles [section]="part" />
            </section>
          }
          @case ('PRODUCTS') { <section class="wrap rise"><shop-product-row [section]="part" (over)="refresh()" /></section> }
          @case ('STORIES') { @if (stories().length) { <shop-lookbook [stories]="stories()" /> } }
          @case ('PROMISES') {
            <ul class="promises wrap" aria-label="How buying works here">
              <li><app-icon name="credit-card" [size]="18" /><span><b>Pay when it arrives</b>No card needed to order.</span></li>
              <li><app-icon name="undo" [size]="18" /><span><b>Send it back within 30 days</b>For your money, or another size.</span></li>
              <li><app-icon name="truck" [size]="18" /><span><b>Follow every step</b>From the seller's table to your door.</span></li>
            </ul>
          }
          @case ('COLOURS') {
            <section class="wrap rise">
              <div class="section-head"><h2>{{ part.title || 'What colour are you in the mood for?' }}</h2></div>
              @defer (on viewport) { <shop-spectrum [products]="d.products" /> } @placeholder { <div class="skeleton-box spectrum-room"></div> }
            </section>
          }
          @case ('CATEGORIES') {
            <section class="wrap rise">
              @if (part.title) { <div class="section-head"><h2>{{ part.title }}</h2></div> } @else { <h2 class="sr-only">Categories</h2> }
              <ul class="lines rooms">
                @for (s of roomsOf(part); track s.category.referenceId) {
                  <li><a routerLink="/search" [queryParams]="{ category: s.category.referenceId }"><shop-picture [image]="s.product.imageReferences[0]" /><b>{{ s.category.name }}</b><small>{{ s.category.count }}</small></a></li>
                }
              </ul>
            </section>
          }
          @case ('GLANCE') { @if (glance.length) { <div class="last"><shop-deck [products]="glance" /></div> } }
        }
      }
    } @else {
      <div class="skeleton-box opening" aria-busy="true"></div>
    }
  `,
  styles: [`
    section { padding-block: var(--space-10) 0; }
    section:last-child { padding-bottom: var(--space-16); } .last { padding-top: var(--space-12); }
    .banner { padding-top: var(--space-10); } .banner.first { padding-top: 0; }
    .section-head p { margin-top: 2px; color: var(--text-muted); }
    .opening { height: min(420px, 50vh); }
    .promises { list-style: none; display: flex; flex-wrap: wrap; justify-content: space-between; gap: var(--space-2) var(--space-8); margin-block: 0; padding-block: var(--space-4); }
    .promises li { display: flex; align-items: center; gap: var(--space-3); color: var(--text-muted); font-size: var(--font-size-sm); }
    .promises app-icon { color: var(--color-primary); } .promises b { margin-right: var(--space-2); color: var(--text-primary); font-weight: 600; }
    .spectrum-room { height: 280px; }
    /* All categories in one strip. */
    .rooms { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(92px, 1fr); gap: var(--space-3); overflow-x: auto; scrollbar-width: none; }
    .rooms a { display: block; color: var(--text-primary); line-height: 1.3; } .rooms shop-picture { aspect-ratio: 1; margin-bottom: var(--space-2); }
    .rooms a:hover shop-picture ::ng-deep img { transform: scale(1.07); }
    .rooms b { font-weight: 550; } .rooms a:hover b { color: var(--color-primary); } .rooms small { margin-left: 6px; color: var(--text-muted); font-size: 0.75rem; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    @media (max-width: 860px) { section { padding-top: var(--space-8); } section:last-child { padding-bottom: var(--space-12); } .promises { flex-direction: column; } .rooms { margin-inline: calc(-1 * var(--space-4)); padding-inline: var(--space-4); } }
  `],
})
export class HomePage {
  private readonly shop = inject(ShopService);
  readonly data = signal<{ products: Product[]; others: Product[]; categories: Category[] } | null>(null);
  readonly failed = signal(false);
  readonly sections = signal<HomeSection[]>([]);
  /** Every category that has something to show, with its newest product. */
  readonly rooms = computed<Story[]>(() => {
    const d = this.data();
    return (d?.categories ?? []).flatMap((category) => {
      const product = [...d!.products, ...d!.others].find((p) => within(p, category) && p.imageReferences.length);
      return product ? [{ category, product }] : [];
    });
  });
  readonly stories = computed(() => this.rooms().slice(0, 5));
  /** Dealt once: saving a card must not reshuffle the ones still on the table. */
  glance: Product[] = [];
  private readonly saved = inject(SavedService);

  constructor() {
    this.load();
  }

  /** The categories staff have chosen, in their order, or all of them. */
  roomsOf(section: HomeSection): Story[] {
    const chosen = section.content.categoryReferenceIds ?? [];
    return chosen.length ? chosen.flatMap((ref) => this.rooms().filter((r) => r.category.referenceId === ref)) : this.rooms();
  }

  /** Only the sections, after a deal has ended. */
  refresh(): void {
    this.shop.home().subscribe({ next: (sections) => this.sections.set(sections), error: () => undefined });
  }

  load(): void {
    this.failed.set(false);
    // Without its set-up, the front page falls back to a plain one.
    const home = this.shop.home().pipe(catchError(() => of(PLAIN)));
    forkJoin({ products: this.shop.newest(), categories: this.shop.categories, home }).pipe(
      switchMap(({ products, categories, home }) => {
        this.sections.set(home);
        // A category without anything among the newest is asked for its own.
        const quiet = categories.filter((c) => !products.some((p) => within(p, c) && p.imageReferences.length));
        const tastes = quiet.map((c) => this.shop.taste(c.referenceId).pipe(catchError(() => of([] as Product[]))));
        return (tastes.length ? forkJoin(tastes) : of([])).pipe(map((others) => ({ products, categories, others: others.flat() })));
      }),
    ).subscribe({
      next: (data) => {
        this.glance = data.products.filter((p) => p.inStock && p.imageReferences.length && !this.saved.has(p.referenceId)).reverse().filter((_, i) => i % 3 === 1).slice(0, 10);
        this.data.set(data);
      },
      error: () => this.failed.set(true),
    });
  }
}
