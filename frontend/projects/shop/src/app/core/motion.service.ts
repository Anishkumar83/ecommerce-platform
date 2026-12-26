import { Injectable } from '@angular/core';

const still = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Movement that CSS alone cannot do. All of it is decoration: nothing waits for it. */
@Injectable({ providedIn: 'root' })
export class MotionService {
  private chosen: HTMLElement | null = null;

  /** Every button answers a press with a ripple from the finger. */
  ripples(): void {
    document.addEventListener('pointerdown', (event) => {
      const button = (event.target as Element).closest?.<HTMLElement>('.btn');
      if (!button || (button as HTMLButtonElement).disabled || still()) return;
      const box = button.getBoundingClientRect();
      const drop = document.createElement('span');
      drop.className = 'ripple';
      const size = Math.hypot(box.width, box.height) * 2;
      Object.assign(drop.style, { width: `${size}px`, height: `${size}px`, left: `${event.clientX - box.left}px`, top: `${event.clientY - box.top}px` });
      drop.addEventListener('animationend', () => drop.remove());
      button.append(drop);
    });
  }

  /** The picture that was clicked grows into the big picture of the next page. */
  travel(picture: Element | null | undefined): void {
    this.chosen?.style.removeProperty('view-transition-name');
    // A name may only be used once on a page, or the browser skips the whole transition.
    document.querySelectorAll<HTMLElement>('.stage-picture').forEach((el) => el.style.setProperty('view-transition-name', 'none'));
    this.chosen = (picture as HTMLElement) ?? null;
    this.chosen?.style.setProperty('view-transition-name', 'chosen');
  }

  /** A small copy of the picture drops into the bag. */
  toBag(picture: Element | null | undefined): void {
    const target = document.getElementById('bag-button');
    const image = picture?.querySelector('img');
    if (!target || !image || still()) return;
    const from = image.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const copy = image.cloneNode() as HTMLImageElement;
    const width = Math.min(from.width, 220);
    const height = width * 4 / 3;
    const left = from.left + (from.width - width) / 2;
    const top = Math.max(from.top + (from.height - height) / 2, 0);
    Object.assign(copy.style, { position: 'fixed', left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`, objectFit: 'cover', zIndex: '90', pointerEvents: 'none', boxShadow: 'var(--shadow-xl)' });
    copy.setAttribute('aria-hidden', 'true');
    document.body.append(copy);
    const x = to.left + to.width / 2 - left - width / 2;
    const y = to.top + to.height / 2 - top - height / 2;
    copy.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: `translate(${x * 0.35}px, ${y * 0.35 - 70}px) scale(0.55) rotate(-7deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${x}px, ${y}px) scale(0.06) rotate(10deg)`, opacity: 0.6 },
      ],
      { duration: 760, easing: 'cubic-bezier(.5, 0, .2, 1)' },
    ).finished.finally(() => copy.remove());
  }
}
