import { describe, expect, it } from 'vitest';
import { layoutWorks, spreadTimes, WORK_TILE, type WorkIn } from './works';

const w = (id: string, y: number, importance = 1, m?: number): WorkIn => ({ id, time: { y, ...(m ? { m } : {}) } as WorkIn['time'], importance });

describe('Works view layout', () => {
  it('spreads works dated to the same year across that year, and keeps month dates', () => {
    const at = spreadTimes([w('a', 1888), w('b', 1888), w('c', 1889, 1, 7)]);
    expect(at.get('a')).toBeCloseTo(1888.25);
    expect(at.get('b')).toBeCloseTo(1888.75);
    expect(at.get('c')).toBeCloseTo(1889 + 6.5 / 12);
  });

  it('stacks a column from the baseline up, best known lowest, and folds the overflow into +N', () => {
    const many = Array.from({ length: 20 }, (_, k) => w(`p${k}`, 1888, k));
    const l = layoutWorks(many, [1880, 1891], 600, 340);
    const xs = new Set([...l.tiles, ...l.more].map((t) => t.x));
    expect(l.rows).toBeGreaterThan(2);
    // 20 works over one year at this zoom: fewer columns than works, so some fold.
    expect(l.tiles.length + l.more.reduce((n, m) => n + m.n, 0)).toBe(20);
    expect(l.more.length).toBeGreaterThan(0);
    const lowest = Math.max(...l.tiles.map((t) => t.y));
    expect(lowest).toBe(l.baseline - WORK_TILE);
    // The +N zooms in around 1888.
    const z = l.more[0].zoom;
    expect(z[0]).toBeLessThan(1889);
    expect(z[1]).toBeGreaterThan(1888);
    expect(z[1] - z[0]).toBeLessThan(11);
    expect(xs.size).toBeGreaterThan(0);
  });

  it('counts works outside the zoom instead of drawing them', () => {
    const l = layoutWorks([w('a', 1850), w('b', 1885), w('c', 1950)], [1880, 1890], 600, 340);
    expect(l.tiles.map((t) => t.id)).toEqual(['b']);
    expect([l.before, l.after]).toEqual([1, 1]);
  });
});
