// Comparisons over a raw cache seeded by hand: no network. Two lives with
// stays and a shared work, two spreads with dated parts, two companies with
// yearly revenue.
import { describe, expect, it } from 'vitest';
import { Compare, ComparePair, ComparePartner, splitPair } from '@atlapse/contract';
import { z } from 'zod';
import { buildApp } from './api/app';
import { MemoryStore } from './raw/store';
import { partHits, Raw, sparqlYear, type WdClaim, type WdEntity, type WdSnak } from './raw/wiki';
import { Corpus } from './model/corpus';
import { Service } from './service';

const time = (s: string, p = 9): WdSnak => ({ snaktype: 'value', property: 'P', datavalue: { type: 'time', value: { time: s, precision: p } } });
const t = (s: string, p = 9): WdClaim => ({ rank: 'normal', mainsnak: time(s, p) });
const i = (id: string, q?: Record<string, WdSnak[]>): WdClaim => ({
  rank: 'normal', mainsnak: { snaktype: 'value', property: 'P', datavalue: { type: 'wikibase-entityid', value: { id } } }, ...(q ? { qualifiers: q } : {}),
});
const stay = (id: string, from: string, to?: string) => i(id, { P580: [time(from)], ...(to ? { P582: [time(to)] } : {}) });
const c = (lat: number, lon: number): WdClaim => ({ rank: 'normal', mainsnak: { snaktype: 'value', property: 'P625', datavalue: { type: 'globecoordinate', value: { latitude: lat, longitude: lon } } } });
const money = (amount: number, year: number): WdClaim => ({
  rank: 'normal', mainsnak: { snaktype: 'value', property: 'P2139', datavalue: { type: 'quantity', value: { amount: `+${amount}`, unit: 'http://www.wikidata.org/entity/Q4917' } } },
  qualifiers: { P585: [time(`+${year}-00-00T00:00:00Z`)] },
});
const e = (id: string, title: string, claims: Record<string, WdClaim[]>, sl = 50): WdEntity => ({
  id, labels: { en: { value: title } }, descriptions: { en: { value: `about ${title}` } }, claims,
  sitelinks: Object.fromEntries([['enwiki', { title }], ...Array.from({ length: sl }, (_, k) => [`x${k}wiki`, { title }])]),
});
const y = (n: number) => `+${n}-00-00T00:00:00Z`;

const ENTITIES: WdEntity[] = [
  e('Q100', 'Karl Marx', {
    P31: [i('Q5')], P569: [t('+1818-05-05T00:00:00Z', 11)], P570: [t(y(1883))], P19: [i('Q110')],
    P551: [stay('Q111', y(1843), y(1845)), stay('Q112', y(1845), y(1848)), stay('Q113', y(1849), y(1883))],
  }, 200),
  e('Q101', 'Friedrich Engels', {
    P31: [i('Q5')], P569: [t('+1820-11-28T00:00:00Z', 11)], P570: [t(y(1895))], P19: [i('Q114')],
    P551: [stay('Q111', '+1844-08-00T00:00:00Z', '+1844-09-00T00:00:00Z'), stay('Q112', y(1845), y(1848)), stay('Q115', y(1850), y(1870)), stay('Q113', y(1870), y(1895))],
  }, 150),
  e('Q120', 'The Manifesto', { P31: [i('Q121')], P50: [i('Q100'), i('Q101')], P577: [t(y(1848))], P291: [i('Q113')] }, 120),
  e('Q110', 'Trier', { P31: [i('Q94')], P625: [c(49.75, 6.64)] }),
  e('Q111', 'Paris', { P31: [i('Q94')], P625: [c(48.86, 2.35)] }),
  e('Q112', 'Brussels', { P31: [i('Q94')], P625: [c(50.85, 4.35)] }),
  e('Q113', 'London', { P31: [i('Q94')], P625: [c(51.51, -0.13)] }),
  e('Q114', 'Barmen', { P31: [i('Q94')], P625: [c(51.27, 7.18)] }),
  e('Q115', 'Manchester', { P31: [i('Q94')], P625: [c(53.48, -2.24)] }),
  e('Q300', 'New Flu pandemic', { P31: [i('Q301')], P580: [t('+2019-12-00T00:00:00Z', 10)], P582: [t('+2023-05-00T00:00:00Z', 10)] }, 200),
  e('Q302', 'Old Death', { P31: [i('Q301')], P580: [t(y(1346))], P582: [t(y(1353))] }, 150),
  e('Q200', 'Plane Co', { P31: [i('Q201')], P571: [t(y(1916))], P2139: [2000, 2001, 2002, 2003, 2004].map((yr, k) => money([50, 52, 48, 40, 44][k] * 1e9, yr)) }, 150),
  e('Q202', 'Jet Co', { P31: [i('Q201')], P571: [t(y(1970))], P2139: [2000, 2001, 2002, 2003, 2004].map((yr, k) => money([30, 40, 49, 45, 43][k] * 1e9, yr)) }, 120),
  e('Q400', 'Romeo and Juliet', { P31: [i('Q121')], P50: [i('Q401')], P577: [t(y(1597))] }, 200),
];
const LABELS: Record<string, string> = { Q5: 'human', Q94: 'city', Q121: 'written work', Q301: 'pandemic', Q201: 'business' };

/** What the query service gives for a spread's parts, as rows. */
const part = (item: string, label: string, when: string, place: string, lon: number, lat: number) => ({
  item: { value: `http://www.wikidata.org/entity/${item}` }, itemLabel: { value: label }, sl: { value: '10' }, t: { value: when },
  place: { value: 'http://www.wikidata.org/entity/Qp' }, placeLabel: { value: place }, coord: { value: `Point(${lon} ${lat})` },
});

async function seeded() {
  const store = new MemoryStore();
  const put = (key: string, body: unknown) => store.set(key, { url: 'test', fetchedAt: '2026-12-15T00:00:00Z', body }, 3600);
  for (const x of ENTITIES) {
    await put(`wd:entity:${x.id}`, x);
    await put(`wdqs:light2:${x.id}`, { ...x, light: true });
    await put(`wp:title:${x.labels!.en.value}`, { asked: x.labels!.en.value, title: x.labels!.en.value, qid: x.id, disambiguation: false, missing: false });
  }
  for (const [id, label] of Object.entries(LABELS)) await put(`wd:label:${id}`, { id, label });
  await put('wdqs:works:Q100:1500', [{ qid: 'Q120', sitelinks: 120, pid: 'P50' }]);
  await put('wdqs:works:Q101:1500', [{ qid: 'Q120', sitelinks: 120, pid: 'P50' }]);
  await put('wdqs:parts:Q300:400', partHits([
    part('Q310', 'New Flu pandemic in Venice', '2020-02-20T00:00:00Z', 'Venice', 12.33, 45.44),
    part('Q311', 'New Flu pandemic in Wuhan', '2019-12-01T00:00:00Z', 'Wuhan', 114.3, 30.59),
    part('Q312', 'New Flu pandemic in London', '2020-02-01T00:00:00Z', 'London', -0.13, 51.51),
  ]));
  await put('wdqs:parts:Q302:400', partHits([
    part('Q320', 'Old Death in Caffa', '1346-09-01T00:00:00Z', 'Caffa', 35.38, 45.03),
    part('Q321', 'Old Death in Venice', '1348-01-01T00:00:00Z', 'Venice', 12.34, 45.43),
    part('Q322', 'Old Death in London', '1348-10-01T00:00:00Z', 'London', -0.12, 51.5),
  ]));
  for (const [q, titles] of Object.entries({ 'karl marx': ['Karl Marx'], 'friedrich engels': ['Friedrich Engels'], 'new flu': ['New Flu pandemic'], 'old death': ['Old Death'] })) {
    await put(`wp:search:4:${q}`, titles);
  }
  for (const x of ENTITIES) await put(`wp:page:${x.labels!.en.value}`, { title: x.labels!.en.value, pageid: 1, text: '<div class="mw-parser-output"><p>Text.</p></div>' });
  await put('wp:page:Karl Marx', {
    title: 'Karl Marx', pageid: 2,
    text: '<div class="mw-parser-output"><p>With <a href="/wiki/Friedrich_Engels">Friedrich Engels</a> he wrote <a href="/wiki/The_Manifesto">The Manifesto</a> in <a href="/wiki/Brussels">Brussels</a>.</p></div>',
  });
  await put('wp:page:Friedrich Engels', {
    title: 'Friedrich Engels', pageid: 3,
    text: '<div class="mw-parser-output"><p>With <a href="/wiki/Karl_Marx">Karl Marx</a> in <a href="/wiki/Brussels">Brussels</a>.</p></div>',
  });
  const raw = new Raw(store, { userAgent: 'test', ttl: { page: 1, entity: 1, discovery: 1, search: 1 } });
  globalThis.fetch = (() => { throw new Error('network used'); }) as typeof fetch;
  return new Service(new Corpus(raw, { topicLinkCap: 50 }), { warm: [] });
}

const ALL = { sources: ['wikipedia', 'wikidata', 'commons'] };

describe('Typed pairs', () => {
  it('splits on vs, and, &, with, / and ⇄, and says which separators can only mean a comparison', () => {
    expect(splitPair('covid vs plague')).toEqual({ a: 'covid', b: 'plague', explicit: true });
    expect(splitPair('Marx and Engels')).toEqual({ a: 'Marx', b: 'Engels', explicit: false });
    expect(splitPair('Boeing / Airbus')).toEqual({ a: 'Boeing', b: 'Airbus', explicit: false });
    expect(splitPair('Davis ⇄ Coltrane')?.explicit).toBe(true);
    expect(splitPair('Impressionism')).toBeNull();
    expect(splitPair('a and b and c')).toBeNull();
  });

  it('resolves each half to an entry, but never splits a whole title', async () => {
    const s = await seeded();
    expect(await s.comparePair('Karl Marx and Friedrich Engels')).toEqual({ id: 'Q100~Q101' });
    expect(await s.comparePair('new flu vs old death')).toEqual({ id: 'Q300~Q302' });
    expect(await s.comparePair('Romeo and Juliet')).toEqual({ id: null });
    expect(await s.comparePair('Karl Marx')).toEqual({ id: null });
  });

  it('reads query-service times and places', () => {
    expect(sparqlYear('1348-07-01T00:00:00Z')).toBeCloseTo(1348.5, 2);
    expect(sparqlYear('-1346-01-01T00:00:00Z')).toBe(-1345);
  });
});

describe('Two lives', () => {
  it('draws where each lived, finds the work they wrote together, and where they were at once', async () => {
    const s = await seeded();
    const cmp = (await s.compare('Q100~Q101', ALL))!;
    expect(cmp.mode).toBe('lives');
    expect(cmp.a.short).toBe('Marx');
    expect(cmp.a.zero).toBeCloseTo(1818.35, 1);
    expect(cmp.startAligned).toBe(false);
    const together = cmp.items.filter((x) => x.rung === 'together');
    expect(together.map((x) => [x.title, x.entry, x.src])).toEqual([['The Manifesto', 'Q120', ['wikidata']]]);
    const both = cmp.items.filter((x) => x.rung === 'sameBoth').map((x) => x.where);
    expect(both).toEqual(expect.arrayContaining(['Paris', 'Brussels', 'London']));
    expect(cmp.items.some((x) => x.rung === 'sameTime' && x.title === 'Marx in London, Engels in Manchester')).toBe(true);
    const rows = Object.fromEntries(cmp.rows.map((r) => [r.place, r]));
    expect(rows.Manchester.a).toEqual([]);
    expect(rows.Brussels.a).toEqual([[1845, 1848]]);
    expect(cmp.hinges[0].label).toMatch(/^Brussels|^London|^Paris/);
    expect(cmp.verdict).toMatch(/overlap for 63 years/);
    // Both searches found Brussels: the first rung, before what they did together.
    expect(cmp.items[0]).toMatchObject({ rung: 'shared', title: 'Brussels', entry: 'Q112' });
    expect(cmp.verdict).toMatch(/^Your two searches share 1 entry\./);
  });

  it('partners come from the article and relations, same kind of thing only', async () => {
    const s = await seeded();
    const p = await s.comparePartners('Q100', ALL);
    expect(p.map((x) => [x.compare, x.title])).toEqual([['Q100~Q101', 'Friedrich Engels']]);
  });

  it('needs Wikidata: without it there is nothing to compare', async () => {
    const s = await seeded();
    expect(await s.compare('Q100~Q101', { sources: ['wikipedia'] })).toBeNull();
    expect(await s.compare('nonsense', ALL)).toBeNull();
  });
});

describe('Two spreads, centuries apart', () => {
  it('opens aligned by first record, with the places both reached', async () => {
    const s = await seeded();
    const cmp = (await s.compare('Q300~Q302', ALL))!;
    expect(cmp.mode).toBe('spread');
    expect(cmp.startAligned).toBe(true);
    expect(cmp.alignLabel).toBe('Since first record');
    expect(cmp.alignUnit).toBe('month');
    expect(cmp.b.zero).toBe(1346);
    const places = cmp.items.filter((x) => x.rung === 'samePlace').map((x) => x.title);
    expect(places.sort()).toEqual(['London', 'Venice']);
    const echo = cmp.items.find((x) => x.rung === 'echo' && x.title === 'Reached Venice')!;
    expect(echo.when).toBe('Month 3 · month 24');
    expect(cmp.hinges[0].place).toBe(cmp.rows[0].place);
    expect(cmp.verdict).toMatch(/aligned by first record/);
  });
});

describe('Two companies', () => {
  it('draws yearly revenue in one unit, and finds where the lead changed', async () => {
    const s = await seeded();
    const cmp = (await s.compare('Q200~Q202', ALL))!;
    expect(cmp.mode).toBe('figures');
    expect(cmp.series?.measure).toBe('Revenue');
    expect(cmp.series?.unit).toBe('US$ bn a year');
    expect(cmp.series?.a[0]).toEqual([2000, 50]);
    const leads = cmp.items.filter((x) => x.rung === 'sameTime').map((x) => [x.title, x.when]);
    expect(leads).toEqual([['Jet Co ahead on revenue', '2002'], ['Plane Co ahead on revenue', '2004']]);
    expect(cmp.verdict).toMatch(/lead changed 2 times/);
  });
});

describe('Over HTTP', () => {
  it('serves the three compare routes in the contract\'s shapes', async () => {
    const app = await buildApp(await seeded(), { corsOrigin: [] });
    const get = async (url: string) => (await app.inject({ method: 'GET', url })).json();
    expect(Compare.parse(await get('/v1/compare/Q100~Q101')).a.title).toBe('Karl Marx');
    expect(await get('/v1/compare/Q1~Q2?sources=wikipedia')).toBeNull();
    expect(ComparePair.parse(await get('/v1/compare-pair?q=new%20flu%20vs%20old%20death')).id).toBe('Q300~Q302');
    expect(z.array(ComparePartner).parse(await get('/v1/entries/Q100/compare-partners')).map((p) => p.compare)).toEqual(['Q100~Q101']);
    await app.close();
  });
});

describe('Places too broad to meet in', () => {
  it('countries, continents and confederations do not count; towns do', async () => {
    const { coarse } = await import('./compare');
    expect(coarse('confederation of 39 German-speaking states in Central Europe')).toBe(true);
    expect(coarse('continent on Earth')).toBe(true);
    expect(coarse('country in Western Europe')).toBe(true);
    expect(coarse('city in the state of New York, United States')).toBe(false);
    expect(coarse('capital and largest city of France')).toBe(false);
    expect(coarse('marginal mediterranean sea of the Atlantic Ocean')).toBe(true);
    expect(coarse(undefined)).toBe(false);
  });
});
