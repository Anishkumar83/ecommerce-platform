import { Component, computed, effect, ElementRef, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IconComponent } from '../../../../../src/app/shared/components/icon/icon.component';
import { linkOf } from '../core/links';
import { HomeSection, imageUrl } from '../core/models';

/** Banners that take turns. Size, speed and movement are set in the back office. Pointing at them, or reading them with the keyboard, stops the clock. */
@Component({
  selector: 'shop-banners',
  imports: [RouterLink, IconComponent],
  host: {
    '[class.wrap]': "content().width === 'PAGE'", '[style.--h.px]': 'content().height ?? 480', '[style.--per]': 'perView()',
    '(pointerenter)': 'resting.set(true)', '(pointerleave)': 'resting.set(false)', '(focusin)': 'resting.set(true)', '(focusout)': 'resting.set(false)',
  },
  template: `
    <section class="frame" aria-roledescription="carousel" [attr.aria-label]="section().title || 'Highlights'">
      <div #track class="track" [class.fade]="fades()" (scroll)="follow()">
        @for (b of banners(); track $index) {
          <article [class.now]="at() === $index" [class.light]="b.card.ink !== 'DARK'" [class]="'to-' + (b.card.align ?? 'LEFT').toLowerCase()" [attr.inert]="fades() && at() !== $index ? '' : null">
            <img [src]="url(b.card.imageReferenceId)" [alt]="b.card.alt ?? ''" [attr.loading]="$index ? 'lazy' : 'eager'" [style.object-position]="places[b.card.focus ?? 'CENTER']" />
            @if (b.card.headline || b.card.text || b.card.button) {
              <div class="words">
                @if (b.card.headline) { <h2>{{ b.card.headline }}</h2> }
                @if (b.card.text) { <p>{{ b.card.text }}</p> }
                @if (b.link && b.card.button) { <span class="btn btn-lg" [class.btn-signal]="b.card.ink !== 'DARK'" [class.btn-primary]="b.card.ink === 'DARK'">{{ b.card.button }}</span> }
              </div>
            }
            @if (b.link; as l) { <a [routerLink]="l.path" [queryParams]="l.params" [attr.aria-label]="b.card.button ? b.card.button + (b.card.headline ? ': ' + b.card.headline : '') : b.card.headline || b.card.alt || 'Open'"></a> }
          </article>
        }
      </div>
      @if (stops() > 1) {
        <div class="controls">
          <button type="button" class="round" aria-label="Previous" (click)="go(at() - 1)"><app-icon name="arrow-left" [size]="15" /></button>
          @for (n of dots(); track n) { <button type="button" class="dot" [attr.aria-label]="'Banner ' + (n + 1)" [attr.aria-current]="at() === n" (click)="go(n)"><i [style.animationDuration.s]="seconds()" [class.run]="at() === n && running()"></i></button> }
          @if (content().autoplay) { <button type="button" class="round" [attr.aria-label]="paused() ? 'Play' : 'Pause'" (click)="paused.set(!paused())"><app-icon [name]="paused() ? 'play' : 'pause'" [size]="13" /></button> }
          <button type="button" class="round" aria-label="Next" (click)="go(at() + 1)"><app-icon name="arrow-right" [size]="15" /></button>
        </div>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .frame { position: relative; }
    .track { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - (var(--per) - 1) * var(--space-4)) / var(--per)); gap: var(--space-4); overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
    .track.fade { display: grid; grid-template-columns: minmax(0, 1fr); overflow: hidden; } .fade article { grid-area: 1 / 1; opacity: 0; transition: opacity 1100ms ease; } .fade .now { opacity: 1; z-index: 1; }
    article { position: relative; display: flex; align-items: center; height: max(240px, min(var(--h), 50vh)); overflow: hidden; background: var(--bg-inset); scroll-snap-align: start; color: var(--on-powder); }
    article.light { color: #fff; background: var(--wine); }
    img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: scale 1400ms var(--swift); } article:hover img { scale: 1.03; }
    /* Words stay readable on any picture. */
    .words { position: relative; z-index: 2; display: grid; justify-items: start; gap: var(--space-3); max-width: min(460px, 100%); padding: var(--space-6) max(var(--space-8), (100% - var(--shop-width)) / 2); }
    .to-left::before, .to-right::before, .to-center::before { content: ''; position: absolute; inset: 0; z-index: 1; background: linear-gradient(90deg, rgba(20, 5, 12, 0.66), transparent 68%); }
    .to-right::before { background: linear-gradient(270deg, rgba(20, 5, 12, 0.66), transparent 68%); } .to-center::before { background: rgba(20, 5, 12, 0.4); }
    article:not(.light)::before { background: linear-gradient(90deg, rgba(255, 255, 255, 0.78), transparent 68%); } article.to-right:not(.light)::before { background: linear-gradient(270deg, rgba(255, 255, 255, 0.78), transparent 68%); } article.to-center:not(.light)::before { background: rgba(255, 255, 255, 0.55); }
    article:not(:has(.words))::before { display: none; }
    .to-right { justify-content: flex-end; } .to-right .words { justify-items: end; text-align: right; } .to-center { justify-content: center; } .to-center .words { justify-items: center; text-align: center; }
    h2, p { color: inherit; } h2 { font-size: clamp(1.5rem, 1.1rem + (1.5vw / var(--per)), 2.5rem); line-height: 1.1; text-wrap: balance; } p { font-size: 0.9375rem; line-height: 1.5; } .btn { height: 38px; padding-inline: 18px; font-size: var(--font-size-sm); }
    .now .words > * { animation: rise 760ms var(--swift) backwards; } .now .words > :nth-child(2) { animation-delay: 110ms; } .now .words > :nth-child(3) { animation-delay: 220ms; }
    @keyframes rise { from { opacity: 0; transform: translateY(16px); } }
    article > a { position: absolute; inset: 0; z-index: 3; } article > a:focus-visible { outline: 3px solid var(--powder); outline-offset: -6px; }
    .controls { position: absolute; inset: auto clamp(var(--space-4), 3vw, 44px) var(--space-5) auto; z-index: 4; display: flex; align-items: center; gap: var(--space-2); }
    .controls .round { width: 30px; height: 30px; background: rgba(255, 255, 255, 0.92); color: #1d0d14; }
    .dot { display: grid; align-items: center; width: 26px; height: 30px; padding: 0 2px; border: 0; background: none; cursor: pointer; }
    .dot::before { content: ''; grid-area: 1 / 1; height: 3px; background: rgba(255, 255, 255, 0.55); box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.12); } .dot i { grid-area: 1 / 1; width: 0; height: 3px; background: #fff; } .dot[aria-current='true'] i { width: 100%; }
    .dot i.run { animation: fill linear forwards; } @keyframes fill { from { width: 0; } to { width: 100%; } }
    @media (max-width: 860px) { .words { padding-inline: var(--space-4); } .to-left::before, .to-right::before { background: linear-gradient(90deg, rgba(20, 5, 12, 0.62), rgba(20, 5, 12, 0.3)); } article:not(.light).to-left::before, article:not(.light).to-right::before { background: rgba(255, 255, 255, 0.6); } .track { grid-auto-columns: calc(100% / min(var(--per), 1.15)); gap: var(--space-2); } .controls .round { display: none; } .controls { inset: auto 0 var(--space-2); justify-content: center; } }
    @media (prefers-reduced-motion: reduce) { .dot i.run { animation: none; width: 100%; } img, .fade article { transition: none; } }
  `],
})
export class BannersComponent {
  readonly section = input.required<HomeSection>();
  readonly content = computed(() => this.section().content);
  readonly banners = computed(() => (this.content().cards ?? []).map((card) => ({ card, link: linkOf(card) })));
  readonly perView = computed(() => Math.max(1, this.content().perView ?? 1));
  readonly fades = computed(() => this.content().effect === 'FADE' && this.perView() === 1);
  readonly seconds = computed(() => this.content().seconds ?? 6);
  /** Places to stop at. The last banners are in view together. */
  readonly stops = computed(() => Math.max(1, this.banners().length - this.perView() + 1));
  readonly dots = computed(() => Array.from({ length: this.stops() }, (_, i) => i));
  readonly at = signal(0);
  readonly paused = signal(false);
  readonly resting = signal(false);
  private readonly still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  readonly running = computed(() => !!this.content().autoplay && this.stops() > 1 && !this.paused() && !this.resting() && !this.still);
  readonly places = { LEFT: '0% 50%', CENTER: '50% 50%', RIGHT: '100% 50%' };
  readonly url = imageUrl;
  private readonly track = viewChild<ElementRef<HTMLElement>>('track');

  constructor() {
    effect((onCleanup) => {
      this.at(); // Every banner gets its full time, also after somebody chose it.
      if (!this.running()) return;
      const clock = setTimeout(() => !document.hidden && this.go(this.at() + 1), this.seconds() * 1000);
      const wake = () => !document.hidden && this.go(this.at() + 1);
      document.addEventListener('visibilitychange', wake);
      onCleanup(() => {
        clearTimeout(clock);
        document.removeEventListener('visibilitychange', wake);
      });
    });
  }

  go(to: number): void {
    const next = (to + this.stops()) % this.stops();
    this.at.set(next);
    const track = this.track()?.nativeElement;
    const card = track?.children[next] as HTMLElement | undefined;
    if (!track || !card || this.fades()) return;
    track.scrollTo({ left: card.offsetLeft - (track.children[0] as HTMLElement).offsetLeft, behavior: this.still ? 'instant' : 'smooth' });
  }

  /** Swiping counts, too. */
  follow(): void {
    const track = this.track()?.nativeElement;
    if (!track || this.fades() || track.children.length < 2) return;
    const step = (track.children[1] as HTMLElement).offsetLeft - (track.children[0] as HTMLElement).offsetLeft;
    const place = track.scrollLeft / step;
    // While it still glides, the banner it is on the way to counts.
    if (Math.abs(place - Math.round(place)) < 0.05) this.at.set(Math.min(this.stops() - 1, Math.round(place)));
  }
}
