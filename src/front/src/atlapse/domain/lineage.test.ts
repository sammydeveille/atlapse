import { describe, expect, it } from 'vitest';
import { LINEAGE_PAD, layoutLineage, lineageX, threadPath } from './lineage';
import { lineageSpan, offersLineage, readsFirst, showsLineage } from './datafit';

const nodes = [
  { id: 'a', title: 'Ragtime', t: 1895, out: false },
  { id: 'b', title: 'New Orleans jazz', t: 1910, out: false },
  { id: 'c', title: 'Swing', t: 1930, out: false },
  { id: 'd', title: 'Bebop', t: 1942, out: false },
  { id: 'x', title: 'Harlem Renaissance', t: 1918, out: true },
];
const links = [
  { id: 'ab', from: 'a', to: 'b', kind: 'grew' as const },
  { id: 'bc', from: 'b', to: 'c', kind: 'grew' as const },
  { id: 'cd', from: 'c', to: 'd', kind: 'grew' as const },
  { id: 'xc', from: 'x', to: 'c', kind: 'drew' as const },
];

describe('lineage layout', () => {
  const l = layoutLineage({ nodes, links }, [1890, 1970], 1000, 260);

  it('uses the timeline scale, so a node starts at its year on the axis', () => {
    const X = lineageX([1890, 1970], 1000);
    expect(X(1890)).toBe(LINEAGE_PAD);
    expect(X(1970)).toBe(1000 - LINEAGE_PAD);
    expect(l.nodes.find((n) => n.id === 'c')!.x0).toBeCloseTo(X(1930));
  });

  it('puts ideas from other topics under the band line', () => {
    expect(l.bandY).not.toBeNull();
    for (const n of l.nodes) expect(n.out ? n.y > l.bandY! : n.y < l.bandY!).toBe(true);
  });

  it('packs overlapping pills into separate lanes', () => {
    const inside = l.nodes.filter((n) => !n.out).sort((p, q) => p.x0 - q.x0);
    for (let i = 1; i < inside.length; i++) {
      const p = inside[i - 1], q = inside[i];
      if (q.x0 < p.x1) expect(q.y).not.toBe(p.y);
    }
  });

  it('routes every link between two placed nodes, and drops nodes outside the range', () => {
    expect(l.links.map((x) => x.id).sort()).toEqual(['ab', 'bc', 'cd', 'xc']);
    const zoomed = layoutLineage({ nodes, links }, [1925, 1970], 1000, 260);
    expect(zoomed.nodes.map((n) => n.id).sort()).toEqual(['c', 'd']);
    expect(zoomed.links.map((x) => x.id)).toEqual(['cd']);
    expect(zoomed.bandY).toBeNull();
  });

  it('grows taller rather than overlapping when many lanes are needed', () => {
    const many = Array.from({ length: 12 }, (_, k) => ({ id: `n${k}`, title: 'A long idea name', t: 1950 + k, out: false }));
    const g = layoutLineage({ nodes: many, links: [] }, [1940, 1970], 600, 200);
    expect(g.height).toBeGreaterThan(200);
    const ys = [...new Set(g.nodes.map((n) => n.y))].sort((a, b) => a - b);
    for (let i = 1; i < ys.length; i++) expect(ys[i] - ys[i - 1]).toBeGreaterThanOrEqual(28);
  });

  it('draws a person thread through nodes in time order', () => {
    const d = threadPath(l.nodes.filter((n) => n.id === 'd' || n.id === 'a'));
    const a = l.nodes.find((n) => n.id === 'a')!;
    expect(d.startsWith(`M${Math.round(a.cx * 10) / 10} `)).toBe(true);
    expect(d).toContain('C');
  });
});

describe('when the data picks the layout', () => {
  it('shows the lineage tab only with enough linked ideas in the topic', () => {
    const grew = (n: number) => Array.from({ length: n }, () => ({ kind: 'grew' }));
    const ideas = (n: number, out = false) => Array.from({ length: n }, () => ({ out }));
    expect(showsLineage(undefined)).toBe(false);
    expect(showsLineage({ nodes: ideas(4), links: grew(3) })).toBe(true);
    expect(showsLineage({ nodes: [...ideas(3), ...ideas(5, true)], links: grew(3) })).toBe(false);
    expect(showsLineage({ nodes: ideas(6), links: grew(2) })).toBe(false);
  });

  it('offers the lineage from the topic: four dated ideas', () => {
    const idea = (time?: object) => ({ type: 'idea', time });
    expect(offersLineage(undefined)).toBe(false);
    expect(offersLineage([idea({}), idea({}), idea({}), idea()])).toBe(false);
    expect(offersLineage([idea({}), idea({}), idea({}), idea({}), { type: 'person', time: {} }])).toBe(true);
  });

  it('zooms to the ideas when they fill only part of the timeline', () => {
    expect(lineageSpan([1890, 1983], [500, 2000])).toEqual([1882, 1991]);
    expect(lineageSpan([1890, 1983], [1880, 1995])).toBeNull();
    expect(lineageSpan([1900], [500, 2000])).toBeNull();
  });

  it('reads first with no place, or when few links have one', () => {
    const p = { place: { lon: 0, lat: 0 } };
    expect(readsFirst(undefined, [])).toBe(false);
    expect(readsFirst({}, [])).toBe(true);
    expect(readsFirst(p, [p, {}, {}])).toBe(false);
    expect(readsFirst(p, [p, {}, {}, {}, {}])).toBe(true);
    expect(readsFirst(p, [p, p, {}, {}, {}])).toBe(false);
  });
});
