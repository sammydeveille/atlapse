import { describe, expect, it } from 'vitest';
import { EntryLite } from './contract';
import { StubData, __fixtures } from './stub';
import { showsCards, showsLineage } from '../domain/datafit';

const all = { sources: ['wikipedia', 'wikidata', 'commons', 'moma'] };
const d = new StubData();

describe('fixtures', () => {
  it('every entry matches the contract and has a source', () => {
    for (const e of __fixtures.ENTRIES) {
      expect(e.src.length).toBeGreaterThan(0);
      expect(() => EntryLite.parse({ id: e.id, type: e.type, kind: e.kind, title: e.title, importance: e.imp, sources: e.src })).not.toThrow();
    }
  });
  it('every topic member and link target exists', () => {
    const ids = new Set(__fixtures.ENTRIES.map((e) => e.id));
    for (const t of __fixtures.TOPICS) for (const m of t.members) expect(ids.has(m), m).toBe(true);
    for (const l of __fixtures.LINKS.values()) expect(ids.has(l.to), l.id).toBe(true);
  });
});

describe('StubData', () => {
  it('resolves Mercury to the planet with an "Also:" line', async () => {
    const r = await d.resolve('Mercury', all);
    expect(r.kind).toBe('topic');
    if (r.kind === 'topic') expect(r.also?.map((m) => m.title)).toContain('Freddie Mercury');
  });

  it('Mercury the planet has too little to map, so Cards replaces the map', async () => {
    const t = await d.topic('mercury', {}, all);
    expect(showsCards(t.stats.placedShare)).toBe(true);
  });

  it('The Starry Night: Here, at other times is the history of Saint-Rémy, by date', async () => {
    const s = await d.near('starry', all);
    expect(s.items.map((x) => x.id)).toContain('glanum');
    const years = s.items.map((x) => x.time!.y);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
  });

  it('The Starry Night: Elsewhere, at the same time has the Eiffel Tower and the Exposition', async () => {
    const s = await d.sameTime('starry', all);
    expect(s.window).toEqual([1879, 1899]);
    expect(s.items.map((x) => x.id)).toEqual(expect.arrayContaining(['eiffel', 'expo1889']));
  });

  it('shows "sources differ" on the size, and recalculates when a source is off', async () => {
    const e = await d.entry('starry', 'vincent', all);
    expect(e.facts.find((f) => f.label === 'Size')?.alternatives).toHaveLength(2);
    const noWd = await d.entry('starry', 'vincent', { sources: ['wikipedia', 'commons', 'moma'] });
    expect(noWd.facts.find((f) => f.label === 'Size')?.alternatives).toBeUndefined();
  });

  it('the link to Hokusai leaves the topic and has a hinge at Paris, 1887', async () => {
    const e = await d.entry('starry', 'vincent', all);
    const seg = e.text.find((s) => 'link' in s && s.to === 'hokusai');
    expect(seg && 'out' in seg && seg.out).toBe(true);
    const h = await d.hinge('p:starry>hokusai', all);
    expect(h?.label).toBe('Paris · 1887');
  });

  it('brushing narrows the topic with true totals', async () => {
    const t = await d.topic('age_rev', { time: [1789, 1799] }, all);
    expect(t.stats.total).toBe(t.members.length);
    expect(t.stats.total).toBeLessThan(t.unfilteredTotal);
  });

  it('turning a source off removes entries known only from it', async () => {
    const t = await d.topic('vincent', {}, { sources: ['wikidata'] });
    expect(t.members.some((m) => m.id === 'ev_goupil')).toBe(false);
  });
  it('Jazz has a lineage: ideas in time order, sourced links, other topics marked out', async () => {
    const l = await d.lineage('jazz', all);
    expect(showsLineage(l)).toBe(true);
    const ys = l.nodes.map((n) => n.time!.y);
    expect([...ys].sort((a, b) => a - b)).toEqual(ys);
    for (const id of ['harlemren', 'abex', 'beatgen']) expect(l.nodes.find((n) => n.id === id)?.out).toBe(true);
    const swingBebop = l.links.find((x) => x.from === 'swing' && x.to === 'bebop');
    expect(swingBebop?.kind).toBe('grew');
    expect(swingBebop?.label).toBe('led to');
    for (const x of l.links) {
      expect(x.sources.length).toBeGreaterThan(0);
      expect(l.nodes.find((n) => n.id === x.from)!.time!.y).toBeLessThanOrEqual(l.nodes.find((n) => n.id === x.to)!.time!.y);
      if (x.kind === 'grew') expect(l.nodes.filter((n) => n.id === x.from || n.id === x.to).every((n) => !n.out)).toBe(true);
    }
  });
});
