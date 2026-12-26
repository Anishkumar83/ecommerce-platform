import { afterRenderEffect, Component, computed, ElementRef, input, output, signal, untracked, viewChild } from '@angular/core';
import { NetworkEdge, NetworkNode } from '../../../core/models/party.models';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { LabelPipe } from '../../../shared/pipes/label.pipe';
import { CARD_H, CARD_W, layoutNetwork } from './network-layout';
import { familyIndex, RELATION_FAMILIES, relationLabel } from './relation-types';

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 2;
/** Below this the text is too small to read, so show part of the graph instead of all of it. */
const MIN_FIT = 0.7;
const EDGE = 24;

/** Parties as cards, links as labelled arrows. Drag to move, wheel or buttons to zoom. */
@Component({
  selector: 'app-network-graph',
  standalone: true,
  imports: [IconComponent, LabelPipe],
  template: `
    <div
      #canvas
      class="canvas"
      [class.dragging]="dragging()"
      (wheel)="onWheel($event)"
      (pointerdown)="onPointerDown($event)"
      (pointermove)="onPointerMove($event)"
      (pointerup)="onPointerEnd()"
      (pointercancel)="onPointerEnd()"
      (scroll)="canvas.scrollTo(0, 0)"
    >
      <div class="world" [style.transform]="transform()">
        <svg [attr.width]="layout().width" [attr.height]="layout().height" aria-hidden="true">
          <defs>
            @for (family of families; track $index) {
              <marker
                [attr.id]="'net-arrow-' + $index"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="7"
                markerHeight="7"
                markerUnits="userSpaceOnUse"
                orient="auto"
              >
                <path d="M0 0.5 10 5 0 9.5z" [style.fill]="family.colour" />
              </marker>
            }
          </defs>
          @for (link of links(); track link.id) {
            <path
              class="link"
              [class.dim]="link.dim"
              [attr.d]="link.path"
              [style.stroke]="link.colour"
              [attr.marker-end]="link.marker"
            />
          }
        </svg>

        @for (link of links(); track link.id) {
          <span
            class="link-label"
            [class.dim]="link.dim"
            [style.left.px]="link.labelX"
            [style.top.px]="link.labelY"
            [style.border-color]="link.colour"
            >{{ link.label }}</span
          >
        }

        @for (card of cards(); track card.id) {
          <button
            type="button"
            class="node"
            [class.dim]="card.dim"
            [class.selected]="card.id === selectedRef()"
            [style.left.px]="card.x"
            [style.top.px]="card.y"
            [attr.aria-pressed]="card.id === selectedRef()"
            [title]="card.node.displayName"
            (click)="onNodeClick(card.id)"
            (focus)="reveal(card.id)"
            (pointerenter)="hovered.set(card.id)"
            (pointerleave)="hovered.set(null)"
          >
            <span class="node-name">{{ card.node.displayName }}</span>
            <span class="node-role">{{ card.node.primaryRole | label }}, {{ card.node.typeCode | label }}</span>
          </button>
        }
      </div>
    </div>

    <div class="zoom" role="group" aria-label="Zoom">
      <button type="button" class="btn-icon" aria-label="Zoom in" title="Zoom in" (click)="zoomBy(1.25)"><app-icon name="plus" /></button>
      <button type="button" class="btn-icon" aria-label="Zoom out" title="Zoom out" (click)="zoomBy(0.8)"><app-icon name="minus" /></button>
      <button type="button" class="btn-icon" aria-label="Show whole network" title="Show whole network" (click)="fit(true)"><app-icon name="maximize" /></button>
    </div>
  `,
  styles: [
    `
      :host { position: relative; display: block; min-width: 0; height: 100%; }
      .canvas { position: absolute; inset: 0; overflow: hidden; background: var(--canvas-bg); cursor: grab; touch-action: none; }
      .canvas.dragging { cursor: grabbing; user-select: none; }
      .world { position: absolute; transform-origin: 0 0; }
      svg { display: block; overflow: visible; }
      .link { fill: none; stroke-width: 1.75; }
      .link, .link-label, .node { transition: opacity var(--transition-fast); }
      .link-label { position: absolute; translate: -50% -50%; padding: 0 5px; border: 1px solid; border-radius: var(--radius-sm); background: var(--bg-surface); color: var(--text-secondary); font-size: var(--font-size-sm); line-height: 18px; white-space: nowrap; pointer-events: none; }
      .node { position: absolute; display: flex; flex-direction: column; justify-content: center; width: ${CARD_W}px; height: ${CARD_H}px; padding: 0 9px; border: 1px solid var(--border-strong); border-radius: var(--radius-lg); background: var(--bg-surface); color: var(--text-primary); font: inherit; text-align: left; cursor: pointer; }
      .node:hover { border-color: var(--border-hover); }
      .node.selected { border-color: var(--color-primary); box-shadow: 0 0 0 1px var(--color-primary); }
      .node-name, .node-role { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .node-name { font-size: var(--font-size-md); font-weight: 550; line-height: 1.3; }
      .node-role { font-size: var(--font-size-sm); line-height: 1.3; color: var(--text-muted); }
      .link.dim, .link-label.dim { opacity: 0.12; }
      .node.dim { opacity: 0.45; }
      .zoom { position: absolute; right: var(--space-3); bottom: var(--space-3); display: flex; flex-direction: column; border: 1px solid var(--border-default); border-radius: var(--radius-md); background: var(--bg-surface); }
    `,
  ],
})
export class NetworkGraphComponent {
  readonly nodes = input.required<NetworkNode[]>();
  readonly edges = input.required<NetworkEdge[]>();
  readonly selectedRef = input<string | null>(null);
  /** Party to keep in view when the whole network does not fit. */
  readonly centreRef = input<string>('');
  readonly nodeSelect = output<string>();

  readonly families = RELATION_FAMILIES;
  readonly hovered = signal<string | null>(null);
  readonly dragging = signal<boolean>(false);
  private readonly view = signal({ x: 0, y: 0, zoom: 1 });
  private readonly canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');
  private grab: { x: number; y: number; viewX: number; viewY: number } | null = null;
  private moved = false;

  readonly layout = computed(() =>
    layoutNetwork(
      this.nodes().map((n) => n.referenceId),
      this.edges().map((e) => ({
        id: e.referenceId,
        from: e.fromPartyReferenceId,
        to: e.toPartyReferenceId,
        label: relationLabel(e.relationCode),
      })),
    ),
  );

  /** The hovered or selected party and everything it links to. Null when nothing is in focus. */
  private readonly focus = computed(() => {
    const ref = this.hovered() ?? this.selectedRef();
    if (!ref || !this.nodes().some((n) => n.referenceId === ref)) return null;
    const near = new Set([ref]);
    for (const e of this.edges()) {
      if (e.fromPartyReferenceId === ref) near.add(e.toPartyReferenceId);
      if (e.toPartyReferenceId === ref) near.add(e.fromPartyReferenceId);
    }
    return { ref, near };
  });

  readonly links = computed(() => {
    const byId = new Map(this.edges().map((e) => [e.referenceId, e]));
    const focus = this.focus();
    return this.layout().links.map((l) => {
      const edge = byId.get(l.id)!;
      const family = familyIndex(edge.relationCode);
      return {
        ...l,
        label: relationLabel(edge.relationCode),
        colour: RELATION_FAMILIES[family].colour,
        marker: `url(#net-arrow-${family})`,
        dim: !!focus && edge.fromPartyReferenceId !== focus.ref && edge.toPartyReferenceId !== focus.ref,
      };
    });
  });

  readonly cards = computed(() => {
    const byId = new Map(this.nodes().map((n) => [n.referenceId, n]));
    const focus = this.focus();
    return this.layout().nodes.map((n) => ({ ...n, node: byId.get(n.id)!, dim: !!focus && !focus.near.has(n.id) }));
  });

  readonly transform = computed(() => {
    const { x, y, zoom } = this.view();
    return `translate(${x}px, ${y}px) scale(${zoom})`;
  });

  constructor() {
    afterRenderEffect(() => {
      this.layout();
      untracked(() => this.fit());
    });
    // The side panel narrows the canvas, which can push the selected card out of view.
    afterRenderEffect(() => {
      const ref = this.selectedRef();
      if (ref) untracked(() => this.reveal(ref));
    });
  }

  /** Show the whole network, or as much as stays readable unless `all` is set. */
  fit(all = false): void {
    const { clientWidth: w, clientHeight: h } = this.canvas().nativeElement;
    const layout = this.layout();
    if (!w || !h || !layout.width) return;

    const whole = Math.min(1, (w - 2 * EDGE) / layout.width, (h - 2 * EDGE) / layout.height);
    const zoom = Math.max(whole, all ? MIN_ZOOM : MIN_FIT);
    const middle = (size: number, room: number) => (room - size * zoom) / 2;
    let x = middle(layout.width, w);
    let y = middle(layout.height, h);
    if (whole < zoom) {
      const centre = layout.nodes.find((n) => n.id === this.centreRef()) ?? layout.nodes[0];
      if (x < 0) x = w / 2 - (centre.x + CARD_W / 2) * zoom;
      if (y < 0) y = Math.min(EDGE, h / 2 - (centre.y + CARD_H / 2) * zoom);
    }
    this.view.set({ x, y, zoom });
  }

  zoomBy(factor: number): void {
    const { clientWidth, clientHeight } = this.canvas().nativeElement;
    this.zoomAt(clientWidth / 2, clientHeight / 2, factor);
  }

  /** Move the view just enough to show a card. */
  reveal(id: string): void {
    const card = this.layout().nodes.find((n) => n.id === id);
    const { clientWidth, clientHeight } = this.canvas().nativeElement;
    if (!card || !clientWidth || this.grab) return;
    const { x, y, zoom } = this.view();
    const shift = (start: number, size: number, room: number) =>
      start < EDGE ? EDGE - start : Math.min(0, room - EDGE - (start + size));
    this.view.set({
      zoom,
      x: x + shift(x + card.x * zoom, CARD_W * zoom, clientWidth),
      y: y + shift(y + card.y * zoom, CARD_H * zoom, clientHeight),
    });
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    const box = this.canvas().nativeElement.getBoundingClientRect();
    const step = event.deltaMode === 1 ? event.deltaY * 33 : event.deltaY;
    this.zoomAt(event.clientX - box.left, event.clientY - box.top, Math.exp(-step * 0.0015));
  }

  onPointerDown(event: PointerEvent): void {
    this.moved = false;
    if (event.button !== 0) return;
    const { x, y } = this.view();
    this.grab = { x: event.clientX, y: event.clientY, viewX: x, viewY: y };
  }

  onPointerMove(event: PointerEvent): void {
    if (!this.grab) return;
    const dx = event.clientX - this.grab.x;
    const dy = event.clientY - this.grab.y;
    if (!this.moved && Math.hypot(dx, dy) < 4) return;
    if (!this.moved) {
      this.moved = true;
      this.dragging.set(true);
      this.canvas().nativeElement.setPointerCapture(event.pointerId);
    }
    this.view.update((v) => ({ ...v, x: this.grab!.viewX + dx, y: this.grab!.viewY + dy }));
  }

  onPointerEnd(): void {
    this.grab = null;
    this.dragging.set(false);
  }

  onNodeClick(id: string): void {
    // A drag that starts on a card ends with a click on it.
    if (this.moved) {
      this.moved = false;
      return;
    }
    this.nodeSelect.emit(id);
  }

  private zoomAt(px: number, py: number, factor: number): void {
    this.view.update((v) => {
      const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom * factor));
      const ratio = zoom / v.zoom;
      return { zoom, x: px - (px - v.x) * ratio, y: py - (py - v.y) * ratio };
    });
  }
}
