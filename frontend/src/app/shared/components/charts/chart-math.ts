/** Smallest even, round number at or above the value, so the middle gridline is a whole number too. */
export function niceMax(value: number): number {
  const magnitude = Math.pow(10, Math.floor(Math.log10(Math.max(value, 1))));
  const step = [1, 2, 3, 4, 5, 6, 8, 10].find((s) => s * magnitude >= value)! * magnitude;
  return step % 2 === 0 ? step : step + (magnitude > 1 ? magnitude : 1);
}

/** A curve through every point that never rises above or dips below its neighbours. */
export function smoothPath(points: [number, number][]): string {
  if (!points.length) return '';
  const f = (n: number) => +n.toFixed(2);
  return points.slice(1).reduce((path, [x, y], i) => {
    const [px, py] = points[i];
    const mid = f((px + x) / 2);
    return `${path}C${mid},${f(py)} ${mid},${f(y)} ${f(x)},${f(y)}`;
  }, `M${f(points[0][0])},${f(points[0][1])}`);
}

export interface DonutArc {
  /** Both in percent of the full ring. */
  length: number;
  offset: number;
}

/** Ring segments with a small gap between them. A single segment closes the ring. */
export function donutArcs(values: number[], gap = 1.2): DonutArc[] {
  const total = values.reduce((a, b) => a + b, 0);
  const filled = values.filter((v) => v > 0).length;
  let start = 0;
  return values.map((value) => {
    const share = total ? (value / total) * 100 : 0;
    const arc = { length: share ? Math.max(share - (filled > 1 ? gap : 0), 0.4) : 0, offset: start };
    start += share;
    return arc;
  });
}
