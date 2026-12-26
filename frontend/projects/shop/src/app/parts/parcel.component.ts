import { Component } from '@angular/core';

/** The order is in: a box closes and a ribbon is tied around it. */
@Component({
  selector: 'shop-parcel',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 200 190">
      <path class="box" d="M34 82h132v92H34z" />
      <path class="lid" d="M26 60h148v26H26z" />
      <path class="ribbon up" pathLength="1" d="M100 174V60" />
      <path class="ribbon round" pathLength="1" d="M34 128h132" />
      <path class="bow" pathLength="1" d="M100 60C70 62 52 42 62 28s36 4 38 32c2-28 28-46 38-32s-8 34-38 32M100 60l-20 22M100 60l20 22" />
    </svg>
  `,
  styles: [
    `
      :host { display: block; width: 190px; }
      svg { width: 100%; overflow: visible; }
      .box { fill: var(--color-primary); } .lid { fill: var(--color-primary-hover); transform-origin: 26px 86px; animation: close 800ms 200ms var(--drape) backwards; }
      .box { animation: land 600ms var(--swift) backwards; }
      .ribbon, .bow { fill: none; stroke: var(--powder); stroke-width: 9; stroke-dasharray: 1; }
      .bow { stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
      .up { animation: draw 420ms 1000ms ease-out backwards; } .round { animation: draw 420ms 1250ms ease-out backwards; } .bow { animation: draw 1000ms 1600ms ease-in-out backwards; }
      @keyframes land { from { opacity: 0; transform: translateY(-50px); } }
      @keyframes close { from { opacity: 0; transform: translateY(-46px) rotate(-24deg); } }
      @keyframes draw { from { stroke-dashoffset: 1; stroke-opacity: 0; } 1% { stroke-opacity: 1; } to { stroke-dashoffset: 0; } }
    `,
  ],
})
export class ParcelComponent {}
