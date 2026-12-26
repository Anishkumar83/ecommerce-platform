import { describe, expect, it } from 'vitest';
import { donutArcs, niceMax, smoothPath } from './chart-math';

describe('chart maths', () => {
  it.each([[1, 2], [2, 2], [7, 8], [23, 30], [45, 50], [99, 100], [101, 200]])('niceMax(%i) is %i', (value, expected) => {
    expect(niceMax(value)).toBe(expected);
  });

  it('splits the ring by share and leaves gaps only between segments', () => {
    expect(donutArcs([3, 1], 1).map((a) => [a.length, a.offset])).toEqual([[74, 0], [24, 75]]);
    expect(donutArcs([5])[0].length).toBe(100);
    expect(donutArcs([0, 0]).every((a) => a.length === 0)).toBe(true);
  });

  it('starts and ends on the data', () => {
    const path = smoothPath([[0, 10], [100, 40]]);
    expect(path.startsWith('M0,10')).toBe(true);
    expect(path.endsWith('100,40')).toBe(true);
    expect(smoothPath([])).toBe('');
  });
});
