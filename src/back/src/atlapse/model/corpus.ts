// The model: nodes derived from raw entities, article texts with their links
// resolved to entries, and topics. Held in memory, and kept between runs in a
// ModelStore when there is one (Postgres), versioned by the code that derived
// them. Everything here can be thrown away and rebuilt from the raw cache.
import type { Raw, WdEntity, WdLabel } from '../raw/wiki';
import type { RawRecord } from '../raw/store';
import { derive, factRefs, refsOf, slimPlace, type Lookup, type Node } from './derive';
import { infoboxLinks, listLinks, readArticle } from './html';
import { label as wdLabel, description as wdDescription } from './wd';
import type { ModelStore } from './persist';

/** A text segment whose link, if any, is resolved to an entry id. */
export type ModelSeg = { text: string; to?: string };
export type ModelProse = { to: string; label: string; sentence: string; count: number; inLead: boolean };
/** `infobox`: the infobox's labelled link rows, resolved to entry ids. */
export type PageModel = { lead: ModelSeg[]; links: ModelProse[]; infobox: { label: string; to: string[] }[]; url: string; fetchedAt: string };
/** `score`: how much each member belongs to the topic (0..1), for ranking. */
export type TopicModel = { seed: string; members: string[]; score: Record<string, number>; builtAt: string };

/** Section headings on year and decade pages that list people, not happenings. */
const NOT_HAPPENINGS = /^(births|deaths|people|world leaders|leaders|population|sports|nobel|popular culture|nobility)/;

export class Corpus {
  readonly nodes = new Map<string, Node>();
  private labels = new Map<string, WdLabel>();
  private entities = new Map<string, WdEntity>();
  private pages = new Map<string, Promise<PageModel | null>>();
  private topics = new Map<string, Promise<TopicModel>>();
  readonly built = new Map<string, TopicModel>();
  /** Topics being built: what is known so far (the seed, then its most mentioned members). */
  private progress = new Map<string, TopicModel>();

  /** A topic still being built, as far as it has got; null when it is built or not started. */
  partial(seed: string): TopicModel | null {
    return this.built.has(seed) ? null : this.progress.get(seed) ?? null;
  }

  /** `store` and `version`: where derived objects are kept between runs, and the derivation code's version. */
  constructor(readonly raw: Raw, private o: { topicLinkCap: number; store?: ModelStore; version?: string }) {}

  private get version() { return this.o.version ?? 'dev'; }

  /** Entries this version already derived in an earlier run: into memory, without touching the raw cache. */
  private async fromStore(ids: string[], whole: boolean): Promise<string[]> {
    if (!this.o.store || !ids.length) return ids;
    const got = await this.o.store.entries(ids, this.version, whole).catch(() => [] as Node[]);
    for (const n of got) this.nodes.set(n.id, n);
    return ids.filter((q) => { const n = this.nodes.get(q); return !n || (whole && n.light); });
  }

  private keep(nodes: Node[]) {
    if (this.o.store && nodes.length) void this.o.store.putEntries(nodes, this.version).catch(() => {});
  }

  readonly look: Lookup = {
    label: (q) => {
      const l = this.labels.get(q);
      if (l) return l;
      const e = this.entities.get(q) ?? this.nodes.get(q)?.entity;
      return e ? { id: q, label: wdLabel(e), description: wdDescription(e) } : undefined;
    },
    entity: (q) => this.entities.get(q) ?? this.nodes.get(q)?.entity,
  };

  /** Loads entries by id, whole: their entities, then the labels and places they refer to, then derives. */
  async ensure(qids: string[]): Promise<Node[]> {
    const ids = [...new Set(qids.filter((q) => /^Q\d+$/.test(q)))];
    const need = await this.fromStore(ids.filter((q) => !this.nodes.get(q) || this.nodes.get(q)!.light), true);
    if (need.length) await this.load(await this.raw.entities(need));
    return ids.map((q) => this.nodes.get(q)).filter((n): n is Node => !!n);
  }

  /**
   * Loads entries for lists (strips, connections, titles): a few claims each
   * from the query service, many per request. Entries already loaded, light
   * or whole, are kept as they are.
   */
  async ensureLight(qids: string[]): Promise<Node[]> {
    const ids = [...new Set(qids.filter((q) => /^Q\d+$/.test(q)))];
    const need = await this.fromStore(ids.filter((q) => !this.nodes.has(q)), false);
    if (need.length) await this.load(await this.raw.light(need));
    return ids.map((q) => this.nodes.get(q)).filter((n): n is Node => !!n);
  }

  private async load(recs: Map<string, RawRecord<WdEntity>>) {
    const labelIds = new Set<string>();
    const placeIds = new Set<string>();
    const coords = new Map<string, { lon: number; lat: number }>();
    for (const r of recs.values()) {
      for (const [q, l] of Object.entries(r.body.refLabels ?? {})) if (!this.labels.has(q)) this.labels.set(q, { id: q, label: l });
      const refs = refsOf(r.body);
      refs.labels.forEach((x) => labelIds.add(x));
      for (const x of refs.places) {
        // The light read already brought the place's coordinates: only its name is missing.
        const c = r.body.refCoords?.[x];
        if (c && !this.look.entity(x)) { coords.set(x, c); labelIds.add(x); } else placeIds.add(x);
      }
    }
    // The article images need only the titles: fetched alongside the labels and places, not after.
    const titles = [...recs.values()].map((r) => r.body.sitelinks?.enwiki?.title).filter((t): t is string => !!t);
    const images = titles.length ? this.raw.pageImages(titles).catch(() => new Map<string, { file?: string }>()) : Promise.resolve(new Map<string, { file?: string }>());
    await Promise.all([this.ensureLabels([...labelIds]), this.ensureEntities([...placeIds]), images]);
    for (const [q, c] of coords) {
      const name = this.look.label(q)?.label;
      this.entities.set(q, { id: q, ...(name ? { labels: { en: { value: name } } } : {}),
        claims: { P625: [{ rank: 'normal', mainsnak: { snaktype: 'value', property: 'P625', datavalue: { type: 'globecoordinate', value: { longitude: c.lon, latitude: c.lat, globe: 'http://www.wikidata.org/entity/Q2' } } } }] } });
    }
    const fresh: Node[] = [];
    for (const [q, r] of recs) {
      const had = this.nodes.get(q);
      if (had && !(had.light && !r.body.light)) continue;
      const n = derive(r.body, this.look, r.fetchedAt);
      this.nodes.set(q, n);
      fresh.push(n);
    }
    this.pickImages(fresh, await images);
    this.keep(fresh);
  }

  /**
   * The image an entry shows: the one its Wikipedia article leads with, else
   * Wikidata's. Wikidata's is often a huge scan that Commons will not
   * thumbnail; the article's is the one editors chose to show.
   */
  private pickImages(nodes: Node[], imgs: Map<string, { file?: string }>) {
    const withArticle = nodes.filter((n) => n.enwiki);
    for (const n of withArticle) {
      const t = n.enwiki!.charAt(0).toUpperCase() + n.enwiki!.slice(1);
      const f = imgs.get(t)?.file;
      if (f && f !== n.image) {
        n.image = f;
        if (!n.sources.includes('commons')) n.sources.push('commons');
      }
    }
  }

  /** ensure() for discovery: if Wikidata refuses, answer with what is already loaded instead of failing. */
  private async ensureSome(qids: string[]): Promise<Node[]> {
    try {
      return await this.ensureLight(qids);
    } catch {
      return qids.map((q) => this.nodes.get(q)).filter((n): n is Node => !!n);
    }
  }

  async ensureLabels(qids: string[]) {
    const need = [...new Set(qids)].filter((q) => !this.look.label(q));
    if (!need.length) return;
    for (const [q, l] of await this.raw.labels(need)) this.labels.set(q, l);
  }

  private async ensureEntities(qids: string[]) {
    const need = [...new Set(qids)].filter((q) => !this.look.entity(q));
    if (!need.length) return;
    // A place only lends its name and coordinates: the light read has both, without a city's thousand claims.
    for (const [q, r] of await this.raw.light(need)) this.entities.set(q, slimPlace(r.body));
  }

  /** Labels for a node's fact values. */
  async ensureFactLabels(n: Node) {
    await this.ensureLabels(factRefs(n));
  }

  /**
   * Titles → entry ids. With `fromPage`, the titles are links on that page: one
   * request for all of its links first (Raw.linkTargets), and only what that
   * missed is looked up 50 titles at a time.
   */
  async idsForTitles(titles: string[], fromPage?: string): Promise<Map<string, string>> {
    const out = new Map<string, string>();
    const take = (t: string, i: { qid?: string; disambiguation: boolean; missing: boolean } | undefined) => {
      if (i?.qid && !i.disambiguation && !i.missing) out.set(t, i.qid);
      return !!i;
    };
    let rest = titles;
    if (fromPage) {
      const known = new Map((await this.raw.linkTargets(fromPage).catch(() => null))?.body.map((i) => [i.asked, i]) ?? []);
      const norm = (t: string) => { const n = t.replace(/_/g, ' ').trim(); return n.charAt(0).toUpperCase() + n.slice(1); };
      rest = titles.filter((t) => !take(norm(t), known.get(norm(t))));
    }
    if (rest.length) for (const [t, i] of await this.raw.titles(rest)) take(t, i);
    return out;
  }

  private boxes = new Map<string, Promise<{ label: string; to: string[] }[]>>();

  /**
   * The infobox's labelled link rows, resolved to entry ids. Reads only the
   * lead section, and the whole page if it is already cached, and resolves
   * only the infobox's own titles: cheap enough for many ideas at once.
   */
  infobox(qid: string): Promise<{ label: string; to: string[] }[]> {
    let p = this.boxes.get(qid);
    if (!p) {
      p = this.readInfobox(qid).catch((e) => { this.boxes.delete(qid); throw e; });
      this.boxes.set(qid, p);
    }
    return p;
  }

  private async readInfobox(qid: string): Promise<{ label: string; to: string[] }[]> {
    const full = this.pages.get(qid);
    if (full) return (await full)?.infobox ?? [];
    const [n] = await this.ensureLight([qid]);
    if (!n?.enwiki) return [];
    const rows = infoboxLinks((await this.raw.lead(n.enwiki)).body.text);
    const ids = await this.idsForTitles([...new Set(rows.flatMap((r) => r.titles))]);
    const norm = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
    return rows.map((r) => ({ label: r.label, to: r.titles.map((t) => ids.get(norm(t))).filter((x): x is string => !!x && x !== qid) })).filter((r) => r.to.length);
  }

  /** The node's article: lead and prose links, resolved to entry ids. Null without an English article. */
  page(qid: string): Promise<PageModel | null> {
    let p = this.pages.get(qid);
    if (!p) {
      p = this.stored('page', qid, () => this.readPage(qid)).catch((e) => { this.pages.delete(qid); throw e; });
      this.pages.set(qid, p);
    }
    return p;
  }

  private async readPage(qid: string): Promise<PageModel | null> {
    const [n] = await this.ensureLight([qid]);
    if (!n?.enwiki) return null;
    const rec = await this.raw.page(n.enwiki);
    const art = readArticle(rec.body.text);
    const box = infoboxLinks(rec.body.text);
    const ids = await this.idsForTitles([...new Set([...art.links.map((l) => l.title), ...art.lead.filter((s) => s.title).map((s) => s.title!), ...box.flatMap((r) => r.titles)])], n.enwiki);
    const norm = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
    const idOf = (t: string) => ids.get(norm(t));
    return {
      lead: art.lead.map((s) => {
        const to = s.title ? idOf(s.title) : undefined;
        return to && to !== qid ? { text: s.text, to } : { text: s.text };
      }),
      links: art.links.map((l) => ({ to: idOf(l.title), label: l.label, sentence: l.sentence, count: l.count, inLead: l.inLead })).filter((l): l is ModelProse => !!l.to && l.to !== qid),
      infobox: box.map((r) => ({ label: r.label, to: r.titles.map(idOf).filter((x): x is string => !!x && x !== qid) })).filter((r) => r.to.length),
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(rec.body.title.replace(/ /g, '_'))}`,
      fetchedAt: rec.fetchedAt,
    };
  }

  /** A topic: the seed plus the entries its article links to that have a place or a date. */
  topic(seed: string): Promise<TopicModel> {
    let p = this.topics.get(seed);
    if (!p) {
      p = this.buildTopic(seed).catch((e) => { this.topics.delete(seed); throw e; });
      this.topics.set(seed, p);
    }
    return p;
  }

  /** A derived object from the store if this version made it, else computed and stored. */
  private async stored<T>(kind: string, id: string, make: () => Promise<T>): Promise<T> {
    const s = this.o.store;
    if (s) {
      const hit = await s.get<T>(kind, id, this.version).catch(() => null);
      if (hit) return hit;
    }
    const v = await make();
    if (s && v) void s.put(kind, id, this.version, v).catch(() => {});
    return v;
  }

  private async buildTopic(seed: string): Promise<TopicModel> {
    const kept = this.o.store ? await this.o.store.get<TopicModel>('topic', seed, this.version).catch(() => null) : null;
    if (kept) {
      // Its entries come back from the store as well: one query each, no upstream.
      await this.ensureLight([seed, ...kept.members]);
      this.built.set(seed, kept);
      return kept;
    }
    const t = await this.makeTopic(seed);
    if (this.o.store) void this.o.store.put('topic', seed, this.version, t).catch(() => {});
    return t;
  }

  private async makeTopic(seed: string): Promise<TopicModel> {
    // The seed too is a light read: the whole entity (facts) is fetched only when the entry itself is opened.
    const [n] = await this.ensureLight([seed]);
    if (!n) throw Object.assign(new Error(`Unknown entry ${seed}`), { statusCode: 404 });
    const page = await this.page(seed);
    const byId = new Map<string, ModelProse>();
    for (const l of page?.links ?? []) {
      const k = byId.get(l.to);
      if (k) k.count += l.count; else byId.set(l.to, { ...l });
    }
    // The most mentioned first (lead links count double), then in reading order.
    const order = [...byId.values()];
    const weight = (l: ModelProse) => l.count + (l.inLead ? 2 : 0);
    const linked = order.map((l, i) => ({ l, i })).sort((a, b) => weight(b.l) - weight(a.l) || a.i - b.i).slice(0, this.o.topicLinkCap).map((x) => x.l.to);
    // Members are list rows and pins: the light read has their class, dates, place and typed links.
    // The most mentioned come first in their own small read, so a reader asking meanwhile sees them (partial()).
    const model = (nodes: Node[]) => {
      const kept = nodes.filter((x) => !farOff(x, n));
      const score: Record<string, number> = { [seed]: 1 };
      for (const x of kept) {
        const l = byId.get(x.id);
        score[x.id] = Math.round(relevance(x, n, l?.count ?? 1, l?.inLead ?? false) * 100) / 100;
      }
      return { seed, members: [...new Set([seed, ...kept.filter((x) => x.time || x.place).map((x) => x.id)])], score, builtAt: new Date().toISOString() };
    };
    this.progress.set(seed, model([]));
    const head = linked.slice(0, FIRST_MEMBERS);
    const [first, rest] = await Promise.all([
      this.ensureLight(head).then((x) => { this.progress.set(seed, model(x)); return x; }),
      this.ensureLight(linked.slice(FIRST_MEMBERS)),
    ]).finally(() => this.progress.delete(seed));
    const { members, score } = model([...first, ...rest]);
    const t = { seed, members: [...new Set(members)], score, builtAt: new Date().toISOString() };
    this.built.set(seed, t);
    return t;
  }

  /** Entries with an English article within `km` of a point (Wikidata Query Service, else Wikipedia's 10 km geosearch). */
  async around(lon: number, lat: number, km: number): Promise<Node[]> {
    let ids: string[];
    try {
      ids = (await this.raw.around(lon, lat, km)).body.map((h) => h.qid);
    } catch {
      const titles = (await this.raw.geosearch(lon, lat)).body;
      ids = [...(await this.idsForTitles(titles)).values()];
    }
    // Ordered by notability: the strip shows a handful, so the long tail is not worth fetching.
    return this.ensureSome(ids.slice(0, AROUND_CAP));
  }

  /** Entries from the year and decade articles that cover a window ("1880s", "1889"). */
  async during(window: [number, number], perPage = 120): Promise<Node[]> {
    const titles = discoveryPages(window);
    const found = await Promise.all(titles.map(async (t) => {
      try {
        const rec = await this.raw.page(t);
        const list = listLinks(rec.body.text, { skipSections: NOT_HAPPENINGS }).slice(0, perPage);
        return [...(await this.idsForTitles(list, t)).values()];
      } catch {
        return [];
      }
    }));
    const ids = new Set(found.flat());
    return this.ensureSome([...ids.values()].slice(0, DURING_CAP));
  }
}

const AROUND_CAP = 80;
/** Members read first when a topic is built, to show while the rest loads. */
const FIRST_MEMBERS = 30;
const DURING_CAP = 160;

/** Dated more than FAR_YEARS outside a dated seed's span: context, not part of the topic. */
const FAR_YEARS = 150;
function farOff(x: Node, seed: Node): boolean {
  if (!x.time || !seed.time) return false;
  return (x.time.y2 ?? x.time.y) < seed.time.y - FAR_YEARS || x.time.y > (seed.time.y2 ?? seed.time.y) + FAR_YEARS;
}

/**
 * How much an entry linked from a seed's article belongs to its topic: how
 * notable it is, how often the article mentions it, whether the lead does,
 * and whether its dates fall in the seed's own span.
 */
export function relevance(x: Node, seed: Node, mentions: number, inLead: boolean): number {
  const s = seed.time;
  const t = x.time;
  let when = 0.5;
  if (s && t) {
    const lo = s.y - 20, hi = (s.y2 ?? s.y) + 20;
    when = t.y <= hi && (t.y2 ?? t.y) >= lo ? 1 : 0;
  }
  return 0.35 * x.importance + 0.3 * Math.min(mentions, 5) / 5 + 0.15 * (inLead ? 1 : 0) + 0.2 * when;
}

const decadeTitle = (d: number) => (d >= 0 ? `${d}s` : `${-d}s BC`);
const yearTitle = (y: number) => (y > 0 ? (y < 1000 ? `AD ${y}` : String(y)) : `${1 - y} BC`);

/** The decade articles a window touches, plus the year article of its middle year (at most 4 pages). */
export function discoveryPages(w: [number, number]): string[] {
  const out: string[] = [];
  const mid = Math.round((w[0] + w[1]) / 2);
  out.push(yearTitle(mid));
  // Decades in historical years: 1880s = 1880–1889, "300s BC" = 309–300 BC.
  const hist = (y: number) => (y > 0 ? Math.floor(y / 10) * 10 : -Math.floor((1 - y) / 10) * 10);
  const ds = new Set<number>();
  for (let y = w[0]; y <= w[1]; y += 1) ds.add(hist(y));
  const sorted = [...ds].sort((a, b) => Math.abs(a - hist(mid)) - Math.abs(b - hist(mid)));
  out.push(...sorted.slice(0, 3).map(decadeTitle));
  return out;
}
