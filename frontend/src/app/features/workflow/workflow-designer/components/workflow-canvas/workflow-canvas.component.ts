import { Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { IconComponent } from '../../../../../shared/components/icon/icon.component';
import { LabelPipe } from '../../../../../shared/pipes/label.pipe';
import { StateConfig, StateType, TransitionConfig, WorkflowConfig } from '../../../models/workflow.models';
import { stateTypeInfo } from '../state-types';
import { CARD_H, CARD_W, cardRect, placeAt, placeLabel, Point, Rect, routeTransitions, toPath } from './canvas-geometry';

export interface CanvasTransitionItem {
  path: string;
  midX: number;
  midY: number;
  label: string;
  labelWidth: number;
  conditional: boolean;
  transition: TransitionConfig;
}

interface ContextMenu {
  x: number;
  y: number;
  state?: StateConfig;
  transition?: TransitionConfig;
}

const LABEL_H = 20;
const DRAG_THRESHOLD = 4;

@Component({
  selector: 'app-workflow-canvas',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div
      #area
      class="area"
      [class.has-grid]="showGrid()"
      [class.panning]="panning()"
      (pointerdown)="onCanvasDown($event)"
      (pointermove)="onMove($event)"
      (pointerup)="onUp($event)"
      (pointercancel)="cancelGesture()"
      (click)="onCanvasClick()"
      (contextmenu)="openMenu($event)"
      (scroll)="menu.set(null)"
    >
      <div class="extent" [style.width.px]="extent().width * zoom()" [style.height.px]="extent().height * zoom()">
        <div class="scaled" [style.transform]="'scale(' + zoom() + ')'">
          <svg [attr.width]="extent().width" [attr.height]="extent().height">
            <defs>
              <marker id="wf-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path class="arrow" d="M 0 1 L 9 5 L 0 9 z" />
              </marker>
              <marker id="wf-arrow-selected" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
                <path class="arrow selected" d="M 0 1 L 9 5 L 0 9 z" />
              </marker>
            </defs>

            @for (item of canvasTransitions(); track item.transition) {
              @let selected = selectedTransition() === item.transition;
              <g
                class="transition"
                [class.selected]="selected"
                (pointerdown)="$event.stopPropagation(); menu.set(null)"
                (click)="$event.stopPropagation(); transitionSelected.emit(item.transition)"
                (contextmenu)="openMenu($event, { transition: item.transition })"
              >
                <path class="hit" [attr.d]="item.path" />
                <path
                  class="line"
                  [class.conditional]="item.conditional"
                  [attr.d]="item.path"
                  [attr.marker-end]="selected ? 'url(#wf-arrow-selected)' : 'url(#wf-arrow)'"
                />
              </g>
            }
            <!-- Labels after every line, so no line runs across one -->
            @for (item of canvasTransitions(); track item.transition) {
              @if (item.label) {
                <g
                  class="transition-label"
                  [class.selected]="selectedTransition() === item.transition"
                  [attr.transform]="'translate(' + item.midX + ',' + item.midY + ')'"
                  (pointerdown)="$event.stopPropagation(); menu.set(null)"
                  (click)="$event.stopPropagation(); transitionSelected.emit(item.transition)"
                  (contextmenu)="openMenu($event, { transition: item.transition })"
                >
                  <rect [attr.x]="-item.labelWidth / 2" y="-10" [attr.width]="item.labelWidth" height="20" rx="3" />
                  <text y="4" text-anchor="middle">{{ item.label }}</text>
                </g>
              }
            }
            @if (linkPath(); as path) {
              <path class="line linking" [attr.d]="path" marker-end="url(#wf-arrow-selected)" />
            }
          </svg>

          @for (state of config()?.states ?? []; track state) {
            @let info = typeInfo(state.stateType);
            <div
              class="state"
              [class.selected]="selectedState() === state"
              [class.link-target]="linkTarget() === state"
              [style.left.px]="state.layout?.x ?? 40"
              [style.top.px]="state.layout?.y ?? 40"
              [style.--tone]="info.tone"
              (contextmenu)="openMenu($event, { state })"
            >
              <button
                type="button"
                class="card"
                [title]="state.stateName + ' · ' + info.label"
                [attr.aria-label]="state.stateName + ', ' + info.label"
                [attr.aria-pressed]="selectedState() === state"
                (pointerdown)="onStateDown(state, $event)"
                (click)="$event.stopPropagation(); onStateClick(state)"
              >
                <span class="title">
                  <span class="name">{{ state.stateName || state.stateCode }}</span>
                  <app-icon [name]="info.icon" />
                </span>
                <span class="code">{{ state.stateCode }}</span>
              </button>
              @if (!readOnly() && !isTerminal(state)) {
                <span class="port" title="Drag onto another state to connect" (pointerdown)="onPortDown(state, $event)"></span>
              }
            </div>
          }
        </div>
      </div>
    </div>

    @if (linkSource(); as source) {
      <p class="hint" role="status">Drop on a state to connect it from {{ source.stateName }}</p>
    }

    @if (menu(); as m) {
      <div class="menu" role="menu" [style.left.px]="m.x" [style.top.px]="m.y">
        @if (m.state; as state) {
          <button type="button" role="menuitem" (click)="menu.set(null); renameState.emit(state)"><app-icon name="edit" /> Rename</button>
          <button type="button" role="menuitem" (click)="menu.set(null); duplicateState.emit(state)"><app-icon name="copy" /> Duplicate</button>
          <button type="button" role="menuitem" class="danger" (click)="menu.set(null); deleteState.emit(state)"><app-icon name="trash" /> Delete state</button>
        } @else if (m.transition) {
          <button type="button" role="menuitem" class="danger" (click)="menu.set(null); deleteTransition.emit(m.transition)">
            <app-icon name="trash" /> Delete transition
          </button>
        } @else {
          @for (type of quickAdd; track type) {
            <button type="button" role="menuitem" (click)="menu.set(null); addState.emit(type)">
              <app-icon [name]="typeInfo(type).icon" /> Add {{ typeInfo(type).label.toLowerCase() }}
            </button>
          }
          <button type="button" role="menuitem" (click)="menu.set(null); autoAlign.emit()"><app-icon name="layers" /> Arrange states</button>
        }
      </div>
    }
  `,
  styles: [
    `
      :host { position: relative; display: block; min-width: 0; min-height: 0; overflow: hidden; }
      .area { width: 100%; height: 100%; overflow: auto; background-color: var(--canvas-bg); cursor: grab; user-select: none; }
      .area.has-grid { background-image: radial-gradient(var(--canvas-dots) 1px, transparent 1px); background-size: 24px 24px; background-attachment: local; }
      .area.panning { cursor: grabbing; }
      .extent { position: relative; overflow: hidden; }
      .scaled { position: absolute; inset: 0 auto auto 0; transform-origin: 0 0; }
      svg { display: block; }

      .line { fill: none; stroke: var(--border-hover); stroke-width: 1.5; pointer-events: none; }
      .line.conditional { stroke-dasharray: 5 4; }
      .line.linking { stroke: var(--color-primary); }
      .arrow { fill: var(--border-hover); }
      .arrow.selected { fill: var(--color-primary); }
      .hit { fill: none; stroke: transparent; stroke-width: 14; }
      .transition, .transition-label { cursor: pointer; }
      .transition:hover .line { stroke: var(--text-primary); }
      .transition.selected .line { stroke: var(--color-primary); stroke-width: 2.5; }
      .transition-label rect { fill: var(--canvas-bg); stroke: var(--border-default); }
      .transition-label text { fill: var(--text-secondary); font-family: var(--font-family); font-size: 12px; }
      .transition-label:hover rect { stroke: var(--border-hover); }
      .transition-label.selected rect { fill: var(--color-primary); stroke: var(--color-primary); }
      .transition-label.selected text { fill: var(--on-primary); }

      .state { position: absolute; width: 208px; height: 60px; }
      .card { display: flex; flex-direction: column; justify-content: center; gap: 2px; width: 100%; height: 100%; padding: 0 10px 0 12px; border: 1px solid var(--border-strong); border-left: 3px solid var(--tone); border-radius: var(--radius-md); background: var(--bg-surface); color: var(--text-primary); font: inherit; text-align: left; cursor: pointer; }
      .card:hover { border-color: var(--border-hover); border-left-color: var(--tone); }
      .state.selected .card, .state.link-target .card { border-color: var(--color-primary); border-left-color: var(--tone); box-shadow: 0 0 0 2px var(--color-primary); }
      .title { display: flex; align-items: center; justify-content: space-between; gap: 6px; }
      .title app-icon { color: var(--tone); }
      .name, .code { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .name { font-weight: 600; }
      .code { font-family: var(--font-mono); font-size: 12px; color: var(--text-muted); }
      .port { position: absolute; left: 50%; bottom: -12px; width: 24px; height: 24px; margin-left: -12px; cursor: crosshair; touch-action: none; }
      .port::after { content: ''; position: absolute; inset: 7px; border: 2px solid var(--border-hover); border-radius: 50%; background: var(--bg-surface); }
      .port:hover::after { inset: 5px; border-color: var(--color-primary); background: var(--color-primary); }

      .hint { position: absolute; top: 12px; left: 50%; transform: translateX(-50%); margin: 0; padding: 6px 12px; border: 1px solid var(--border-default); border-radius: var(--radius-md); background: var(--bg-surface-elevated); box-shadow: var(--shadow-md); font-size: var(--font-size-sm); pointer-events: none; }
      .menu { position: fixed; z-index: 1065; display: flex; flex-direction: column; min-width: 184px; padding: var(--space-1); border: 1px solid var(--border-default); border-radius: var(--radius-lg); background: var(--bg-surface-elevated); box-shadow: var(--shadow-lg); }
      .menu button { display: flex; align-items: center; gap: 10px; height: 32px; padding: 0 10px; border: 0; border-radius: var(--radius-sm); background: none; color: var(--text-primary); font: inherit; text-align: left; cursor: pointer; }
      .menu button:hover { background: var(--bg-surface-hover); }
      .menu app-icon { color: var(--text-muted); }
      .menu .danger, .menu .danger app-icon { color: var(--color-danger); }
    `,
  ],
  host: { '(document:pointerdown)': 'closeMenuOutside($event)', '(document:keydown.escape)': 'menu.set(null)' },
})
export class WorkflowCanvasComponent {
  readonly config = input<WorkflowConfig | null>(null, { alias: 'workflowConfig' });
  readonly selectedState = input<StateConfig | null>(null);
  readonly selectedTransition = input<TransitionConfig | null>(null);
  readonly zoom = input(1);
  readonly showGrid = input(true);
  readonly readOnly = input(false);

  readonly stateSelected = output<StateConfig>();
  readonly transitionSelected = output<TransitionConfig>();
  readonly selectionCleared = output<void>();
  readonly stateMoved = output<StateConfig>();
  readonly connect = output<{ from: StateConfig; to: StateConfig }>();
  readonly addState = output<StateType>();
  readonly deleteState = output<StateConfig>();
  readonly duplicateState = output<StateConfig>();
  readonly renameState = output<StateConfig>();
  readonly deleteTransition = output<TransitionConfig>();
  readonly autoAlign = output<void>();

  private readonly area = viewChild.required<ElementRef<HTMLElement>>('area');
  private readonly labelPipe = new LabelPipe();

  readonly typeInfo = stateTypeInfo;
  readonly quickAdd: StateType[] = ['INPUT', 'SYSTEM_TASK', 'DECISION'];

  /** Positions are changed in place while dragging, so lines are redrawn when this ticks. */
  readonly layoutRevision = signal(0);
  readonly menu = signal<ContextMenu | null>(null);
  readonly panning = signal(false);
  readonly linkSource = signal<StateConfig | null>(null);
  readonly linkTarget = signal<StateConfig | null>(null);
  private readonly linkPoint = signal<Point>({ x: 0, y: 0 });

  private gesture:
    | { kind: 'move'; state: StateConfig; offset: Point; start: Point }
    | { kind: 'pan'; start: Point; scroll: Point }
    | { kind: 'link'; state: StateConfig; start: Point }
    | null = null;
  private moved = false;

  readonly canvasTransitions = computed<CanvasTransitionItem[]>(() => {
    this.layoutRevision();
    const states = this.config()?.states ?? [];
    const cards = states.map(cardRect);
    const labels: Rect[] = [];
    const byCode = new Map(states.map(s => [s.stateCode, s]));

    return routeTransitions(states).map(({ transition, from, points }) => {
      const label = this.labelFor(transition, byCode.get(from));
      const labelWidth = Math.round(label.length * 6.4 + 14);
      const mid = placeLabel(points, label ? labelWidth : 1, LABEL_H, cards, labels);
      if (label) {
        labels.push({ left: mid.x - labelWidth / 2, right: mid.x + labelWidth / 2, top: mid.y - 10, bottom: mid.y + 10 });
      }
      return {
        path: toPath(points),
        midX: mid.x,
        midY: mid.y,
        label,
        labelWidth,
        conditional: this.hasCondition(transition),
        transition,
      };
    });
  });

  readonly extent = computed(() => {
    this.layoutRevision();
    const cards = (this.config()?.states ?? []).map(cardRect);
    return {
      width: Math.max(320, ...cards.map(c => c.right + 72)),
      height: Math.max(240, ...cards.map(c => c.bottom + 72)),
    };
  });

  readonly linkPath = computed(() => {
    const source = this.linkSource();
    if (!source) return null;
    const card = cardRect(source);
    const to = this.linkPoint();
    return `M ${card.left + CARD_W / 2} ${card.bottom} L ${to.x} ${to.y}`;
  });

  /** Zoom at which every state is visible, or null before the canvas has a size. */
  fitZoom(): number | null {
    const el = this.area().nativeElement;
    if (!el.clientWidth || !el.clientHeight) return null;
    const { width, height } = this.extent();
    const fit = Math.min(1, el.clientWidth / width, el.clientHeight / height);
    return Math.max(0.3, Math.floor(fit * 100) / 100);
  }

  /** Top-left position that puts a new card in the middle of what is on screen. */
  visibleCentre(): Point {
    const el = this.area().nativeElement;
    return {
      x: (el.scrollLeft + el.clientWidth / 2) / this.zoom() - CARD_W / 2,
      y: (el.scrollTop + el.clientHeight / 2) / this.zoom() - CARD_H / 2,
    };
  }

  scrollToStart(): void {
    const el = this.area().nativeElement;
    el.scrollLeft = 0;
    el.scrollTop = 0;
  }

  isTerminal(state: StateConfig): boolean {
    return state.stateType === 'TERMINAL_SUCCESS' || state.stateType === 'TERMINAL_REJECT';
  }

  // Pointer gestures: drag a card, drag from a port, or drag the background to pan.
  // Touch keeps native scrolling, and a tap still selects.

  onStateDown(state: StateConfig, event: PointerEvent): void {
    if (event.button !== 0 || event.pointerType === 'touch') return;
    event.stopPropagation();
    this.menu.set(null);
    this.moved = false;
    const at = this.toCanvas(event);
    const card = cardRect(state);
    this.gesture = this.readOnly()
      ? null
      : { kind: 'move', state, offset: { x: at.x - card.left, y: at.y - card.top }, start: { x: event.clientX, y: event.clientY } };
  }

  onPortDown(state: StateConfig, event: PointerEvent): void {
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    this.menu.set(null);
    this.moved = false;
    this.gesture = { kind: 'link', state, start: { x: event.clientX, y: event.clientY } };
    this.linkPoint.set(this.toCanvas(event));
    this.linkSource.set(state);
  }

  onCanvasDown(event: PointerEvent): void {
    if (event.button !== 0 || event.pointerType === 'touch') return;
    this.moved = false;
    const el = this.area().nativeElement;
    this.gesture = {
      kind: 'pan',
      start: { x: event.clientX, y: event.clientY },
      scroll: { x: el.scrollLeft, y: el.scrollTop },
    };
  }

  onMove(event: PointerEvent): void {
    const g = this.gesture;
    if (!g) return;
    const dx = event.clientX - g.start.x;
    const dy = event.clientY - g.start.y;
    if (!this.moved) {
      if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return;
      this.moved = true;
      this.area().nativeElement.setPointerCapture(event.pointerId);
    }

    const at = this.toCanvas(event);
    if (g.kind === 'move') {
      placeAt(g.state, at.x - g.offset.x, at.y - g.offset.y);
      this.layoutRevision.update(r => r + 1);
    } else if (g.kind === 'link') {
      this.linkPoint.set(at);
      const target = this.stateAt(at);
      this.linkTarget.set(target === g.state ? null : target);
    } else {
      this.panning.set(true);
      const el = this.area().nativeElement;
      el.scrollLeft = g.scroll.x - dx;
      el.scrollTop = g.scroll.y - dy;
    }
  }

  onUp(event: PointerEvent): void {
    const g = this.gesture;
    if (g && this.moved) {
      if (g.kind === 'move') {
        this.stateMoved.emit(g.state);
      } else if (g.kind === 'link') {
        const to = this.stateAt(this.toCanvas(event));
        if (to && to !== g.state) this.connect.emit({ from: g.state, to });
      }
    }
    this.cancelGesture();
  }

  cancelGesture(): void {
    this.gesture = null;
    this.panning.set(false);
    this.linkSource.set(null);
    this.linkTarget.set(null);
  }

  onStateClick(state: StateConfig): void {
    if (this.moved) {
      this.moved = false;
      return;
    }
    this.menu.set(null);
    this.stateSelected.emit(state);
  }

  onCanvasClick(): void {
    // The click that ends a drag lands here too, and must not clear the selection.
    if (this.moved) {
      this.moved = false;
      return;
    }
    this.selectionCleared.emit();
  }

  openMenu(event: MouseEvent, target: { state?: StateConfig; transition?: TransitionConfig } = {}): void {
    if (this.readOnly()) return;
    event.preventDefault();
    event.stopPropagation();
    this.cancelGesture();
    if (target.state) this.stateSelected.emit(target.state);
    if (target.transition) this.transitionSelected.emit(target.transition);
    this.menu.set({
      x: Math.min(window.innerWidth - 200, event.clientX),
      y: Math.min(window.innerHeight - 160, event.clientY),
      ...target,
    });
  }

  closeMenuOutside(event: Event): void {
    if (this.menu() && !(event.target as HTMLElement).closest?.('.menu')) this.menu.set(null);
  }

  private stateAt(point: Point): StateConfig | null {
    const states = this.config()?.states ?? [];
    for (let i = states.length - 1; i >= 0; i--) {
      const c = cardRect(states[i]);
      if (point.x >= c.left && point.x <= c.right && point.y >= c.top && point.y <= c.bottom) return states[i];
    }
    return null;
  }

  private toCanvas(event: PointerEvent): Point {
    const el = this.area().nativeElement;
    const box = el.getBoundingClientRect();
    return {
      x: (event.clientX - box.left + el.scrollLeft) / this.zoom(),
      y: (event.clientY - box.top + el.scrollTop) / this.zoom(),
    };
  }

  private hasCondition(t: TransitionConfig): boolean {
    return !!t.condition?.conditionType && t.condition.conditionType !== 'ALWAYS_TRUE';
  }

  /** The button people press, or that a condition decides. Automatic transitions have no label. */
  private labelFor(t: TransitionConfig, from?: StateConfig): string {
    if (t.actionCode && t.actionCode !== '*') {
      const name = from?.actions?.find(a => a.actionCode === t.actionCode)?.actionName || this.labelPipe.transform(t.actionCode);
      return name.length > 32 ? `${name.slice(0, 31)}…` : name;
    }
    return this.hasCondition(t) ? 'If condition met' : '';
  }
}
