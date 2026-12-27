import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../core/models';
import { SavedService } from '../core/saved.service';
import { ShopService } from '../core/shop.service';
import { MessageComponent } from '../parts/message.component';
import { ProductCardComponent } from '../parts/product-card.component';

@Component({
  selector: 'shop-saved',
  imports: [RouterLink, MessageComponent, ProductCardComponent],
  template: `
    @if (!saved.count()) {
      <shop-message title="Nothing saved yet" text="Press the heart on anything you like. It waits for you here, on this device."><a routerLink="/search" class="btn btn-primary btn-lg">Start looking</a></shop-message>
    } @else if (failed()) {
      <shop-message title="Your saved things did not load" text="Nothing is lost. Check your connection and try again."><button type="button" class="btn btn-primary btn-lg" (click)="load()">Try again</button></shop-message>
    } @else {
      <div class="page">
        <h1>Saved</h1>
        @if (gone()) { <div class="notice notice-info"><span>{{ gone() === 1 ? 'One thing you saved is' : gone() + ' things you saved are' }} no longer for sale.</span><button type="button" class="link" (click)="tidy()">Take off the list</button></div> }
        <div class="shelf" [attr.aria-busy]="!products()">
          @if (products()) {
            @for (p of shown(); track p.referenceId) { <shop-product-card [product]="p" animate.leave="leaving" /> }
          } @else {
            @for (id of saved.ids().slice(0, 8); track id) { <div class="skeleton-box ghost"></div> }
          }
        </div>
      </div>
    }
  `,
  styles: [`.ghost { aspect-ratio: 3 / 4; } .notice { justify-content: space-between; align-items: center; flex-wrap: wrap; } .leaving { animation: leave 320ms ease-in forwards; } @keyframes leave { to { opacity: 0; transform: scale(0.9); } }`],
})
export class SavedPage {
  private readonly shop = inject(ShopService);
  readonly saved = inject(SavedService);
  readonly products = signal<Product[] | null>(null);
  readonly failed = signal(false);
  private readonly byId = computed(() => new Map(this.products()?.map((p) => [p.referenceId, p])));
  readonly shown = computed(() => this.saved.ids().flatMap((id) => this.byId().get(id) ?? []));
  readonly gone = computed(() => (this.products() ? this.saved.count() - this.shown().length : 0));

  constructor() {
    this.load();
  }

  load(): void {
    this.failed.set(false);
    if (!this.saved.count()) return;
    this.shop.products(this.saved.ids()).subscribe({ next: (products) => this.products.set(products), error: () => this.failed.set(true) });
  }

  tidy(): void {
    this.saved.ids().filter((id) => !this.byId().has(id)).forEach((id) => this.saved.remove(id));
  }
}
