import { describe, expect, it } from 'vitest';
import type { EntryLite } from '../data/contract';
import { coreSpan, framedYears, orderSearches, summarize } from './collection';

const e = (id: string, type: EntryLite['type'], y?: number, place?: string, importance = 0.5): EntryLite => ({
  id, type, kind: type, title: id, importance, sources: ['wikipedia'],
  ...(y !== undefined ? { time: { y, precision: 'year' as const } } : {}),
  ...(place ? { place: { lon: 0, lat: 0, name: place } } : {}),
});

describe('collection overview', () => {
  const vg = { search: 's1', title: 'Van Gogh', topic: 'vg', members: [e('vg', 'person', 1853, 'Zundert'), e('arles', 'place', 1888, 'Arles'), e('theo', 'person', 1857, 'Paris', 0.9)] };
  const pg = { search: 's2', title: 'Gauguin', topic: 'pg', members: [e('pg', 'person', 1848, 'Paris'), e('arles', 'place', 1888, 'Arles'), e('theo', 'person', 1857, 'Paris', 0.9), e('tahiti', 'place', 1891, 'Tahiti')] };

  it('counts each entry once, however many searches hold it', () => {
    const s = summarize([vg, pg]);
    expect(s.total).toBe(5);
    expect(s.byType).toEqual({ person: 3, place: 2 });
    expect(s.span).toEqual([1848, 1891]);
  });

  it('lists the entries found in more than one search, the most important first', () => {
    const s = summarize([vg, pg]);
    expect(s.shared.map((x) => x.entry.id)).toEqual(['theo', 'arles']);
    expect(s.shared[0].in).toEqual(['s1', 's2']);
  });

  it('ranks places by how many entries are there', () => {
    expect(summarize([vg, pg]).places[0]).toEqual({ name: 'Paris', n: 2 });
  });

  it('finds the years every search shares', () => {
    expect(summarize([vg, pg]).overlap).toEqual([1853, 1888]);
    expect(summarize([vg]).overlap).toBeUndefined();
  });

  it('leaves a few far-off years out of a search’s own span', () => {
    const many = Array.from({ length: 30 }, (_, i) => e(`x${i}`, 'event', 1800 + i));
    many.push(e('old', 'event', 100));
    const [a, b] = coreSpan(many)!;
    expect(a).toBeGreaterThan(1000);
    expect(b).toBe(1828);
  });

  it('frames nothing when no entry is dated', () => {
    expect(framedYears(summarize([{ ...vg, members: [e('a', 'idea')] }]).dated)).toBeNull();
  });
});

describe('ordering a collection’s searches', () => {
  const rows = [
    { row: 'a', key: { opened: 3, added: 1, date: 1888 } },
    { row: 'b', key: { opened: 1, added: 3 } },
    { row: 'c', key: { opened: 2, added: 2, date: 1850 } },
  ];
  it('orders by last opened, by when added, or by date, either way', () => {
    expect(orderSearches(rows, 'opened', 'desc')).toEqual(['a', 'c', 'b']);
    expect(orderSearches(rows, 'added', 'desc')).toEqual(['b', 'c', 'a']);
    expect(orderSearches(rows, 'added', 'asc')).toEqual(['a', 'c', 'b']);
    expect(orderSearches(rows, 'date', 'asc')).toEqual(['c', 'a', 'b']);
  });
  it('keeps undated searches last in both directions', () => {
    expect(orderSearches(rows, 'date', 'desc')).toEqual(['a', 'c', 'b']);
  });
});
