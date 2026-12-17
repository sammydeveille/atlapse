// Comparing two things (design proposal, knowledge/claude/compare-design.md).
// "Same clock, two threads": one shared time axis, A and B each draw a
// thread on it, and wherever they touch is a hinge. Shapes and pure rules
// only. The shapes are the contract's: the API computes pairs, StubData has four by hand.
import type { Compare, CompareSideId, Rung, Series, ThreadRow } from '../data/contract';

export type {
  Compare, CompareHinge, CompareHinge as Hinge2, CompareItem, CompareMode, ComparePartner, CompareSide, Rung, Series, SideEvent, ThreadRow,
} from '../data/contract';

export const RUNGS: { id: Rung; label: string; kind: string }[] = [
  { id: 'shared', label: 'In both searches', kind: 'Entries each search found' },
  { id: 'together', label: 'Together', kind: 'Sourced' },
  { id: 'sameBoth', label: 'Same place, same time', kind: 'Computed' },
  { id: 'sameTime', label: 'Same time, apart', kind: 'Computed' },
  { id: 'samePlace', label: 'Same place, other times', kind: 'Computed' },
  { id: 'echo', label: 'Echoes', kind: 'Aligned, not the same time' },
];

export type Align = 'calendar' | 'aligned';
export type Side = CompareSideId;

/** Years both were alive or active, or null when they never overlapped. */
export function overlapOf(a: [number, number], b: [number, number]): [number, number] | null {
  const s = Math.max(a[0], b[0]);
  const e = Math.min(a[1], b[1]);
  return e >= s ? [s, e] : null;
}

/** §4: opens aligned when the calendar overlap is under 10% of the shorter span. */
export function prefersAligned(a: [number, number], b: [number, number]): boolean {
  const o = overlapOf(a, b);
  const shorter = Math.min(a[1] - a[0], b[1] - b[0]) || 1;
  return !o || (o[1] - o[0]) / shorter < 0.1;
}

/** A time on the threads axis: the calendar year, or time since the side's zero. */
export function axisT(c: Compare, side: Side, t: number, align: Align): number {
  if (align === 'calendar') return t;
  const z = side === 'a' ? c.a.zero : c.b.zero;
  return c.alignUnit === 'month' ? (t - z) * 12 : t - z;
}

/**
 * Place rows, ordered so overlaps sit in the middle: places only A reached
 * above, places both reached in the middle, places only B reached below.
 * Inside a group, by first visit on the axis.
 */
export function orderRows(c: Compare, align: Align): (ThreadRow & { group: 'a' | 'both' | 'b' })[] {
  const first = (r: ThreadRow) => Math.min(...r.a.map((x) => axisT(c, 'a', x[0], align)), ...r.b.map((x) => axisT(c, 'b', x[0], align)));
  const g = (r: ThreadRow) => (r.a.length && r.b.length ? 'both' : r.a.length ? 'a' : 'b') as 'a' | 'both' | 'b';
  const rank = { a: 0, both: 1, b: 2 };
  return c.rows.map((r) => ({ ...r, group: g(r) })).sort((x, y) => rank[x.group] - rank[y.group] || first(x) - first(y));
}

/** Where the two series cross: the hinges of figures. */
export function crossings(s: Series): number[] {
  const bm = new Map(s.b);
  const out: number[] = [];
  let prev: number | null = null;
  for (const [t, va] of s.a) {
    const vb = bm.get(t);
    if (vb === undefined) continue;
    const sign = Math.sign(va - vb);
    if (prev !== null && sign !== 0 && sign !== prev) out.push(t);
    if (sign !== 0) prev = sign;
  }
  return out;
}

/** The axis range for the threads chart. */
export function threadsRange(c: Compare, align: Align): [number, number] {
  const ts: number[] = [];
  for (const r of c.rows) {
    for (const [s, e] of r.a) ts.push(axisT(c, 'a', s, align), axisT(c, 'a', e, align));
    for (const [s, e] of r.b) ts.push(axisT(c, 'b', s, align), axisT(c, 'b', e, align));
  }
  ts.push(axisT(c, 'a', c.a.span[0], align), axisT(c, 'a', c.a.span[1], align), axisT(c, 'b', c.b.span[0], align), axisT(c, 'b', c.b.span[1], align));
  if (c.series) for (const [t] of [...c.series.a, ...c.series.b]) ts.push(t);
  const lo = Math.min(...ts), hi = Math.max(...ts);
  const pad = Math.max(1, (hi - lo) * 0.04);
  return [lo - pad, hi + pad];
}
