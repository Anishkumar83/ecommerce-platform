import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { Category, Product } from '../core/models';
import { SavedService } from '../core/saved.service';
import { ShopService } from '../core/shop.service';
import { DeckComponent } from '../parts/deck.component';
import { LookbookComponent, Story } from '../parts/lookbook.component';
import { MessageComponent } from '../parts/message.component';
import { ProductCardComponent } from '../parts/product-card.component';
import { PictureComponent } from '../parts/product-picture.component';
import { SpectrumComponent } from '../parts/spectrum.component';

const within = (product: Product, category: Category) => [product.categoryReferenceId, product.parentCategoryReferenceId].includes(category.referenceId);

@Component({
  selector: 'shop-home',
  imports: [RouterLink, DeckComponent, IconComponent, LookbookComponent, MessageComponent, PictureComponent, ProductCardComponent, SpectrumComponent],
  template: `
    @if (failed()) {
      <div class="wrap"><shop-message title="The shop did not load" text="Check your connection and try again."><button type="button" class="btn btn-primary btn-lg" (click)="load()">Try again</button></shop-message></div>
    } @else if (data(); as d) {
      @if (stories().length) { <shop-lookbook [stories]="stories()" /> }

      <ul class="promises wrap" aria-label="How buying works here">
        <li><app-icon name="credit-card" [size]="24" /><span><b>Pay when it arrives</b>No card needed to order.</span></li>
        <li><app-icon name="undo" [size]="24" /><span><b>Send it back within 30 days</b>For your money, or another size.</span></li>
        <li><app-icon name="truck" [size]="24" /><span><b>Follow every step</b>From the seller's table to your door.</span></li>
      </ul>

      <section class="wrap rise">
        <div class="section-head">
          <h2>New in the shop</h2>
          <div class="arrows">
            <button type="button" class="round" aria-label="Back" (click)="slide(-1)"><app-icon name="arrow-left" [size]="20" /></button>
            <button type="button" class="round" aria-label="Further" (click)="slide(1)"><app-icon name="arrow-right" [size]="20" /></button>
          </div>
        </div>
        <div #rail class="rail">
          @for (p of fresh(); track p.referenceId) { <shop-product-card [product]="p" /> }
          <a class="end" routerLink="/search"><span>See everything</span><app-icon name="arrow-right" [size]="28" /></a>
        </div>
      </section>

      <section class="wrap rise">
        <div class="section-head"><h2>What colour are you in the mood for?</h2></div>
        @defer (on viewport) { <shop-spectrum [products]="d.products" /> } @placeholder { <div class="skeleton-box spectrum-room"></div> }
      </section>

      <section class="wrap rooms rise">
        <div>
          <h2 class="sr-only">Categories</h2>
          <ul class="lines">
            @for (s of rooms(); track s.category.referenceId) {
              <li [class.on]="room() === $index" (pointerenter)="room.set($index)">
                <a routerLink="/search" [queryParams]="{ category: s.category.referenceId }" (focus)="room.set($index)">
                  <shop-picture [image]="s.product.imageReferences[0]" /><b>{{ s.category.name }}</b><span>{{ s.category.count }}</span>
                </a>
              </li>
            }
          </ul>
        </div>
        <div class="window" aria-hidden="true">
          @for (s of rooms(); track s.category.referenceId) { <shop-picture [class.on]="room() === $index" [image]="s.product.imageReferences[0]" /> }
        </div>
      </section>

      @if (glance.length) { <shop-deck [products]="glance" /> }
    } @else {
      <div class="skeleton-box opening" aria-busy="true"></div>
    }
  `,
  styles: [
    `
      section { padding-block: 96px 0; }
      .rooms { padding-bottom: 112px; }
      .opening { height: min(790px, calc(100vh - 130px)); }
      .promises { list-style: none; display: grid; grid-template-columns: repeat(3, auto); justify-content: space-between; gap: var(--space-5) var(--space-10); margin-block: 0; padding-block: var(--space-8); border-bottom: 1px solid var(--border-subtle); }
      .promises li { display: flex; align-items: center; gap: var(--space-4); color: var(--text-secondary); }
      .promises app-icon { color: var(--color-primary); } .promises b { display: block; color: var(--text-primary); font-weight: 600; }
      .arrows { display: flex; gap: var(--space-2); }
      .rail { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 3 * var(--space-5)) / 3.6); gap: var(--space-5); overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
      .rail > * { scroll-snap-align: start; }
      .end { display: grid; place-content: center; justify-items: center; gap: var(--space-3); aspect-ratio: 3 / 4; background: var(--color-primary-light); font: 400 1.6rem var(--font-display); transition: background 300ms, color 300ms; }
      .end:hover { background: var(--color-primary); color: var(--on-primary); } .end app-icon { transition: translate 400ms var(--swift); } .end:hover app-icon { translate: 10px; }
      .spectrum-room { height: clamp(380px, 46vw, 600px); }
      .rooms { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: var(--space-16); align-items: center; }
      .rooms li { border-bottom: 1px solid var(--border-default); }
      .rooms li a { display: flex; align-items: baseline; gap: var(--space-4); padding-block: 10px; color: var(--text-muted); transition: color 300ms, padding-left 500ms var(--swift); }
      .rooms b { font: 400 clamp(1.8rem, 1rem + 2.7vw, 3.4rem)/1.15 var(--font-display); letter-spacing: -0.015em; }
      .rooms li a > span { margin-left: auto; font-variant-numeric: tabular-nums; }
      .rooms li.on a { padding-left: var(--space-6); color: var(--color-primary); }
      .rooms li shop-picture { display: none; }
      .window { position: relative; aspect-ratio: 3 / 4; overflow: hidden; }
      .window shop-picture { position: absolute; inset: 0; clip-path: inset(0 0 100% 0); transition: clip-path 0s 600ms; }
      .window .on { z-index: 1; clip-path: inset(0); transition: clip-path 600ms var(--drape); }
      .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      @media (max-width: 860px) {
        section { padding-block: 72px 0; } .rooms { padding-bottom: 80px; }
        .promises { grid-template-columns: 1fr; }
        .rail { grid-auto-columns: 62%; gap: var(--space-3); margin-inline: calc(-1 * var(--space-4)); padding-inline: var(--space-4); scroll-padding-inline: var(--space-4); }
        .arrows, .window { display: none; } .rooms { grid-template-columns: minmax(0, 1fr); }
        .rooms li a, .rooms li.on a { align-items: center; padding-left: 0; color: var(--text-primary); } .rooms li shop-picture { display: grid; width: 54px; }
      }
    `,
  ],
})
export class HomePage {
  private readonly shop = inject(ShopService);
  private readonly rail = viewChild<ElementRef<HTMLElement>>('rail');
  readonly data = signal<{ products: Product[]; others: Product[]; categories: Category[] } | null>(null);
  readonly failed = signal(false);
  readonly room = signal(0);
  /** Every category that has something to show, with its newest product. */
  readonly rooms = computed<Story[]>(() => {
    const d = this.data();
    return (d?.categories ?? []).flatMap((category) => {
      const product = [...d!.products, ...d!.others].find((p) => within(p, category) && p.imageReferences.length);
      return product ? [{ category, product }] : [];
    });
  });
  readonly stories = computed(() => this.rooms().slice(0, 5));
  readonly fresh = computed(() => {
    const onStage = new Set(this.stories().map((s) => s.product.referenceId));
    return (this.data()?.products ?? []).filter((p) => !onStage.has(p.referenceId)).slice(0, 9);
  });
  /** Dealt once: saving a card must not reshuffle the ones still on the table. */
  glance: Product[] = [];
  private readonly saved = inject(SavedService);

  constructor() {
    this.load();
  }

  load(): void {
    this.failed.set(false);
    forkJoin({ products: this.shop.newest(), categories: this.shop.categories }).pipe(
      switchMap(({ products, categories }) => {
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

  slide(direction: 1 | -1): void {
    const rail = this.rail()?.nativeElement;
    rail?.scrollBy({ left: direction * rail.clientWidth * 0.8, behavior: 'smooth' });
  }
}
