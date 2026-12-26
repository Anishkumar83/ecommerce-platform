import { StateConfig, TransitionConfig } from '../../../models/workflow.models';

export const CARD_W = 208;
export const CARD_H = 60;
const LANE_GAP = 64;
const ROW_GAP = 80;
const COLUMN_GAP = 168;
const MARGIN = 40;
const ROWS_PER_COLUMN = 5;
const STUB = 28;
/** Where on a side a line may meet a card, so lines in and out need not share a spot. */
const SIDE_PORTS = [[0, 0], [0, 16], [16, 0], [0, -16], [-16, 0]];

export interface Point { x: number; y: number }
export interface Rect { left: number; top: number; right: number; bottom: number }

export function cardRect(state: StateConfig): Rect {
  const left = state.layout?.x ?? MARGIN;
  const top = state.layout?.y ?? MARGIN;
  return { left, top, right: left + CARD_W, bottom: top + CARD_H };
}

export function placeAt(state: StateConfig, x: number, y: number): void {
  state.layout = { x: Math.max(8, Math.round(x)), y: Math.max(8, Math.round(y)), width: CARD_W, height: CARD_H };
}

function overlapArea(a: Rect, b: Rect, margin = 0): number {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left) + margin;
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) + margin;
  return w > 0 && h > 0 ? w * h : 0;
}

/** Moves down and right from a wanted position until the card touches no other. */
export function freeSpot(states: StateConfig[], x: number, y: number): Point {
  const taken = states.map(cardRect);
  for (let step = 0; step < 60; step++) {
    const rect = { left: x, top: y, right: x + CARD_W, bottom: y + CARD_H };
    if (!taken.some(t => overlapArea(rect, t, 12) > 0)) break;
    y += 24;
    x += 8;
  }
  return { x, y };
}

/**
 * True for layouts that were not made with this canvas: a state has no position,
 * or no card size was ever stored and cards of the current size would overlap.
 */
export function needsArranging(states: StateConfig[]): boolean {
  if (states.some(s => !s.layout)) return true;
  if (states.some(s => s.layout?.width)) return false;
  const rects = states.map(cardRect);
  return rects.some((a, i) => rects.some((b, j) => j > i && overlapArea(a, b, 12) > 0));
}

/** Layered layout that reads top to bottom, then continues in the next column. */
export function arrangeStates(states: StateConfig[], initialState: string): void {
  const byCode = new Map(states.map(s => [s.stateCode, s]));
  const visited = new Set<string>();
  const onPath = new Set<string>();
  const layer = new Map<string, number>();
  const parents = new Map<string, string[]>();
  const forward = new Map<string, string[]>();
  const ordered: string[] = [];
  let base = 0;

  const roots = [initialState, ...states.map(s => s.stateCode)].filter(code => byCode.has(code));
  for (const root of roots) {
    if (visited.has(root)) continue;
    const postorder: string[] = [];
    const visit = (code: string): void => {
      visited.add(code);
      onPath.add(code);
      const targets = (byCode.get(code)?.transitions ?? [])
        .map(t => t.toState)
        .filter(to => byCode.has(to) && !onPath.has(to));
      forward.set(code, targets);
      for (const to of [...targets].reverse()) if (!visited.has(to)) visit(to);
      onPath.delete(code);
      postorder.push(code);
    };
    visit(root);
    for (const code of postorder.reverse()) {
      ordered.push(code);
      if (!layer.has(code)) layer.set(code, base);
      for (const to of forward.get(code) ?? []) {
        layer.set(to, Math.max(layer.get(to) ?? base, (layer.get(code) ?? base) + 1));
        parents.set(to, [...(parents.get(to) ?? []), code]);
      }
    }
    base = Math.max(...layer.values()) + 1;
  }

  const layers: string[][] = [];
  for (const code of ordered) (layers[layer.get(code) ?? 0] ??= []).push(code);
  const filled = layers.filter(Boolean);
  const columns = Math.ceil(filled.length / ROWS_PER_COLUMN);
  const rows = Math.ceil(filled.length / Math.max(columns, 1));

  const lane = new Map<string, number>();
  let columnX = MARGIN;
  for (let start = 0; start < filled.length; start += rows) {
    let lanes = 1;
    filled.slice(start, start + rows).forEach((codes, row) => {
      const taken = new Set<number>();
      const wanted = (code: string): number =>
        row === 0 ? 0 : Math.min(...(parents.get(code) ?? []).map(p => lane.get(p) ?? 0), 99) % 99;
      for (const code of [...codes].sort((a, b) => wanted(a) - wanted(b))) {
        let l = wanted(code);
        while (taken.has(l)) l++;
        taken.add(l);
        lane.set(code, l);
        lanes = Math.max(lanes, l + 1);
        placeAt(byCode.get(code)!, columnX + l * (CARD_W + LANE_GAP), MARGIN + row * (CARD_H + ROW_GAP));
      }
    });
    columnX += lanes * CARD_W + (lanes - 1) * LANE_GAP + COLUMN_GAP;
  }
}

type Segment = [Point, Point];
const segments = (points: Point[]): Segment[] => points.slice(1).map((p, i) => [points[i], p]);

function crosses([a, b]: Segment, r: Rect, margin: number): boolean {
  return (
    Math.max(a.x, b.x) > r.left - margin &&
    Math.min(a.x, b.x) < r.right + margin &&
    Math.max(a.y, b.y) > r.top - margin &&
    Math.min(a.y, b.y) < r.bottom + margin
  );
}

function sharedLength([a, b]: Segment, [c, d]: Segment): number {
  if (a.x === b.x && c.x === d.x && Math.abs(a.x - c.x) < 6)
    return Math.max(0, Math.min(Math.max(a.y, b.y), Math.max(c.y, d.y)) - Math.max(Math.min(a.y, b.y), Math.min(c.y, d.y)));
  if (a.y === b.y && c.y === d.y && Math.abs(a.y - c.y) < 6)
    return Math.max(0, Math.min(Math.max(a.x, b.x), Math.max(c.x, d.x)) - Math.max(Math.min(a.x, b.x), Math.min(c.x, d.x)));
  return 0;
}

const length = ([a, b]: Segment): number => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

function candidateRoutes(s: Rect, t: Rect, others: Rect[]): Point[][] {
  const sx = (s.left + s.right) / 2;
  const tx = (t.left + t.right) / 2;
  const sy = (s.top + s.bottom) / 2;
  const ty = (t.top + t.bottom) / 2;
  const routes: Point[][] = [];

  if (t.top - s.bottom >= 20) {
    if (Math.abs(sx - tx) < 2) {
      routes.push([{ x: sx, y: s.bottom }, { x: sx, y: t.top }]);
    } else {
      for (const y of [(s.bottom + t.top) / 2, s.bottom + STUB, t.top - STUB]) {
        if (y <= s.bottom || y >= t.top) continue;
        routes.push([{ x: sx, y: s.bottom }, { x: sx, y }, { x: tx, y }, { x: tx, y: t.top }]);
      }
    }
  }
  const sideways = (from: number, to: number, y1: number, y2: number): void => {
    if (Math.abs(y1 - y2) < 2) routes.push([{ x: from, y: y1 }, { x: to, y: y1 }]);
    else
      for (const x of [(from + to) / 2, from + Math.sign(to - from) * STUB, to - Math.sign(to - from) * STUB])
        routes.push([{ x: from, y: y1 }, { x, y: y1 }, { x, y: y2 }, { x: to, y: y2 }]);
  };
  for (const [ds, dt] of SIDE_PORTS) {
    if (t.left - s.right >= 32) sideways(s.right, t.left, sy + ds, ty + dt);
    if (s.left - t.right >= 32) sideways(s.left, t.right, sy + ds, ty + dt);
  }
  // Down, then in from the side
  if (ty - s.bottom >= 20 && t.left - sx >= 20) routes.push([{ x: sx, y: s.bottom }, { x: sx, y: ty }, { x: t.left, y: ty }]);
  if (ty - s.bottom >= 20 && sx - t.right >= 20) routes.push([{ x: sx, y: s.bottom }, { x: sx, y: ty }, { x: t.right, y: ty }]);

  // Around the outside, for going back up or skipping past other states
  const inRange = others.filter(o => o.bottom > Math.min(s.top, t.top) && o.top < Math.max(s.bottom, t.bottom));
  const rights = new Set([Math.max(s.right, t.right), Math.max(s.right, t.right, ...inRange.map(o => o.right))]);
  const lefts = new Set([Math.min(s.left, t.left), Math.min(s.left, t.left, ...inRange.map(o => o.left))]);
  for (const offset of [STUB, STUB + 16]) {
    for (const [ds, dt] of SIDE_PORTS) {
      const [y1, y2] = [sy + ds, ty + dt];
      for (const edge of rights) {
        const x = edge + offset;
        routes.push([{ x: s.right, y: y1 }, { x, y: y1 }, { x, y: y2 }, { x: t.right, y: y2 }]);
      }
      for (const edge of lefts) {
        const x = edge - offset;
        if (x > 0) routes.push([{ x: s.left, y: y1 }, { x, y: y1 }, { x, y: y2 }, { x: t.left, y: y2 }]);
      }
    }
  }
  return routes;
}

export interface RoutedTransition {
  transition: TransitionConfig;
  from: string;
  points: Point[];
}

/** Picks, per transition, the shortest right-angled route that keeps clear of cards and other lines. */
export function routeTransitions(states: StateConfig[]): RoutedTransition[] {
  const rects = new Map(states.map(s => [s.stateCode, cardRect(s)]));
  const routed: RoutedTransition[] = [];

  for (const state of states) {
    const s = rects.get(state.stateCode)!;
    for (const transition of state.transitions ?? []) {
      const t = rects.get(transition.toState);
      if (!t) continue;
      if (transition.toState === state.stateCode) {
        const x = s.right + STUB;
        routed.push({
          transition,
          from: state.stateCode,
          points: [{ x: s.right, y: s.top + 14 }, { x, y: s.top + 14 }, { x, y: s.bottom - 14 }, { x: s.right, y: s.bottom - 14 }],
        });
        continue;
      }
      const others = [...rects].filter(([code]) => code !== state.stateCode && code !== transition.toState).map(([, r]) => r);
      let best: Point[] = [];
      let bestCost = Infinity;
      for (const points of candidateRoutes(s, t, others)) {
        const segs = segments(points);
        let cost = segs.reduce((sum, seg) => sum + length(seg), 0) + segs.length * 30;
        for (const seg of segs) {
          cost += 2000 * others.filter(o => crosses(seg, o, 8)).length;
          cost += 2000 * [s, t].filter(o => crosses(seg, o, -2)).length;
          for (const prev of routed) {
            if (prev.from === state.stateCode && prev.transition.toState !== transition.toState) continue;
            const related = prev.transition.toState === transition.toState && prev.from !== state.stateCode;
            for (const other of segments(prev.points)) {
              const shared = sharedLength(seg, other);
              if (shared > 0) cost += related ? shared * 0.5 : 150 + shared * 6;
            }
          }
        }
        if (cost < bestCost) {
          bestCost = cost;
          best = points;
        }
      }
      routed.push({ transition, from: state.stateCode, points: best });
    }
  }
  return routed;
}

/** SVG path for a right-angled route with softened corners. */
export function toPath(points: Point[]): string {
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [prev, corner, next] = [points[i - 1], points[i], points[i + 1]];
    const r = Math.min(8, length([prev, corner]) / 2, length([corner, next]) / 2);
    const toward = (p: Point): string =>
      `${corner.x + Math.sign(p.x - corner.x) * r} ${corner.y + Math.sign(p.y - corner.y) * r}`;
    d += ` L ${toward(prev)} Q ${corner.x} ${corner.y} ${toward(next)}`;
  }
  const end = points[points.length - 1];
  return `${d} L ${end.x} ${end.y}`;
}

function pointAlong(points: Point[], fraction: number): Point {
  const segs = segments(points);
  let left = segs.reduce((sum, seg) => sum + length(seg), 0) * fraction;
  for (const seg of segs) {
    const l = length(seg);
    if (left <= l && l > 0) {
      const k = left / l;
      return { x: seg[0].x + (seg[1].x - seg[0].x) * k, y: seg[0].y + (seg[1].y - seg[0].y) * k };
    }
    left -= l;
  }
  return points[points.length - 1];
}

/** Finds the place along a route, nearest its middle, where a label covers no card or other label. */
export function placeLabel(points: Point[], width: number, height: number, cards: Rect[], labels: Rect[]): Point {
  let best = pointAlong(points, 0.5);
  let bestOverlap = Infinity;
  for (const f of [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8, 0.15, 0.85, 0.1, 0.9]) {
    const p = pointAlong(points, f);
    const rect = { left: p.x - width / 2, right: p.x + width / 2, top: p.y - height / 2, bottom: p.y + height / 2 };
    const overlap = [...cards, ...labels].reduce((sum, r) => sum + overlapArea(rect, r, 4), 0);
    if (overlap < bestOverlap) {
      bestOverlap = overlap;
      best = p;
    }
    if (overlap === 0) break;
  }
  return best;
}
