import { CARD_H, CARD_W, LayoutLink, NetworkLayout, layoutNetwork } from './network-layout';

const link = (from: string, to: string, label = 'represents'): LayoutLink => ({ id: `${from}>${to}`, from, to, label });

function expectNoOverlap(layout: NetworkLayout): void {
  const cards = layout.nodes.map((n) => ({ id: n.id, x: n.x, y: n.y, w: CARD_W, h: CARD_H }));
  const labels = layout.links.map((l) => ({ id: l.id, x: l.labelX - l.labelW / 2, y: l.labelY - 10, w: l.labelW, h: 20 }));
  const hits: string[] = [];
  const check = (a: (typeof cards)[0], b: (typeof cards)[0]) => {
    if (a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) hits.push(`${a.id} / ${b.id}`);
  };
  cards.forEach((a, i) => {
    cards.slice(i + 1).forEach((b) => check(a, b));
    labels.forEach((b) => check(a, b));
  });
  labels.forEach((a, i) => labels.slice(i + 1).forEach((b) => check(a, b)));
  expect(hits).toEqual([]);
}

describe('layoutNetwork', () => {
  it('returns an empty layout for no parties', () => {
    expect(layoutNetwork([], [])).toEqual({ nodes: [], links: [], width: 0, height: 0 });
  });

  it('keeps cards and labels apart when links skip rows and form a second group', () => {
    const ids = ['platform', 'p1', 'p2', 'p3', 's1', 's2', 's3', 'c1', 'c2', 'x', 'y'];
    const links = [
      ...['p1', 'p2', 'p3'].map((p) => link('platform', p, 'manages')),
      ...['s1', 's2', 's3'].map((s) => link('platform', s, 'onboards')),
      link('p1', 's1'), link('p2', 's2'), link('p3', 's3', 'partners with'),
      link('s1', 'c1', 'collaborates with'), link('s2', 'c2', 'collaborates with'), link('p1', 'c1'),
      link('x', 'y', 'subsidiary of'),
    ];
    const layout = layoutNetwork(ids, links);
    expect(layout.nodes.length).toBe(ids.length);
    expect(layout.links.length).toBe(links.length);
    expectNoOverlap(layout);
  });

  it('wraps a party with many links into several rows', () => {
    const sellers = Array.from({ length: 40 }, (_, i) => `s${i}`);
    const layout = layoutNetwork(['hub', ...sellers], sellers.map((s) => link('hub', s, 'onboards')));
    expect(new Set(layout.nodes.map((n) => n.y)).size).toBeGreaterThan(3);
    const cards = { ...layout, links: [] };
    expectNoOverlap(cards);
  });

  it('handles loops, links to itself and links to parties that are not shown', () => {
    const layout = layoutNetwork(['a', 'b', 'c'], [link('a', 'b'), link('b', 'c'), link('c', 'a'), link('a', 'a'), link('a', 'gone')]);
    expect(layout.links.map((l) => l.id)).toEqual(['a>b', 'b>c', 'c>a']);
    expectNoOverlap(layout);
  });
});
