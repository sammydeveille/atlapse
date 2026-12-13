// The service over a raw cache seeded by hand: no network. This is also the
// point of the design: the model is derived from whatever the raw cache holds.
import { describe, expect, it } from 'vitest';
import { MemoryStore } from './raw/store';
import { Raw, type WdClaim, type WdEntity } from './raw/wiki';
import { Corpus } from './model/corpus';
import { MemoryModelStore, type ModelStore } from './model/persist';
import { Service } from './service';

const t = (s: string, p = 9): WdClaim => ({ rank: 'normal', mainsnak: { snaktype: 'value', property: 'P', datavalue: { type: 'time', value: { time: s, precision: p } } } });
const i = (id: string): WdClaim => ({ rank: 'normal', mainsnak: { snaktype: 'value', property: 'P', datavalue: { type: 'wikibase-entityid', value: { id } } } });
const c = (lat: number, lon: number): WdClaim => ({ rank: 'normal', mainsnak: { snaktype: 'value', property: 'P625', datavalue: { type: 'globecoordinate', value: { latitude: lat, longitude: lon } } } });
const e = (id: string, title: string, claims: Record<string, WdClaim[]>, sl = 50): WdEntity => ({
  id, labels: { en: { value: title } }, descriptions: { en: { value: `about ${title}` } }, claims,
  sitelinks: Object.fromEntries([['enwiki', { title }], ...Array.from({ length: sl }, (_, k) => [`x${k}wiki`, { title }])]),
});

const ENTITIES: WdEntity[] = [
  e('Q1', 'Painter One', { P31: [i('Q5')], P106: [i('Q90')], P569: [t('+1853-00-00T00:00:00Z')], P570: [t('+1890-00-00T00:00:00Z')], P19: [i('Q10')] }, 200),
  e('Q2', 'Night Sky', { P31: [i('Q91')], P170: [i('Q1')], P1071: [i('Q10')], P571: [t('+1889-00-00T00:00:00Z')] }, 120),
  e('Q3', 'World Fair', { P31: [i('Q92')], P585: [t('+1889-00-00T00:00:00Z')], P625: [c(48.86, 2.3)] }, 150),
  e('Q4', 'Old Arena', { P31: [i('Q93')], P571: [t('+0090-00-00T00:00:00Z')], P625: [c(43.68, 4.63)] }, 60),
  e('Q10', 'Small Town', { P31: [i('Q94')], P625: [c(43.79, 4.83)] }, 40),
  // A small lineage: three styles that follow and influence each other, and a movement from outside the topic.
  e('Q20', 'Music Family', { P31: [i('Q95')], P571: [t('+1895-00-00T00:00:00Z')] }, 90),
  e('Q21', 'Style A', { P31: [i('Q95')], P571: [t('+1900-00-00T00:00:00Z')] }, 80),
  e('Q22', 'Style B', { P31: [i('Q95')], P571: [t('+1920-00-00T00:00:00Z')], P155: [i('Q21')] }, 70),
  e('Q23', 'Style C', { P31: [i('Q95')], P571: [t('+1940-00-00T00:00:00Z')], P737: [i('Q22'), i('Q30'), i('Q31')] }, 60),
  e('Q30', 'Movement X', { P31: [i('Q96')], P571: [t('+1910-00-00T00:00:00Z')] }, 50),
  // The same idea under a second item and a lower-case title: merged into Movement X.
  e('Q31', 'movement X', { P31: [i('Q96')], P571: [t('+1911-00-00T00:00:00Z')] }, 20),
  // Linked from the article in passing: dated, follows Style A on Wikidata, but a team is not an idea.
  e('Q40', 'Team T', { P31: [i('Q97')], P571: [t('+1903-00-00T00:00:00Z')], P155: [i('Q21')] }, 45),
];
const LABELS: Record<string, string> = { Q5: 'human', Q90: 'painter', Q91: 'painting', Q92: "world's fair", Q93: 'amphitheatre', Q94: 'town', Q95: 'music genre', Q96: 'art movement', Q97: 'baseball team' };

async function seeded(model?: ModelStore, version = 'v1') {
  const store = new MemoryStore();
  const put = (key: string, body: unknown) => store.set(key, { url: 'test', fetchedAt: '2026-12-12T00:00:00Z', body }, 3600);
  for (const x of ENTITIES) {
    await put(`wd:entity:${x.id}`, x);
    // What the query service would give for list rows: the same claims, flagged light.
    await put(`wdqs:light2:${x.id}`, { ...x, light: true });
  }
  for (const [id, label] of Object.entries(LABELS)) await put(`wd:label:${id}`, { id, label });
  for (const x of ENTITIES) await put(`wp:title:${x.labels!.en.value}`, { asked: x.labels!.en.value, title: x.labels!.en.value, qid: x.id, disambiguation: false, missing: false });
  await put('wp:page:Painter One', {
    title: 'Painter One', pageid: 1,
    text: '<div class="mw-parser-output"><p>A painter born in <a href="/wiki/Small_Town">Small Town</a>. He painted <a href="/wiki/Night_Sky">Night Sky</a>.</p></div>',
  });
  await put('wp:page:Night Sky', { title: 'Night Sky', pageid: 3, text: '<div class="mw-parser-output"><p>A painting by <a href="/wiki/Painter_One">Painter One</a>.</p></div>' });
  await put('wp:page:Music Family', {
    title: 'Music Family', pageid: 4,
    text: '<div class="mw-parser-output"><p>It began with <a href="/wiki/Style_A">Style A</a>, then <a href="/wiki/Style_B">Style B</a> and <a href="/wiki/Style_C">Style C</a>. A <a href="/wiki/Team_T">Team T</a> pitcher used the word.</p></div>',
  });
  await put('wp:lead:Style C', {
    title: 'Style C', pageid: 5,
    text: '<div class="mw-parser-output"><table class="infobox"><tr><th class="infobox-label">Stylistic origins</th><td class="infobox-data"><a href="/wiki/Style_A">Style A</a><sup>[1]</sup>, <a href="/wiki/Style_B">Style B</a></td></tr></table><p>A style.</p></div>',
  });
  // Painter One's works, as the query service lists them: one painting, plus an undated sketch it filters out upstream.
  await put('wdqs:works:Q1:1500', [{ qid: 'Q2', sitelinks: 120, pid: 'P170' }]);
  await put('wdqs:around2:43.79,4.83,50:300', [{ qid: 'Q4', sitelinks: 60 }, { qid: 'Q10', sitelinks: 40 }]);
  for (const t of ['1889', '1880s', '1870s', '1890s', '1871', '1860s']) {
    await put(`wp:page:${t}`, { title: t, pageid: 2, text: '<div class="mw-parser-output"><ul><li><a href="/wiki/World_Fair">World Fair</a></li></ul></div>' });
  }
  const raw = new Raw(store, { userAgent: 'test', ttl: { page: 1, entity: 1, discovery: 1, search: 1 } });
  // Any upstream call would fail the test: everything must come from the cache.
  globalThis.fetch = (() => { throw new Error('network used'); }) as typeof fetch;
  const corpus = new Corpus(raw, { topicLinkCap: 50, store: model, version });
  return new Service(corpus, { warm: ['Q1'] });
}

/** A service whose raw cache is empty and whose network fails: it can answer only from the model store. */
function bare(model: ModelStore, version: string) {
  const raw = new Raw(new MemoryStore(), { userAgent: 'test', ttl: { page: 1, entity: 1, discovery: 1, search: 1 } });
  return new Service(new Corpus(raw, { topicLinkCap: 50, store: model, version }), { warm: ['Q1'] });
}

describe('Derived model kept between runs', () => {
  it('a later run serves the topic and its entries from the store, without the raw cache', async () => {
    const model = new MemoryModelStore();
    const first = await (await seeded(model)).topic('Q1', {}, ALL);
    await new Promise((r) => setTimeout(r, 0)); // writes are fire-and-forget
    const again = await bare(model, 'v1').topic('Q1', {}, ALL);
    expect(again.members.map((m) => m.id)).toEqual(first.members.map((m) => m.id));
    expect(again.lead).toEqual(first.lead);
  });
  it('rows from another version of the derivation are not served', async () => {
    const model = new MemoryModelStore();
    await (await seeded(model, 'v1')).topic('Q1', {}, ALL);
    await new Promise((r) => setTimeout(r, 0));
    await expect(bare(model, 'v2').topic('Q1', {}, ALL)).rejects.toThrow();
  });
});

const ALL = { sources: ['wikipedia', 'wikidata', 'commons'] };

describe('Service on a seeded raw cache', () => {
  it('builds a topic from the seed article, with true totals and the lead as links', async () => {
    const s = await seeded();
    const tp = await s.topic('Q1', {}, ALL);
    expect(tp.members.map((m) => m.id).sort()).toEqual(['Q1', 'Q10', 'Q2']);
    expect(tp.stats.total).toBe(3);
    expect(tp.lead.some((x) => 'link' in x && x.to === 'Q2' && !x.out)).toBe(true);
    const brushed = await s.topic('Q1', { types: ['work'] }, ALL);
    expect(brushed.members.map((m) => m.id)).toEqual(['Q2']);
    expect(brushed.unfilteredTotal).toBe(3);
  });

  it('an entry opens in its home topic, with Wikidata facts and typed connections both ways', async () => {
    const s = await seeded();
    await s.topic('Q1', {}, ALL);
    const en = await s.entry('Q2', undefined, ALL);
    expect(en.topic).toBe('Q1');
    expect(en.facts.find((f) => f.label === 'Created by')).toMatchObject({ value: 'Painter One', linkTo: 'Q1' });
    const back = await s.connections('Q1', 'Q1', ALL);
    expect(back.find((g) => g.label === 'Created')?.rows[0].target.id).toBe('Q2');
  });

  it('Here, at other times: near the place, outside the topic; Elsewhere: same years, far away', async () => {
    const s = await seeded();
    await s.topic('Q1', {}, ALL);
    const near = await s.near('Q2', ALL);
    expect(near.items.map((x) => x.id)).toEqual(['Q4']);
    expect(near.items[0].distanceKm).toBeGreaterThan(10);
    const same = await s.sameTime('Q2', ALL);
    expect(same.window).toEqual([1879, 1899]);
    expect(same.items.map((x) => x.id)).toEqual(['Q3']);
  });

  it('without Wikidata, place and time go, and so do the facts', async () => {
    const s = await seeded();
    await s.topic('Q1', {}, ALL);
    const en = await s.entry('Q2', 'Q1', { sources: ['wikipedia'] });
    expect(en.place).toBeUndefined();
    expect(en.facts).toEqual([]);
  });
  it('a lineage links the topic ideas earlier to later, and marks ideas from other topics', async () => {
    const s = await seeded();
    const l = await s.lineage('Q20', ALL);
    expect(l.nodes.map((n) => [n.id, n.out])).toEqual([['Q21', false], ['Q30', true], ['Q22', false], ['Q23', false]]);
    const read = l.links.map((x) => `${x.from} ${x.label} ${x.to} ${x.kind} ${x.sources.join('+')}`).sort();
    expect(read).toEqual([
      'Q21 is a stylistic origin of Q23 grew wikipedia',
      'Q21 was followed by Q22 grew wikidata',
      'Q22 influenced Q23 grew wikidata+wikipedia',
      'Q30 influenced Q23 drew wikidata',
    ]);
    expect((await s.lineage('Q20', { sources: ['wikipedia'] })).nodes).toEqual([]);
  });

  it('a person\'s works come dated, with the role most of them share', async () => {
    const s = await seeded();
    const w = await s.works('Q1', ALL);
    expect(w.role).toBe('made');
    expect(w.total).toBe(1);
    expect(w.items.map((x) => [x.id, x.time?.y])).toEqual([['Q2', 1889]]);
    expect((await s.works('Q1', { sources: ['wikipedia'] })).items).toEqual([]);
  });
});
