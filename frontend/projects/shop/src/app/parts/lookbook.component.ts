import { CurrencyPipe } from '@angular/common';
import { Component, computed, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { Category, Product } from '../core/models';
import { MotionService } from '../core/motion.service';
import { PictureComponent } from './product-picture.component';

export interface Story { category: Category; product: Product }
const TURN = 6500;

/** One category at a time, each led by its newest product. Pictures are drawn over one another like curtains,
    and the small one shows what comes next. */
@Component({
  selector: 'shop-lookbook',
  imports: [CurrencyPipe, RouterLink, IconComponent, PictureComponent],
  host: { '[style.--turn]': '"' + TURN + 'ms"', role: 'region', 'aria-label': 'Lookbook' },
  template: `
    <div class="wrap stage">
      @for (s of [stories()[at()]]; track s.product.referenceId) {
        <div class="words">
          <h1><a routerLink="/search" [queryParams]="{ category: s.category.referenceId }"><span>{{ s.category.name }}</span></a></h1>
          <p class="name">{{ s.product.name }}</p>
          <p class="price">{{ s.product.price | currency: s.product.currencyCode }}</p>
          <div class="act">
            <a class="btn btn-signal btn-lg" [routerLink]="['/product', s.product.referenceId]" (click)="motion.travel(big($event))">See it</a>
            <a class="all" routerLink="/search" [queryParams]="{ category: s.category.referenceId }">All {{ s.category.name.toLowerCase() }}<app-icon name="arrow-right" [size]="18" /></a>
          </div>
        </div>
      }
      <div class="pictures" aria-hidden="true">
        @for (s of stories(); track s.product.referenceId; let i = $index) {
          <div class="look" [class.now]="i === at()" [class.was]="i === before()">
            <shop-picture class="big" [image]="s.product.imageReferences[0]" [eager]="i < 2" />
            <shop-picture class="small" [image]="stories()[(i + 1) % stories().length].product.imageReferences[0]" [eager]="i < 2" />
          </div>
        }
      </div>
    </div>
    <div class="wrap index">
      @for (s of stories(); track s.product.referenceId; let i = $index) {
        <button type="button" [class.now]="i === at()" [attr.aria-pressed]="i === at()" (click)="turn(i, true)"><i [class.still]="!playing()"></i>{{ s.category.name }}</button>
      }
      <button type="button" class="pause" [attr.aria-label]="playing() ? 'Pause the lookbook' : 'Play the lookbook'" (click)="playing.set(!playing())"><app-icon [name]="playing() ? 'pause' : 'play'" [size]="18" /></button>
    </div>
  `,
  styles: [
    `
      :host { position: relative; display: block; overflow: hidden; background: var(--wine); color: var(--wine-text); }
      :host ::ng-deep :focus-visible { outline-color: var(--powder); }
      .stage { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); min-height: min(720px, calc(100vh - 210px)); }
      .words { position: relative; z-index: 3; align-self: center; grid-area: 1 / 1; padding-block: var(--space-10); }
      h1 { width: max-content; max-width: min(70vw, 900px); margin-bottom: var(--space-6); overflow: hidden; font-size: clamp(3.4rem, 1.4rem + 7.4vw, 8.4rem); line-height: 1; }
      h1 a { color: #fff; } h1 span { display: block; padding-bottom: 0.12em; animation: letters 900ms var(--swift) backwards; }
      .name { color: #fff; font-size: 1.25rem; animation: rise-in 700ms 160ms var(--swift) backwards; }
      .price { color: var(--wine-text); font-size: 1.25rem; font-weight: 400; animation: rise-in 700ms 220ms var(--swift) backwards; }
      .act { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-4) var(--space-8); margin-top: var(--space-8); animation: rise-in 700ms 280ms var(--swift) backwards; }
      .all { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 44px; color: #fff; text-decoration: underline; text-decoration-color: var(--wine-line); text-underline-offset: 6px; }
      .all app-icon { transition: translate 300ms var(--swift); } .all:hover { color: var(--powder); } .all:hover app-icon { translate: 6px; }
      .pictures { position: relative; grid-area: 1 / 2; }
      .look { position: absolute; inset: 0; visibility: hidden; }
      .look.was { visibility: visible; } .look.now { z-index: 1; visibility: visible; }
      .look shop-picture { position: absolute; aspect-ratio: auto; background: var(--wine-line); }
      .big { inset: 0 0 0 24%; } .small { left: 0; bottom: 9%; width: 34%; aspect-ratio: 3 / 4 !important; box-shadow: 0 30px 60px -20px rgba(0, 0, 0, 0.6); }
      .now .big { animation: draw 1100ms var(--drape); } .now .small { animation: draw-up 1000ms 180ms var(--drape) backwards; }
      .now .big ::ng-deep img { animation: drift calc(var(--turn) + 1.5s) ease-out; }
      .index { position: relative; z-index: 3; display: flex; gap: var(--space-5); padding-block: var(--space-5); }
      .index button { position: relative; flex: 1; min-height: 44px; padding: var(--space-3) 0 0; border: 0; background: none; color: var(--wine-text); font: inherit; font-size: var(--font-size-md); text-align: left; cursor: pointer; transition: color 200ms; }
      .index button:hover, .index .now { color: #fff; }
      .index button:not(.pause)::before, .index i { content: ''; position: absolute; inset: 0 0 auto; height: 2px; background: var(--wine-line); }
      .index i { z-index: 1; background: var(--powder); transform: scaleX(0); transform-origin: left; }
      .index .now i { transform: none; animation: fill var(--turn) linear; } .index .now i.still { animation: none; }
      .index .pause { flex: none; display: grid; place-items: center; width: 44px; padding: 0; }
      @keyframes letters { from { transform: translateY(105%) rotate(4deg); } }
      @keyframes rise-in { from { opacity: 0; transform: translateY(24px); } }
      @keyframes draw { from { clip-path: inset(0 0 0 100%); } to { clip-path: inset(0); } }
      @keyframes draw-up { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0); } }
      @keyframes drift { from { scale: 1.12; } to { scale: 1; } }
      @keyframes fill { from { transform: scaleX(0); } }
      @media (max-width: 860px) {
        .stage { grid-template-columns: minmax(0, 1fr); min-height: 0; padding-inline: 0; }
        .pictures { grid-area: 1 / 1; height: 118vw; max-height: 68vh; } .big { inset: 0; } .small { display: none; }
        .words { grid-area: 1 / 1; align-self: end; width: 100%; padding: 90px var(--space-4) var(--space-5); background: linear-gradient(transparent, rgba(42, 7, 22, 0.82) 42%, var(--wine)); }
        h1 { margin-bottom: var(--space-3); max-width: 100%; } .act { margin-top: var(--space-4); }
        .index { gap: var(--space-2); } .index button:not(.pause) { font-size: 0; }
      }
    `,
  ],
})
export class LookbookComponent {
  readonly motion = inject(MotionService);
  readonly TURN = TURN;
  readonly stories = input.required<Story[]>();
  readonly at = signal(0);
  readonly before = signal(-1);
  readonly playing = signal(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  private readonly next = computed(() => (this.at() + 1) % this.stories().length);

  constructor() {
    let timer: ReturnType<typeof setTimeout> | undefined;
    effect(() => {
      clearTimeout(timer);
      const next = this.next();
      if (this.playing() && this.stories().length > 1) timer = setTimeout(() => this.turn(next), TURN);
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));
  }

  turn(to: number, chosen = false): void {
    if (chosen) this.playing.set(false);
    if (to === this.at()) return;
    this.before.set(this.at());
    this.at.set(to);
  }

  big(event: Event): Element | null {
    return (event.target as Element).closest('shop-lookbook')?.querySelector('.now .big') ?? null;
  }
}
