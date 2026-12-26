/**
 * Layered layout for the party network: every link points down a row where possible, links that
 * pass a row get their own lane between the cards, and labels sit in the gaps between rows.
 */
export const CARD_W = 192;
export const CARD_H = 54;
const GAP_X = 16;
const GAP_Y = 92;
const LANE_W = 14;
const COMPONENT_GAP = 48;
const LABEL_H = 20;
/** Shape of the space the graph is drawn in, width over height. */
const ASPECT = 1.8;

export interface LayoutLink {
  id: string;
  from: string;
  to: string;
  label: string;
}
export interface PlacedNode {
  id: string;
  /** Top left corner. */
  x: number;
  y: number;
}
export interface PlacedLink {
  id: string;
  path: string;
  /** Centre of the label. */
  labelX: number;
  labelY: number;
  labelW: number;
}
export interface NetworkLayout {
  nodes: PlacedNode[];
  links: PlacedLink[];
  width: number;
  height: number;
}

interface Slot {
  id: string;
  layer: number;
  width: number;
  /** Centre. */
  x: number;
  isNode: boolean;
  up: Slot[];
  down: Slot[];
}
interface Segment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function layoutNetwork(nodeIds: string[], links: LayoutLink[]): NetworkLayout {
  const known = new Set(nodeIds);
  const usable = links.filter((l) => l.from !== l.to && known.has(l.from) && known.has(l.to));
  const parts = connectedParts(nodeIds, usable).map((ids) => {
    const inPart = new Set(ids);
    return bestLayout(ids, usable.filter((l) => inPart.has(l.from)));
  });
  return pack(parts);
}

/** Room the layout needs in a canvas of the target shape. Smaller means it can be shown larger. */
function extent(l: { width: number; height: number }): number {
  return Math.max(l.width / ASPECT, l.height);
}

function connectedParts(ids: string[], links: LayoutLink[]): string[][] {
  const near = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const l of links) {
    near.get(l.from)!.push(l.to);
    near.get(l.to)!.push(l.from);
  }
  const seen = new Set<string>();
  const parts: string[][] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const part = [id];
    for (let i = 0; i < part.length; i++) {
      for (const n of near.get(part[i])!) {
        if (!seen.has(n)) {
          seen.add(n);
          part.push(n);
        }
      }
    }
    parts.push(part);
  }
  return parts.sort((a, b) => b.length - a.length);
}

function pack(parts: NetworkLayout[]): NetworkLayout {
  if (!parts.length) return { nodes: [], links: [], width: 0, height: 0 };

  const arrange = (maxWidth: number) => {
    let x = 0, y = 0, rowHeight = 0, width = 0;
    const at = parts.map((p) => {
      if (x > 0 && x + p.width > maxWidth) {
        x = 0;
        y += rowHeight + COMPONENT_GAP;
        rowHeight = 0;
      }
      const spot = { x, y };
      x += p.width + COMPONENT_GAP;
      width = Math.max(width, x - COMPONENT_GAP);
      rowHeight = Math.max(rowHeight, p.height);
      return spot;
    });
    return { at, width, height: y + rowHeight };
  };

  const widest = Math.max(...parts.map((p) => p.width));
  let total = -COMPONENT_GAP;
  const options = parts.map((p) => arrange(Math.max(widest, (total += p.width + COMPONENT_GAP))));
  const best = options.reduce((a, b) => (extent(b) < extent(a) ? b : a));

  return {
    width: best.width,
    height: best.height,
    nodes: parts.flatMap((p, i) => p.nodes.map((n) => ({ ...n, x: n.x + best.at[i].x, y: n.y + best.at[i].y }))),
    links: parts.flatMap((p, i) => p.links.map((l) => shiftLink(l, best.at[i].x, best.at[i].y))),
  };
}

function shiftLink(l: PlacedLink, dx: number, dy: number): PlacedLink {
  const path = l.path.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${round(+x + dx)},${round(+y + dy)}`);
  return { ...l, path, labelX: l.labelX + dx, labelY: l.labelY + dy };
}

/** Try a few row lengths and keep the one that can be shown largest. */
function bestLayout(ids: string[], links: LayoutLink[]): NetworkLayout {
  const base = Math.max(3, Math.ceil(Math.sqrt(ids.length)));
  const options = [0, 1, 2, 3, 4].map((extra) => layoutPart(ids, links, base + extra));
  return options.reduce((a, b) => (extent(b) < extent(a) ? b : a));
}

function layoutPart(ids: string[], links: LayoutLink[], maxPerRow: number): NetworkLayout {
  const reversed = findBackLinks(ids, links);
  const directed = links.map((l) =>
    reversed.has(l.id) ? { id: l.id, top: l.to, bottom: l.from } : { id: l.id, top: l.from, bottom: l.to },
  );
  const layerOf = assignRows(ids, directed, maxPerRow);

  // Cards, plus a narrow lane in every row a link passes through.
  const slots = new Map<string, Slot>();
  const rows: Slot[][] = [];
  const add = (id: string, layer: number, isNode: boolean): Slot => {
    const slot: Slot = { id, layer, width: isNode ? CARD_W : LANE_W, x: 0, isNode, up: [], down: [] };
    (rows[layer] ??= []).push(slot);
    slots.set(id, slot);
    return slot;
  };
  ids.forEach((id) => add(id, layerOf.get(id)!, true));
  const chains = new Map<string, Slot[]>();
  for (const l of directed) {
    const chain = [slots.get(l.top)!];
    for (let row = layerOf.get(l.top)! + 1; row < layerOf.get(l.bottom)!; row++) {
      chain.push(add(`${l.id}:${row}`, row, false));
    }
    chain.push(slots.get(l.bottom)!);
    for (let i = 1; i < chain.length; i++) {
      chain[i - 1].down.push(chain[i]);
      chain[i].up.push(chain[i - 1]);
    }
    chains.set(l.id, chain);
  }

  orderRows(rows);
  placeRows(rows);

  const all = [...slots.values()];
  const left = Math.min(...all.map((s) => s.x - s.width / 2));
  all.forEach((s) => (s.x -= left));
  const width = Math.max(...all.map((s) => s.x + s.width / 2));
  const top = (layer: number) => layer * (CARD_H + GAP_Y);

  // Spread link ends along the card edge so links do not leave from one point.
  const port = (slot: Slot, linkId: string, side: 'up' | 'down'): number => {
    if (!slot.isNode) return slot.x;
    const ends = directed
      .filter((l) => (side === 'down' ? l.top : l.bottom) === slot.id)
      .map((l) => {
        const chain = chains.get(l.id)!;
        return { id: l.id, x: side === 'down' ? chain[1].x : chain[chain.length - 2].x };
      })
      .sort((a, b) => a.x - b.x || a.id.localeCompare(b.id));
    if (ends.length < 2) return slot.x;
    const step = Math.min(28, (CARD_W - 32) / (ends.length - 1));
    return slot.x + (ends.findIndex((e) => e.id === linkId) - (ends.length - 1) / 2) * step;
  };

  const segments = new Map<string, Segment[]>();
  for (const l of directed) {
    const chain = chains.get(l.id)!;
    segments.set(
      l.id,
      chain.slice(1).map((slot, i) => ({
        x0: port(chain[i], l.id, 'down'),
        y0: top(chain[i].layer) + CARD_H,
        x1: port(slot, l.id, 'up'),
        y1: top(slot.layer),
      })),
    );
  }

  const placed: Box[] = [];
  const samples = new Map([...segments].map(([id, segs]) => [id, segs.flatMap((s) => T_SAMPLES.map((t) => pointOn(s, t)))]));
  const placedLinks = links.map((l): PlacedLink => {
    const labelW = Math.ceil(l.label.length * 6.9) + 12;
    const spot = placeLabel(l.id, segments.get(l.id)!, labelW, placed, samples);
    placed.push({ x: spot.x - labelW / 2, y: spot.y - LABEL_H / 2, w: labelW, h: LABEL_H });
    return { id: l.id, path: toPath(segments.get(l.id)!, reversed.has(l.id)), labelX: spot.x, labelY: spot.y, labelW };
  });

  return {
    nodes: ids.map((id) => ({ id, x: slots.get(id)!.x - CARD_W / 2, y: top(layerOf.get(id)!) })),
    links: placedLinks,
    width,
    height: top(rows.length - 1) + CARD_H,
  };
}

/** Links that would close a loop. They are laid out upside down so rows can be assigned. */
function findBackLinks(ids: string[], links: LayoutLink[]): Set<string> {
  const out = new Map<string, LayoutLink[]>(ids.map((id) => [id, []]));
  links.forEach((l) => out.get(l.from)!.push(l));
  const state = new Map<string, 'open' | 'done'>();
  const back = new Set<string>();
  const visit = (id: string): void => {
    state.set(id, 'open');
    for (const l of out.get(id)!) {
      if (state.get(l.to) === 'open') back.add(l.id);
      else if (!state.has(l.to)) visit(l.to);
    }
    state.set(id, 'done');
  };
  ids.forEach((id) => state.has(id) || visit(id));
  return back;
}

function assignRows(
  ids: string[],
  links: { top: string; bottom: string }[],
  maxPerRow: number,
): Map<string, number> {
  const waiting = new Map<string, number>(ids.map((id) => [id, 0]));
  links.forEach((l) => waiting.set(l.bottom, waiting.get(l.bottom)! + 1));
  const queue = ids.filter((id) => waiting.get(id) === 0);
  const layer = new Map<string, number>();
  const count: number[] = [];

  for (let i = 0; i < queue.length; i++) {
    const id = queue[i];
    let row = Math.max(0, ...links.filter((l) => l.bottom === id).map((l) => layer.get(l.top)! + 1));
    while ((count[row] ?? 0) >= maxPerRow) row++;
    layer.set(id, row);
    count[row] = (count[row] ?? 0) + 1;
    for (const l of links) {
      if (l.top !== id) continue;
      waiting.set(l.bottom, waiting.get(l.bottom)! - 1);
      if (waiting.get(l.bottom) === 0) queue.push(l.bottom);
    }
  }

  // Bring parties with no incoming links down next to the party they link to.
  for (const id of ids) {
    const targets = links.filter((l) => l.top === id).map((l) => layer.get(l.bottom)!);
    if (!targets.length || links.some((l) => l.bottom === id)) continue;
    let row = Math.min(...targets) - 1;
    while (row > layer.get(id)! && (count[row] ?? 0) >= maxPerRow) row--;
    if (row > layer.get(id)!) {
      count[layer.get(id)!]--;
      count[row] = (count[row] ?? 0) + 1;
      layer.set(id, row);
    }
  }

  // Close rows that were emptied by the step above.
  const used = [...new Set(layer.values())].sort((a, b) => a - b);
  layer.forEach((row, id) => layer.set(id, used.indexOf(row)));
  return layer;
}

/** Order each row by the average position of its neighbours, keeping the order with fewest crossings. */
function orderRows(rows: Slot[][]): void {
  let best = rows.map((r) => [...r]);
  let fewest = crossings(rows);
  for (let sweep = 0; sweep < 16 && fewest > 0; sweep++) {
    const down = sweep % 2 === 0;
    for (const row of down ? rows : [...rows].reverse()) {
      const at = new Map<Slot, number>();
      rows.forEach((r) => r.forEach((s, i) => at.set(s, i / r.length)));
      const pull = (s: Slot) => {
        const near = down ? s.up : s.down;
        return near.length ? mean(near.map((n) => at.get(n)!)) : at.get(s)!;
      };
      const score = new Map(row.map((s) => [s, pull(s)]));
      row.sort((a, b) => score.get(a)! - score.get(b)!);
    }
    const now = crossings(rows);
    if (now < fewest) {
      fewest = now;
      best = rows.map((r) => [...r]);
    }
  }
  best.forEach((r, i) => (rows[i] = r));
}

function crossings(rows: Slot[][]): number {
  let total = 0;
  for (let i = 1; i < rows.length; i++) {
    const below = new Map(rows[i].map((s, at) => [s, at]));
    const ends = rows[i - 1].flatMap((s, at) => s.down.map((d) => [at, below.get(d)!]));
    for (let a = 0; a < ends.length; a++) {
      for (let b = a + 1; b < ends.length; b++) {
        if ((ends[a][0] - ends[b][0]) * (ends[a][1] - ends[b][1]) < 0) total++;
      }
    }
  }
  return total;
}

/** Pull every slot towards its neighbours without ever letting two slots overlap. */
function placeRows(rows: Slot[][]): void {
  const apart = (a: Slot, b: Slot) => (a.width + b.width) / 2 + GAP_X;
  for (const row of rows) {
    row.forEach((s, i) => (s.x = i === 0 ? 0 : row[i - 1].x + apart(row[i - 1], s)));
    const middle = (row[0].x + row[row.length - 1].x) / 2;
    row.forEach((s) => (s.x -= middle));
  }
  for (let pass = 0; pass < 24; pass++) {
    for (const row of pass % 2 === 0 ? rows : [...rows].reverse()) {
      const want = row.map((s) => {
        const near = [...s.up, ...s.down];
        return near.length ? mean(near.map((n) => n.x)) : s.x;
      });
      const fromLeft: number[] = [];
      const fromRight: number[] = [];
      for (let i = 0; i < row.length; i++) {
        fromLeft[i] = i === 0 ? want[i] : Math.max(want[i], fromLeft[i - 1] + apart(row[i - 1], row[i]));
      }
      for (let i = row.length - 1; i >= 0; i--) {
        fromRight[i] = i === row.length - 1 ? want[i] : Math.min(want[i], fromRight[i + 1] - apart(row[i], row[i + 1]));
      }
      row.forEach((s, i) => (s.x = (fromLeft[i] + fromRight[i]) / 2));
    }
  }
}

const T_SAMPLES = Array.from({ length: 21 }, (_, i) => i / 20);
/** Spots to try for a label: along the link, then also slid sideways while still touching it. */
const LABEL_SPOTS = [0, -0.35, 0.35].flatMap((slide) => [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74].map((t) => ({ t, slide })));

/** Pick the spot that hides no other label, then the one that covers the fewest other links. */
function placeLabel(
  id: string,
  segments: Segment[],
  width: number,
  placed: Box[],
  samples: Map<string, { x: number; y: number }[]>,
): { x: number; y: number } {
  let best = { x: 0, y: 0 };
  let lowest = Infinity;
  for (const segment of segments) {
    LABEL_SPOTS.forEach(({ t, slide }, rank) => {
      const on = pointOn(segment, t);
      const p = { x: on.x + slide * width, y: on.y };
      const box = { x: p.x - width / 2 - 3, y: p.y - LABEL_H / 2 - 2, w: width + 6, h: LABEL_H + 4 };
      let cost = rank * 0.2;
      for (const b of placed) {
        if (box.x < b.x + b.w && b.x < box.x + box.w && box.y < b.y + b.h && b.y < box.y + box.h) cost += 100;
      }
      samples.forEach((points, other) => {
        if (other !== id && points.some((q) => q.x > box.x && q.x < box.x + box.w && q.y > box.y && q.y < box.y + box.h)) {
          cost += 1;
        }
      });
      if (cost < lowest) {
        lowest = cost;
        best = p;
      }
    });
  }
  return best;
}

/** Point on the curve drawn by `toPath` for one segment. */
function pointOn(s: Segment, t: number): { x: number; y: number } {
  const u = 1 - t;
  const middle = (s.y0 + s.y1) / 2;
  return {
    x: s.x0 + (s.x1 - s.x0) * (3 * t * t - 2 * t * t * t),
    y: s.y0 * u * u * u + middle * 3 * t * u + s.y1 * t * t * t,
  };
}

function toPath(segments: Segment[], reversed: boolean): string {
  const run = reversed
    ? [...segments].reverse().map((s) => ({ x0: s.x1, y0: s.y1, x1: s.x0, y1: s.y0 }))
    : segments;
  const p = (x: number, y: number) => `${round(x)},${round(y)}`;
  return run
    .map((s, i) => {
      const middle = (s.y0 + s.y1) / 2;
      const start = `${i === 0 ? 'M' : 'L'} ${p(s.x0, s.y0)}`;
      return `${start} C ${p(s.x0, middle)} ${p(s.x1, middle)} ${p(s.x1, s.y1)}`;
    })
    .join(' ');
}

function mean(values: number[]): number {
  return values.reduce((a, b) => a + b, 0) / values.length;
}
function round(n: number): number {
  return Math.round(n * 10) / 10;
}
