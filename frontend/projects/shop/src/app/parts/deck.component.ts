import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { Product } from '../core/models';
import { SavedService } from '../core/saved.service';
import { PictureComponent } from './product-picture.component';

const FAR_ENOUGH = 110;

/** Trust your first glance: one product at a time, to the right to save it, to the left to let it go. */
@Component({
  selector: 'shop-deck',
  imports: [CurrencyPipe, RouterLink, IconComponent, PictureComponent],
  template: `
    <div class="wrap">
      <div class="words">
        <h2>Trust your first glance</h2>
        <p>Drag a card to the right to save it, to the left to let it go.</p>
        @if (left().length) {
          <div class="act">
            <button type="button" class="round" aria-label="Let it go" [disabled]="!!leaving()" (click)="decide(false)"><app-icon name="x" [size]="18" /></button>
            <button type="button" class="round" [attr.aria-label]="'Save ' + left()[0].name" [disabled]="!!leaving()" (click)="decide(true)"><app-icon name="heart" [size]="18" /></button>
            <span aria-live="polite">{{ left().length }} to go{{ kept() ? ', ' + kept() + ' saved' : '' }}</span>
          </div>
        }
      </div>
      <div class="table">
        @if (!left().length) {
          <div class="done">
            <h3>{{ kept() ? 'You have taste.' : 'Hard to please. Good.' }}</h3>
            <p>{{ kept() ? kept() + ' saved for later.' : 'New things arrive all the time.' }}</p>
            @if (kept()) { <a routerLink="/saved" class="btn btn-primary btn-lg">See what you saved</a> } @else { <button type="button" class="btn btn-primary btn-lg" (click)="again()">Look again</button> }
          </div>
        }
        @for (p of left().slice(0, 4); track p.referenceId; let i = $index) {
          <div class="card" [class.held]="!i && holding()" [class.gone]="!i && leaving()" [style.z-index]="9 - i" [style.--i]="i" [style.transform]="i ? null : place()"
            (pointerdown)="i || hold($event)" (pointermove)="i || drag($event)" (pointerup)="i || drop()" (pointercancel)="i || drop()" (transitionend)="i || landed($event)">
            <shop-picture [image]="p.imageReferences[0]" [eager]="true" />
            @if (!i) {
              <span class="stamp yes" [style.opacity]="x() / 90">Saved</span>
              <span class="stamp no" [style.opacity]="-x() / 90">Not for me</span>
            }
            <p><b>{{ p.name }}</b><span>{{ p.price | currency: p.currencyCode : 'symbol' : '1.0-2' }}</span></p>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host { display: block; overflow: hidden; background: var(--powder); color: var(--on-powder); }
      .wrap { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: center; gap: var(--space-10); padding-block: var(--space-10) var(--space-12); }
      .words { display: grid; gap: var(--space-2); justify-items: start; justify-self: end; width: min(340px, 100%); }
      h2 { color: inherit; font-size: 1.75rem; }
      p { color: inherit; }
      .words > p { max-width: 34ch; }
      .act { display: flex; align-items: center; gap: var(--space-3); margin-top: var(--space-3); }
      .act .round { width: 46px; height: 46px; border-color: transparent; background: #fff; color: #1d1420; }
      .act .round:hover:not(:disabled) { background: #70143a; color: #fff; scale: 1.06; }
      .table { position: relative; width: 200px; aspect-ratio: 0.68; margin-left: var(--space-10); }
      .card { position: absolute; inset: 0; display: flex; flex-direction: column; background: #fff; box-shadow: 0 26px 50px -22px rgba(42, 7, 22, 0.45); transform: translateY(calc(var(--i) * 7px)) rotate(calc(var(--i) * 2.4deg)); transition: transform 480ms var(--swift); user-select: none; }
      .card:first-of-type { cursor: grab; touch-action: pan-y; }
      .card.held { cursor: grabbing; transition: none; }
      .card.gone { pointer-events: none; transition: transform 420ms ease-in; }
      .card shop-picture { flex: 1; aspect-ratio: auto; pointer-events: none; }
      .card p { display: flex; justify-content: space-between; gap: var(--space-3); max-width: none; padding: var(--space-2) var(--space-3); color: #1d1420; font-size: 0.75rem; }
      .card b { font-weight: 550; }
      .stamp { position: absolute; top: var(--space-4); padding: 3px 10px; opacity: 0; background: #fff; font: 400 1.1rem var(--font-display); }
      .yes { left: var(--space-5); color: #70143a; rotate: -8deg; } .no { right: var(--space-5); color: #1d1420; rotate: 8deg; }
      .done { position: absolute; inset: 0; display: grid; align-content: center; justify-items: start; gap: var(--space-3); padding: var(--space-4); background: #fff; color: #1d1420; animation: arrive 600ms var(--swift); }
      .done h3 { color: inherit; font: 400 1.3rem/1.15 var(--font-display); }
        .done .btn { height: 38px; padding-inline: 12px; font-size: 0.8125rem; background: #70143a; color: #fff; }
      @keyframes arrive { from { opacity: 0; transform: scale(0.9) rotate(-4deg); } }
      @media (max-width: 860px) { .wrap { grid-template-columns: minmax(0, 1fr) 150px; gap: var(--space-5); } .table { width: 140px; margin-left: 0; } h2 { font-size: 1.35rem; } }
    `,
  ],
})
export class DeckComponent {
  private readonly saved = inject(SavedService);
  readonly products = input.required<Product[]>();
  readonly left = linkedSignal(() => this.products());
  readonly kept = signal(0);
  readonly x = signal(0);
  readonly holding = signal(false);
  readonly leaving = signal<'' | 'kept' | 'passed'>('');
  readonly place = computed(() => `translate(${this.x()}px, ${Math.abs(this.x()) * 0.06}px) rotate(${this.x() * 0.045}deg)`);
  private start = 0;

  hold(event: PointerEvent): void {
    if (this.leaving() || event.button) return;
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    this.start = event.clientX;
    this.holding.set(true);
  }

  drag(event: PointerEvent): void {
    if (this.holding()) this.x.set(event.clientX - this.start);
  }

  drop(): void {
    if (!this.holding()) return;
    this.holding.set(false);
    if (Math.abs(this.x()) > FAR_ENOUGH) this.decide(this.x() > 0);
    else this.x.set(0);
  }

  decide(keep: boolean): void {
    if (this.leaving() || !this.left().length) return;
    this.leaving.set(keep ? 'kept' : 'passed');
    this.x.set((keep ? 1 : -1) * Math.max(window.innerWidth * 0.8, 700));
    // In case the browser reports no transition, for example in a background tab.
    const card = this.left()[0];
    setTimeout(() => this.finish(card), 700);
  }

  landed(event: TransitionEvent): void {
    if (this.leaving() && event.propertyName === 'transform' && event.target === event.currentTarget) this.finish(this.left()[0]);
  }

  again(): void {
    this.left.set(this.products());
  }

  private finish(card: Product): void {
    if (this.left()[0] !== card || !this.leaving()) return;
    if (this.leaving() === 'kept') {
      this.saved.add(card.referenceId);
      this.kept.update((n) => n + 1);
    }
    this.leaving.set('');
    this.x.set(0);
    this.left.update((cards) => cards.slice(1));
  }
}
