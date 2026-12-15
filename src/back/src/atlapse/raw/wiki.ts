// Fetchers for Wikipedia, Wikidata, the Wikidata Query Service and Commons.
// Each returns the raw response (or one record of a batched response), read
// through the raw cache. Nothing here interprets the data: that is model/.
import type { RawRecord, RawStore } from './store';
import { getJson } from './http';

const WP = 'https://en.wikipedia.org/w/api.php';
const WD = 'https://www.wikidata.org/w/api.php';
const WDQS = 'https://query.wikidata.org/sparql';
const COMMONS = 'https://commons.wikimedia.org/w/api.php';

export type WdSnak = { snaktype: string; property: string; datavalue?: { type: string; value: any } };
export type WdClaim = { mainsnak: WdSnak; rank: 'preferred' | 'normal' | 'deprecated'; qualifiers?: Record<string, WdSnak[]>; references?: unknown[] };
export type WdEntity = {
  id: string;
  missing?: string;
  labels?: Record<string, { value: string }>;
  descriptions?: Record<string, { value: string }>;
  claims?: Record<string, WdClaim[]>;
  sitelinks?: Record<string, { title: string }>;
  /** Set on entities built from the query service (see light()): how many Wikipedias, without the list. */
  sitelinkCount?: number;
  light?: true;
  /** Light entities only: English labels of the items their claims name (classes, places), so no second request is needed. */
  refLabels?: Record<string, string>;
  /** Light entities only: coordinates of the places their claims name, so the places need no second read. */
  refCoords?: Record<string, { lon: number; lat: number }>;
};
export type WdLabel = { id: string; label?: string; description?: string };
export type TitleInfo = { asked: string; title: string; qid?: string; disambiguation: boolean; missing: boolean };
export type ParsedPage = { title: string; pageid: number; text: string };
export type AroundHit = { qid: string; sitelinks: number };
export type WorkHit = { qid: string; sitelinks: number; pid: string };
/** `t`: a fractional year (a month is a twelfth). */
export type PartHit = { qid: string; title: string; sitelinks: number; t: number; place: string; lon: number; lat: number };
/** Ties from a work to the person behind it: creator, performer, author, composer, director. */
export const WORK_PROPS = ['P170', 'P175', 'P50', 'P86', 'P57'];
export type ImageInfo = { url?: string; thumb?: string; descriptionUrl?: string; artist?: string; licence?: string; credit?: string };

const chunk = <T>(xs: T[], n: number) => Array.from({ length: Math.ceil(xs.length / n) }, (_, i) => xs.slice(i * n, i * n + n));
const qs = (base: string, p: Record<string, string>) =>
  `${base}?${new URLSearchParams({ format: 'json', formatversion: '2', ...p }).toString()}`;
const normTitle = (t: string) => {
  const s = t.replace(/_/g, ' ').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export class Raw {
  private inflight = new Map<string, Promise<RawRecord<any>>>();
  constructor(private store: RawStore, private o: { userAgent: string; token?: string; ttl: { page: number; entity: number; discovery: number; search: number } }) {}

  get storeKind() { return this.store.kind; }

  /** Read through the cache, sharing one fetch between concurrent callers. */
  private async cached<T>(key: string, ttl: number, url: string, fetcher: () => Promise<T>): Promise<RawRecord<T>> {
    const hit = await this.store.get<T>(key);
    if (hit) return hit;
    const running = this.inflight.get(key);
    if (running) return running;
    const p = (async () => {
      let body: T;
      try {
        body = await fetcher();
      } catch (e) {
        // Upstream refused or failed: an expired copy beats no answer.
        const stale = await this.store.getStale?.<T>(key).catch(() => null);
        if (stale) return stale;
        throw e;
      }
      const rec: RawRecord<T> = { url, fetchedAt: new Date().toISOString(), body };
      await this.store.set(key, rec, ttl);
      return rec;
    })().finally(() => this.inflight.delete(key));
    this.inflight.set(key, p);
    return p;
  }

  /** Batched reads: cached per item, missing items fetched `size` at a time. */
  private async batched<T>(keys: string[], keyOf: (k: string) => string, ttl: number, size: number,
    fetchMany: (ks: string[]) => Promise<{ url: string; items: Map<string, T> }>): Promise<Map<string, RawRecord<T>>> {
    const out = new Map<string, RawRecord<T>>();
    const missing: string[] = [];
    await Promise.all([...new Set(keys)].map(async (k) => {
      const hit = await this.store.get<T>(keyOf(k));
      if (hit) out.set(k, hit); else missing.push(k);
    }));
    await Promise.all(chunk(missing, size).map(async (ks) => {
      let got: { url: string; items: Map<string, T> };
      try {
        got = await fetchMany(ks);
      } catch (e) {
        // As in cached(): expired copies, if every key of the batch has one.
        const stale = await Promise.all(ks.map((k) => this.store.getStale?.<T>(keyOf(k)).catch(() => null) ?? null));
        if (!stale.every(Boolean)) throw e;
        ks.forEach((k, i) => out.set(k, stale[i]!));
        return;
      }
      const { url, items } = got;
      const fetchedAt = new Date().toISOString();
      await Promise.all(ks.map(async (k) => {
        const body = items.get(k);
        if (body === undefined) return;
        const rec = { url, fetchedAt, body };
        out.set(k, rec);
        await this.store.set(keyOf(k), rec, ttl);
      }));
    }));
    return out;
  }

  private get = <T>(url: string, accept?: string, timeoutMs?: number) => getJson<T>(url, { userAgent: this.o.userAgent, token: this.o.token, accept, timeoutMs });

  // ── Wikipedia ──────────────────────────────────────────────────────

  /** A whole article as HTML (action=parse), redirects followed. */
  page(title: string): Promise<RawRecord<ParsedPage>> {
    const t = normTitle(title);
    const url = qs(WP, { action: 'parse', page: t, prop: 'text', redirects: '1', disableeditsection: '1', disabletoc: '1', disablelimitreport: '1', maxlag: '5' });
    return this.cached(`wp:page:${t}`, this.o.ttl.page, url, async () => {
      const r = await this.get<{ parse: { title: string; pageid: number; text: string } }>(url);
      return { title: r.parse.title, pageid: r.parse.pageid, text: r.parse.text };
    });
  }

  /** Only the lead section of an article (where the infobox sits): far smaller than the whole page. */
  lead(title: string): Promise<RawRecord<ParsedPage>> {
    const t = normTitle(title);
    const url = qs(WP, { action: 'parse', page: t, prop: 'text', section: '0', redirects: '1', disableeditsection: '1', disabletoc: '1', disablelimitreport: '1', maxlag: '5' });
    return this.cached(`wp:lead:${t}`, this.o.ttl.page, url, async () => {
      const r = await this.get<{ parse: { title: string; pageid: number; text: string } }>(url);
      return { title: r.parse.title, pageid: r.parse.pageid, text: r.parse.text };
    });
  }

  /** Titles to Wikidata ids, following redirects; flags disambiguation pages. */
  async titles(titles: string[]): Promise<Map<string, TitleInfo>> {
    const recs = await this.batched<TitleInfo>(titles.map(normTitle), (t) => `wp:title:${t}`, this.o.ttl.page, 50, async (ts) => {
      const url = qs(WP, { action: 'query', titles: ts.join('|'), prop: 'pageprops', ppprop: 'wikibase_item|disambiguation', redirects: '1', maxlag: '5' });
      const r = await this.get<{ query: { normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[]; pages: { title: string; missing?: boolean; pageprops?: { wikibase_item?: string; disambiguation?: string } }[] } }>(url);
      const hop = new Map<string, string>();
      for (const n of r.query.normalized ?? []) hop.set(n.from, n.to);
      for (const n of r.query.redirects ?? []) hop.set(n.from, n.to);
      const pages = new Map(r.query.pages.map((p) => [p.title, p]));
      const items = new Map<string, TitleInfo>();
      for (const asked of ts) {
        let t = asked;
        for (let i = 0; i < 3 && hop.has(t); i++) t = hop.get(t)!;
        const p = pages.get(t);
        items.set(asked, { asked, title: t, qid: p?.pageprops?.wikibase_item, disambiguation: p?.pageprops?.disambiguation !== undefined, missing: !p || !!p.missing });
      }
      return { url, items };
    });
    return new Map([...recs].map(([k, v]) => [k, v.body]));
  }

  /**
   * Every article a page links to, with its Wikidata id, in one to a few
   * requests (500 links each), redirects followed. Resolving the same links
   * 50 titles at a time took a dozen requests per article, and Wikipedia
   * throttles that burst. Keyed by the title as linked and as resolved.
   */
  async linkTargets(title: string): Promise<RawRecord<TitleInfo[]>> {
    const t = normTitle(title);
    const first = qs(WP, { action: 'query', generator: 'links', titles: t, gplnamespace: '0', gpllimit: 'max', prop: 'pageprops', ppprop: 'wikibase_item|disambiguation', redirects: '1', maxlag: '5' });
    return this.cached(`wp:links:${t}`, this.o.ttl.page, first, async () => {
      type R = { continue?: Record<string, string>; query?: { redirects?: { from: string; to: string }[]; pages?: { title: string; missing?: boolean; pageprops?: { wikibase_item?: string; disambiguation?: string } }[] } };
      const out = new Map<string, TitleInfo>();
      const from = new Map<string, string>();
      let cont: Record<string, string> | undefined;
      for (let i = 0; i < 12; i++) {
        const r = await this.get<R>(cont ? `${first}&${new URLSearchParams(cont)}` : first);
        for (const x of r.query?.redirects ?? []) from.set(x.from, x.to);
        for (const p of r.query?.pages ?? []) {
          out.set(p.title, { asked: p.title, title: p.title, qid: p.pageprops?.wikibase_item, disambiguation: p.pageprops?.disambiguation !== undefined, missing: !!p.missing });
        }
        if (!r.continue) break;
        cont = r.continue;
      }
      for (const [a, to] of from) { const i = out.get(to); if (i) out.set(a, { ...i, asked: a }); }
      return [...out.values()];
    });
  }

  /** The image each article leads with (what Wikipedia itself shows), by title; `file` is absent when there is none. */
  async pageImages(titles: string[]): Promise<Map<string, { file?: string }>> {
    const recs = await this.batched<{ file?: string }>(titles.map(normTitle), (t) => `wp:pageimage:${t}`, this.o.ttl.page, 50, async (ts) => {
      const url = qs(WP, { action: 'query', titles: ts.join('|'), prop: 'pageimages', piprop: 'name', pilimit: '50', redirects: '1', maxlag: '5' });
      const r = await this.get<{ query: { normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[]; pages: { title: string; pageimage?: string }[] } }>(url);
      const hop = new Map<string, string>();
      for (const n of [...(r.query.normalized ?? []), ...(r.query.redirects ?? [])]) hop.set(n.from, n.to);
      const pages = new Map(r.query.pages.map((p) => [p.title, p]));
      const items = new Map<string, { file?: string }>();
      for (const asked of ts) {
        let t = asked;
        for (let i = 0; i < 3 && hop.has(t); i++) t = hop.get(t)!;
        const f = pages.get(t)?.pageimage;
        items.set(asked, f ? { file: f.replace(/_/g, ' ') } : {});
      }
      return { url, items };
    });
    return new Map([...recs].map(([k, v]) => [k, v.body]));
  }

  /** Full-text search, in Wikipedia's own ranking. */
  search(q: string, limit = 10): Promise<RawRecord<string[]>> {
    const n = q.trim().toLowerCase();
    const url = qs(WP, { action: 'query', list: 'search', srsearch: n, srlimit: String(limit), srprop: '', maxlag: '5' });
    return this.cached(`wp:search:${limit}:${n}`, this.o.ttl.search, url, async () => {
      const r = await this.get<{ query: { search: { title: string }[] } }>(url);
      return r.query.search.map((s) => s.title);
    });
  }

  /** Title prefix search, for suggestions while typing. */
  prefix(q: string, limit = 8): Promise<RawRecord<string[]>> {
    const n = q.trim().toLowerCase();
    const url = qs(WP, { action: 'query', list: 'prefixsearch', pssearch: n, pslimit: String(limit), psnamespace: '0', maxlag: '5' });
    return this.cached(`wp:prefix:${limit}:${n}`, this.o.ttl.search, url, async () => {
      const r = await this.get<{ query: { prefixsearch: { title: string }[] } }>(url);
      return r.query.prefixsearch.map((s) => s.title);
    });
  }

  /** Articles with coordinates within 10 km (the API's maximum), nearest first. */
  geosearch(lon: number, lat: number, limit = 100): Promise<RawRecord<string[]>> {
    const k = `${lat.toFixed(3)},${lon.toFixed(3)}`;
    const url = qs(WP, { action: 'query', list: 'geosearch', gscoord: `${lat}|${lon}`, gsradius: '10000', gslimit: String(limit), maxlag: '5' });
    return this.cached(`wp:geo:${k}:${limit}`, this.o.ttl.discovery, url, async () => {
      const r = await this.get<{ query: { geosearch: { title: string }[] } }>(url);
      return r.query.geosearch.map((s) => s.title);
    });
  }

  // ── Wikidata ───────────────────────────────────────────────────────

  /** Whole entities: English labels and descriptions, all claims, all sitelinks. */
  async entities(qids: string[]): Promise<Map<string, RawRecord<WdEntity>>> {
    return this.batched<WdEntity>(qids, (q) => `wd:entity:${q}`, this.o.ttl.entity, 50, async (ids) => {
      const url = qs(WD, { action: 'wbgetentities', ids: ids.join('|'), props: 'labels|descriptions|claims|sitelinks', languages: 'en', maxlag: '5' });
      const r = await this.get<{ entities: Record<string, WdEntity> }>(url);
      return { url, items: new Map(Object.entries(r.entities).filter(([, e]) => !e.missing)) };
    });
  }

  /**
   * Just what a list row needs (class, dates, place, picture, notability),
   * for many items in one query-service request. A whole entity can be a
   * megabyte of claims, and Wikidata rate-limits by volume: a strip that
   * fetched 150 of them was refused for minutes. Shaped as a WdEntity with
   * only the best-ranked claims of LIGHT_PROPS, marked light.
   */
  async light(qids: string[]): Promise<Map<string, RawRecord<WdEntity>>> {
    return this.batched<WdEntity>(qids, (q) => `wdqs:light2:${q}`, this.o.ttl.entity, 120, async (ids) => {
      // Truthy values (wdt:) are the best-ranked ones; dates go through the statement for their precision;
      // the places an entry names come with their coordinates. One query: the query service limits query
      // time per minute, so parallel parts only got refused. Names of classes and places are not joined
      // here (a label join made it 10x slower): Corpus reads them as labels, a cheap request.
      const times = LIGHT_PROPS.filter((p) => TIME_PROPS.has(p));
      const query = `SELECT ?item ?pid ?v ?pr ?sl ?lab ?desc ?title ?pl ?c WHERE {
        VALUES ?item { ${ids.map((q) => `wd:${q}`).join(' ')} }
        { ?item wikibase:sitelinks ?sl .
          OPTIONAL { ?item rdfs:label ?lab FILTER(LANG(?lab) = "en") }
          OPTIONAL { ?item schema:description ?desc FILTER(LANG(?desc) = "en") }
          OPTIONAL { ?art schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?title } }
        UNION
        { VALUES ?pid { ${LIGHT_PROPS.filter((p) => !TIME_PROPS.has(p)).map((p) => `wdt:${p}`).join(' ')} } ?item ?pid ?v . }
        UNION
        { VALUES ?pp { ${PLACE_PROPS.map((p) => `wdt:${p}`).join(' ')} } ?item ?pp ?pl . ?pl wdt:P625 ?c . }
        UNION
        { VALUES (?pid ?ps ?psv) { ${times.map((p) => `(wdt:${p} p:${p} psv:${p})`).join(' ')} }
          ?item ?ps ?st . ?st a wikibase:BestRank ; ?psv ?vn . ?vn wikibase:timeValue ?v ; wikibase:timePrecision ?pr . }
      }`;
      const r = await getJson<{ results: { bindings: Record<string, { value: string; type: string; datatype?: string }>[] } }>(WDQS, {
        userAgent: this.o.userAgent, accept: 'application/sparql-results+json', timeoutMs: 30_000, tries: 3, body: new URLSearchParams({ query }),
      });
      return { url: WDQS, items: lightEntities(r.results.bindings) };
    });
  }

  /** Labels only, for classes and fact values that need a name but not a place or date. */
  async labels(qids: string[]): Promise<Map<string, WdLabel>> {
    const recs = await this.batched<WdLabel>(qids, (q) => `wd:label:${q}`, this.o.ttl.entity, 50, async (ids) => {
      const url = qs(WD, { action: 'wbgetentities', ids: ids.join('|'), props: 'labels|descriptions', languages: 'en', maxlag: '5' });
      const r = await this.get<{ entities: Record<string, WdEntity> }>(url);
      const items = new Map<string, WdLabel>();
      for (const [id, e] of Object.entries(r.entities)) items.set(id, { id, label: e.labels?.en?.value, description: e.descriptions?.en?.value });
      return { url, items };
    });
    return new Map([...recs].map(([k, v]) => [k, v.body]));
  }

  /**
   * Dated items with coordinates within `km` and an English article, most
   * linked first. Administrative areas and transport hubs are left out: they
   * outnumber everything else and their dates are when they became such.
   */
  around(lon: number, lat: number, km: number, limit = 300): Promise<RawRecord<AroundHit[]>> {
    const k = `${lat.toFixed(2)},${lon.toFixed(2)},${km}`;
    const admin = ['Q484170', 'Q6465', 'Q15284', 'Q486972', 'Q1248784', 'Q644371', 'Q55488', 'Q747074', 'Q3266850', 'Q13220204', 'Q702842', 'Q2039348']
      .map((q) => `wd:${q}`).join(' ');
    const query = `SELECT ?item ?sl WHERE {
      SERVICE wikibase:around { ?item wdt:P625 ?loc . bd:serviceParam wikibase:center "Point(${lon.toFixed(4)} ${lat.toFixed(4)})"^^geo:wktLiteral . bd:serviceParam wikibase:radius "${km}" . }
      FILTER EXISTS { ?item wdt:P571|wdt:P580|wdt:P585|wdt:P577|wdt:P1619|wdt:P569 [] }
      MINUS { VALUES ?admin { ${admin} } ?item wdt:P31 ?admin }
      ?item wikibase:sitelinks ?sl . FILTER(?sl >= 3)
      ?art schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> .
    } ORDER BY DESC(?sl) LIMIT ${limit}`;
    const url = `${WDQS}?query=${encodeURIComponent(query)}`;
    return this.cached(`wdqs:around2:${k}:${limit}`, this.o.ttl.discovery, WDQS, async () => {
      const r = await this.get<{ results: { bindings: { item: { value: string }; sl: { value: string } }[] } }>(url, 'application/sparql-results+json', 50_000);
      return r.results.bindings.map((b) => ({ qid: b.item.value.split('/').pop()!, sitelinks: Number(b.sl.value) }));
    });
  }

  /**
   * The works a person made, performed, wrote, composed or directed, that
   * carry a date, best known first. Only ids, how known each is and the
   * property that ties it to the person: rows are read through light().
   */
  works(qid: string, limit = 1500): Promise<RawRecord<WorkHit[]>> {
    const query = `SELECT ?item ?sl ?p WHERE {
      VALUES ?p { ${WORK_PROPS.map((p) => `wdt:${p}`).join(' ')} }
      ?item ?p wd:${qid} .
      FILTER EXISTS { ?item wdt:P577|wdt:P571|wdt:P1191|wdt:P585 [] }
      ?item wikibase:sitelinks ?sl .
    } ORDER BY DESC(?sl) LIMIT ${limit}`;
    const url = `${WDQS}?query=${encodeURIComponent(query)}`;
    return this.cached(`wdqs:works:${qid}:${limit}`, this.o.ttl.discovery, WDQS, async () => {
      const r = await this.get<{ results: { bindings: { item: { value: string }; sl: { value: string }; p: { value: string } }[] } }>(url, 'application/sparql-results+json', 50_000);
      return r.results.bindings.map((b) => ({ qid: b.item.value.split('/').pop()!, sitelinks: Number(b.sl.value), pid: b.p.value.split('/').pop()! }));
    });
  }

  /**
   * The dated, placed parts of a happening that spread (a pandemic by
   * country, a war by front): items that are part of it or that it lists as
   * parts, with their start and the place they are in. For comparisons.
   */
  parts(qid: string, limit = 400): Promise<RawRecord<PartHit[]>> {
    const query = `SELECT ?item ?itemLabel ?sl ?t ?place ?placeLabel ?coord WHERE {
      { ?item wdt:P361 wd:${qid} } UNION { wd:${qid} wdt:P527 ?item }
      ?item wdt:P580|wdt:P585|wdt:P571 ?t .
      { ?item wdt:P625 ?coord . BIND(?item AS ?place) } UNION { ?item wdt:P276 ?place . ?place wdt:P625 ?coord }
        UNION { ?item wdt:P17 ?place . ?place wdt:P625 ?coord }
      ?item wikibase:sitelinks ?sl .
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    } ORDER BY DESC(?sl) LIMIT ${limit}`;
    const url = `${WDQS}?query=${encodeURIComponent(query)}`;
    return this.cached(`wdqs:parts:${qid}:${limit}`, this.o.ttl.discovery, WDQS, async () => {
      type B = Record<'item' | 'itemLabel' | 'sl' | 't' | 'place' | 'placeLabel' | 'coord', { value: string } | undefined>;
      const r = await this.get<{ results: { bindings: B[] } }>(url, 'application/sparql-results+json', 50_000);
      return partHits(r.results.bindings);
    });
  }

  // ── Commons ────────────────────────────────────────────────────────

  /** A file's URL, thumbnail, author and licence. */
  image(file: string): Promise<RawRecord<ImageInfo>> {
    const f = normTitle(file);
    const url = qs(COMMONS, { action: 'query', titles: `File:${f}`, prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '960', maxlag: '5' });
    return this.cached(`commons:image:${f}`, this.o.ttl.page, url, async () => {
      const r = await this.get<{ query: { pages: { imageinfo?: { url: string; thumburl?: string; descriptionurl?: string; extmetadata?: Record<string, { value: string }> }[] }[] } }>(url);
      const ii = r.query.pages[0]?.imageinfo?.[0];
      const md = ii?.extmetadata ?? {};
      const strip = (s?: string) => s?.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
      return { url: ii?.url, thumb: ii?.thumburl, descriptionUrl: ii?.descriptionurl, artist: strip(md.Artist?.value), licence: strip(md.LicenseShortName?.value), credit: strip(md.Credit?.value) };
    });
  }
}

/**
 * The claims a list row reads: class, occupation, coordinates, picture, places and dates, and the typed links
 * (model/derive.ts PREDICATES) so a light entry still shows up in its neighbours' Connections.
 */
export const LIGHT_PROPS = ['P31', 'P106', 'P625', 'P18', 'P19', 'P551', 'P20', 'P1071', 'P276', 'P195', 'P131',
  'P569', 'P570', 'P585', 'P580', 'P571', 'P1619', 'P582', 'P576', 'P577', 'P1191',
  'P170', 'P50', 'P86', 'P175', 'P361', 'P179', 'P463', 'P1344', 'P710', 'P138', 'P135', 'P3373', 'P22', 'P25', 'P26',
  'P737', 'P941', 'P1066', 'P800', 'P793', 'P828', 'P1542', 'P155', 'P156', 'P921', 'P180',
  'P108', 'P69', 'P39', 'P607', 'P1441'];

/** The claims that name an entry's place (model/derive.ts PLACE_ORDER). */
const PLACE_PROPS = ['P1071', 'P19', 'P276', 'P131', 'P195', 'P551', 'P20'];

const TIME_PROPS = new Set(['P569', 'P570', 'P585', 'P580', 'P571', 'P1619', 'P582', 'P576', 'P577', 'P1191']);

const ENTITY = 'http://www.wikidata.org/entity/';

/** Query-service rows → entities with claims in the action API's shape. */
export function lightEntities(rows: Record<string, { value: string; type: string; datatype?: string }>[]): Map<string, WdEntity> {
  const out = new Map<string, WdEntity>();
  const of = (q: string) => {
    let e = out.get(q);
    if (!e) out.set(q, (e = { id: q, claims: {}, light: true }));
    return e;
  };
  for (const b of rows) {
    const q = b.item.value.slice(ENTITY.length);
    const e = of(q);
    if (b.sl) {
      e.sitelinkCount = Number(b.sl.value);
      if (b.lab) e.labels = { en: { value: b.lab.value } };
      if (b.desc) e.descriptions = { en: { value: b.desc.value } };
      if (b.title) e.sitelinks = { enwiki: { title: b.title.value } };
      continue;
    }
    if (b.pl && b.c) {
      const c = lightValue('P625', b.c) as { longitude: number; latitude: number; globe: string } | undefined;
      if (c && c.globe.endsWith('/Q2')) (e.refCoords ??= {})[b.pl.value.slice(ENTITY.length)] = { lon: c.longitude, lat: c.latitude };
      continue;
    }
    if (!b.pid || !b.v) continue;
    const pid = b.pid.value.split('/').pop()!;
    const value = lightValue(pid, b.v, b.pr?.value);
    if (value === undefined) continue;
    if (b.vl && typeof value === 'object' && value && 'id' in value) (e.refLabels ??= {})[(value as { id: string }).id] = b.vl.value;
    const list = (e.claims![pid] ??= []);
    if (list.length < 12 && !list.some((c) => JSON.stringify(c.mainsnak.datavalue?.value) === JSON.stringify(value))) {
      list.push({ rank: 'normal', mainsnak: { snaktype: 'value', datavalue: { value } } as WdSnak });
    }
  }
  return out;
}

function lightValue(pid: string, v: { value: string; type: string; datatype?: string }, precision?: string): unknown {
  if (v.type === 'uri' && v.value.startsWith(ENTITY)) return { id: v.value.slice(ENTITY.length) };
  if (pid === 'P625') {
    // "Point(lon lat)", or "<globe uri> Point(lon lat)" off Earth.
    const m = /^(?:<([^>]+)>\s*)?Point\(([-\d.eE]+) ([-\d.eE]+)\)/.exec(v.value);
    return m ? { longitude: Number(m[2]), latitude: Number(m[3]), globe: m[1] ?? `${ENTITY}Q2` } : undefined;
  }
  if (v.datatype?.endsWith('#dateTime')) {
    // "1853-03-30T00:00:00Z", or "-0043-…" for 44 BCE: the RDF counts a year 0, the action API ("-0044-…") does not.
    const m = /^(-?)(\d+)(-.*)$/.exec(v.value);
    if (!m) return undefined;
    const t = m[1] ? `-${String(Number(m[2]) + 1).padStart(4, '0')}${m[3]}` : `+${m[2]}${m[3]}`;
    return { time: t, precision: Number(precision ?? 9) };
  }
  if (pid === 'P18' && v.type === 'uri') return decodeURIComponent(v.value.split('/').pop()!).replace(/_/g, ' ');
  return v.type === 'literal' ? v.value : undefined;
}

/** SPARQL dateTime ("2020-01-30T00:00:00Z", "-1346-…") → a fractional astronomical year. */
export function sparqlYear(v: string): number | undefined {
  const m = /^(-?)(\d+)-(\d\d)-(\d\d)/.exec(v);
  if (!m) return undefined;
  let y = Number(m[2]);
  if (m[1] === '-') y = 1 - y;
  const mo = Number(m[3]) || 1, d = Number(m[4]) || 1;
  return y + (mo - 1) / 12 + (d - 1) / 365;
}

/** Query rows → one hit per item: the first dated, placed row, items' own coordinates first. */
export function partHits(rows: Record<string, { value: string } | undefined>[]): PartHit[] {
  const out = new Map<string, PartHit>();
  for (const b of rows) {
    const qid = b.item?.value.split('/').pop();
    const t = b.t ? sparqlYear(b.t.value) : undefined;
    const c = b.coord ? /Point\(([-\d.eE]+) ([-\d.eE]+)\)/.exec(b.coord.value) : null;
    if (!qid || t === undefined || !c) continue;
    const own = b.place?.value === b.item?.value;
    const had = out.get(qid);
    if (had && !own) continue;
    const title = b.itemLabel?.value ?? qid;
    out.set(qid, { qid, title, sitelinks: Number(b.sl?.value ?? 0), t: had ? Math.min(had.t, t) : t, place: b.placeLabel?.value ?? title, lon: Number(c[1]), lat: Number(c[2]) });
  }
  return [...out.values()];
}
