import { afterNextRender, Component, computed, effect, ElementRef, inject, Injector, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { AccountService } from '../core/account.service';
import { Category } from '../core/models';
import { ShopService } from '../core/shop.service';
import { PictureComponent } from './product-picture.component';

/** The categories on a phone. A category with subcategories slides its own page in from the right. */
@Component({
  selector: 'shop-menu',
  imports: [RouterLink, IconComponent, PictureComponent],
  template: `
    <div class="level" [class.behind]="inside()" [attr.inert]="inside() ? '' : null">
      <ul class="lines">
        @for (c of categories(); track c.referenceId) {
          <li [style.--i]="$index">
            @if (c.children.length) {
              <button type="button" [attr.data-category]="c.referenceId" (click)="enter(c)">{{ c.name }}<app-icon name="chevron-right" [size]="22" /></button>
            } @else {
              <a routerLink="/search" [queryParams]="{ category: c.referenceId }">{{ c.name }}</a>
            }
          </li>
        }
        <li [style.--i]="categories().length"><a routerLink="/search">Everything</a></li>
      </ul>
      <p>
        @if (account.signedIn()) { <a routerLink="/profile">Profile</a> } @else { <a routerLink="/sign-in">Sign in</a> }
        <a routerLink="/orders">Your orders</a><a routerLink="/saved">Saved</a>
      </p>
    </div>
    <div class="level next" [class.in]="inside()" [attr.inert]="inside() ? null : ''">
      @if (chosen(); as c) {
        <button type="button" class="back" (click)="leave()"><app-icon name="arrow-left" [size]="20" />All categories</button>
        <h3>{{ c.name }}</h3>
        @for (key of [c.referenceId]; track key) {
          <ul class="lines small">
            <li style="--i: 0"><a routerLink="/search" [queryParams]="{ category: c.referenceId }"><shop-picture [image]="pictures()[c.referenceId]" [eager]="true" />All {{ c.name.toLowerCase() }}</a></li>
            @for (child of c.children; track child.referenceId) {
              <li [style.--i]="$index + 1"><a routerLink="/search" [queryParams]="{ category: child.referenceId }"><shop-picture [image]="pictures()[child.referenceId]" [eager]="true" />{{ child.name }}</a></li>
            }
            @for (r of c.related ?? []; track r.referenceId) {
              <li [style.--i]="c.children.length + $index + 1"><a routerLink="/search" [queryParams]="{ category: r.referenceId, options: 'AUDIENCE-' + c.audienceCode }"><shop-picture [image]="pictures()[r.referenceId]" [eager]="true" />{{ r.name }}</a></li>
            }
          </ul>
        }
      }
    </div>
  `,
  styles: [
    `
      :host { position: relative; display: block; flex: 1; min-height: 0; overflow: hidden; }
      .level { position: absolute; inset: 0; overflow-y: auto; padding: var(--space-3) var(--space-5) var(--space-8); background: var(--bg-surface); transition: transform 520ms var(--drape), opacity 520ms; }
      .behind { transform: translateX(-28%); opacity: 0.3; }
      .next { transform: translateX(101%); } .next.in { transform: none; }
      li { border-bottom: 1px solid var(--border-subtle); }
      li a, li button { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 48px; padding: 0; border: 0; background: none; color: var(--text-primary); font: 500 1rem/1.3 var(--font-family); text-align: left; cursor: pointer; animation: rise 560ms calc(80ms + var(--i) * 40ms) var(--swift) backwards; }
      li app-icon { color: var(--color-primary); }
      .small a { justify-content: flex-start; gap: var(--space-4); padding-block: 6px; }
      .small shop-picture { flex: none; width: 40px; aspect-ratio: 1; }
      p { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-6); margin-top: var(--space-6); } p a { padding-block: 10px; color: var(--text-secondary); }
      .back { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 48px; padding: 0; border: 0; background: none; color: var(--color-primary); font: inherit; cursor: pointer; }
      h3 { margin-block: var(--space-2) var(--space-3); font: 400 1.5rem/1.2 var(--font-display); }
      @keyframes rise { from { opacity: 0; transform: translateY(30px); } }
    `,
  ],
})
export class MenuComponent {
  private readonly shop = inject(ShopService);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly account = inject(AccountService);
  readonly categories = input.required<Category[]>();
  /** Stays set while its page slides away again. */
  readonly chosen = signal<Category | null>(null);
  readonly inside = signal(false);
  readonly pictures = signal<Record<string, string | undefined>>({});
  private readonly wanted = computed(() => {
    const c = this.chosen();
    return c ? [...[c, ...c.children].map(({ referenceId }) => ({ referenceId, audience: null })), ...(c.related ?? []).map(({ referenceId }) => ({ referenceId, audience: c.audienceCode }))] : [];
  });

  constructor() {
    effect(() => {
      const wanted = this.wanted();
      untracked(() => {
        for (const { referenceId, audience } of wanted) {
          this.shop.cover(referenceId, audience).subscribe({
            next: (picture) => this.pictures.update((all) => ({ ...all, [referenceId]: picture })),
            error: () => undefined, // The names are what matters here.
          });
        }
      });
    });
  }

  enter(category: Category): void {
    this.chosen.set(category);
    this.inside.set(true);
    this.focus('.back');
  }

  leave(): void {
    this.inside.set(false);
    this.focus(`[data-category="${this.chosen()?.referenceId}"]`);
  }

  private focus(selector: string): void {
    // Without preventScroll, the browser would scroll the page that is still sliding in.
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }), { injector: this.injector });
  }
}
