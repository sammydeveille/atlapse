// The reads the front end's data port needs, answered from the in-memory
// model. Same rules as the front end's StubData (source filtering, true
// totals, the two strips, hinges) so swapping the adapter changes no screen.
import type {
  Compare, ComparePartner, ConnectionGroup, Entry, EntryLite, EntryType, ExplorePage, Fact, Filter, Hinge, Lineage, LineageLink, LineageNode, Link, LinkPreview,
  Meaning, PlacedLite, Resolution, Source, SourceId, SourceRecord, Strip, Suggestion, TextSeg, TopicPage, Works,
} from '@atlapse/contract';
import { Comparer } from './compare';
import { NEAR_KM, SAME_TIME_YEARS, STRIP_SIZE } from './config';
import type { Corpus, TopicModel } from './model/corpus';
import { factsOf, namesAnIdea, PREDICATES, typedEdges, type Node } from './model/derive';
import { bboxOf, commonsThumb, distanceKm, formatRange, formatTime, formatYear, overlaps } from './model/rules';

export const SOURCES: Source[] = [
  { id: 'wikipedia', label: 'Wikipedia', short: 'W', description: 'Encyclopaedia text, links between entries', url: 'https://en.wikipedia.org', licence: 'CC BY-SA 4.0' },
  { id: 'wikidata', label: 'Wikidata', short: 'WD', description: 'Structured facts: dates, places, relations, identifiers', url: 'https://www.wikidata.org', licence: 'CC0' },
  { id: 'commons', label: 'Wikimedia Commons', short: 'C', description: 'Images, with credit and licence', url: 'https://commons.wikimedia.org', licence: 'Various, per file' },
];
const ALL = SOURCES.map((s) => s.id);
const TEXT = 'wikipedia', FACTS = 'wikidata', IMAGES = 'commons';

export type Ctx = { sources?: SourceId[] };
type On = Set<SourceId>;

/** How long a topic page waits for a first build before answering with what is known so far. */
const PARTIAL_AFTER_MS = 1500;

const notFound = (msg: string) => Object.assign(new Error(msg), { statusCode: 404 });
const onOf = (o: Ctx): On => new Set(o.sources?.length ? o.sources : ALL);
const visible = (n: Node, on: On) => n.sources.some((s) => on.has(s));
const keep = (src: SourceId[], on: On) => src.filter((s) => on.has(s));

/** Place and time come from Wikidata, so they show only while it is enabled. */
function lite(n: Node, on: On): EntryLite {
  const facts = on.has(FACTS);
  return {
    id: n.id, type: n.type, kind: n.kind, title: n.title, summary: n.summary ?? n.kind,
    importance: n.importance, sources: keep(n.sources, on),
    ...(n.time && facts ? { time: n.time } : {}),
    ...(n.place && facts ? { place: n.place } : {}),
    ...(n.image && on.has(IMAGES) ? { thumb: commonsThumb(n.image) } : {}),
  };
}

function matchFilter(e: EntryLite, f: Filter): boolean {
  if (f.types?.length && !f.types.includes(e.type)) return false;
  if (f.time && !(e.time && overlaps(e.time, f.time))) return false;
  if (f.near && !(e.place && distanceKm(e.place, f.near) <= f.near.km)) return false;
  return true;
}

function typeCounts(list: EntryLite[]): Partial<Record<EntryType, number>> {
  const out: Partial<Record<EntryType, number>> = {};
  for (const e of list) out[e.type] = (out[e.type] ?? 0) + 1;
  return out;
}

function spanOf(list: EntryLite[]): [number, number] | undefined {
  const ts = list.filter((e) => e.time).map((e) => e.time!);
  if (!ts.length) return undefined;
  return [Math.min(...ts.map((t) => t.y)), Math.max(...ts.map((t) => t.y2 ?? t.y))];
}

const placedBox = (list: EntryLite[]) => bboxOf(list.filter((e) => e.place).map((e) => e.place!));
const metaOf = (n: Node) => [formatTime(n.time), n.place?.name].filter(Boolean).join(' · ') || n.kind;
/** Administrative areas and transport hubs date from their creation as such: not what "at other times" means. */
const ADMIN = /\b(commune|department|municipality|region|province|canton|arrondissement|county|district|state|country|administrative|territorial|airport|station|metro|motorway|road)\b/i;
/** A type from a Wikidata description, for suggestions of entries not loaded yet. */
export function guessType(d = ''): EntryType {
  const s = d.toLowerCase();
  if (/\(\d{3,4}\s?[–−-]\s?\d{0,4}\)|\b(born|polymath|painter|writer|artist|singer|politician|actor|actress|scientist|poet|composer|philosopher|king|queen|emperor|footballer|musician)\b/.test(s)) return 'person';
  if (/\b(battle|war|revolution|uprising|treaty|election|earthquake|festival|mission|disaster|siege|coup)\b/.test(s)) return 'event';
  if (/\b(painting|song|album|film|novel|book|sculpture|poem|opera|print|series|building|bridge|tower)\b/.test(s)) return 'work';
  if (/\b(city|town|village|commune|country|river|mountain|island|region|planet|lake|capital)\b/.test(s)) return 'place';
  return 'idea';
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const proseId = (from: string, to: string) => `p:${from}>${to}`;
export const typedId = (from: string, to: string, pid: string) => `t:${from}>${to}:${pid}`;
export function parseLinkId(id: string): { kind: 'prose' | 'typed'; from: string; to: string; pid?: string } | null {
  const m = /^([pt]):(Q\d+)>(Q\d+)(?::(P\d+))?$/.exec(id);
  if (!m) return null;
  return { kind: m[1] === 'p' ? 'prose' : 'typed', from: m[2], to: m[3], pid: m[4] };
}

/**
 * Wikidata properties the lineage reads between two ideas, with the label it
 * shows. `back`: the target came first (A was influenced by B).
 */
export const LINEAGE: Record<string, { dir: 'back' | 'fwd'; label: string }> = {
  P737: { dir: 'back', label: 'influenced' },
  P941: { dir: 'back', label: 'inspired' },
  P155: { dir: 'back', label: 'was followed by' },
  P156: { dir: 'fwd', label: 'was followed by' },
  P828: { dir: 'back', label: 'led to' },
  P1542: { dir: 'fwd', label: 'led to' },
};
const LINEAGE_OUT_CAP = 8;
/** Works drawn in the Works view: the best known, so a painter with 900 dated paintings costs a few light reads. */
const WORKS_CAP = 240;
/** Works dated before the person was this old are dated by something else (a standard by when it was written). */
const WORK_AGE = 10;
const WORK_ROLE: Record<string, Works['role']> = { P170: 'made', P175: 'performed', P50: 'wrote', P86: 'composed', P57: 'directed' };
/** How many of the topic's ideas have their article read for infobox links. */
const LINEAGE_PAGE_CAP = 24;
const INFOBOX_LINEAGE: { re: RegExp; dir: 'back' | 'fwd'; label: string }[] = [
  { re: /^stylistic origins?$/, dir: 'back', label: 'is a stylistic origin of' },
  { re: /^derivative forms?$/, dir: 'fwd', label: 'is a stylistic origin of' },
  { re: /^influences$|^influenced by$/, dir: 'back', label: 'influenced' },
  { re: /^influenced$/, dir: 'fwd', label: 'influenced' },
];

export class Service {
  private comparer: Comparer;
  /** `onTopic`: a topic is complete, with its members by relevance (the read-ahead starts from there). */
  constructor(private c: Corpus, private o: { warm: string[]; onTopic?: (seed: string, ranked: string[]) => void }) {
    this.comparer = new Comparer(c, (id) => this.homeTopic(id));
  }

  async sources(): Promise<Source[]> {
    return SOURCES;
  }

  // ── Topics ───────────────────────────────────────────────────────────

  /** The topic an entry opens in from outside any topic: its own if it is a seed, else a demo topic that has it. */
  async homeTopic(id: string): Promise<string> {
    if (this.c.built.has(id)) return id;
    const having = [...this.c.built.values()].filter((t) => t.members.includes(id));
    if (!having.length) return id;
    const rank = (seed: string) => (this.o.warm.includes(seed) ? 10 : 0) + (this.c.nodes.get(seed)?.importance ?? 0);
    return having.sort((a, b) => rank(b.seed) - rank(a.seed))[0].seed;
  }

  private async members(topic: string): Promise<Set<string>> {
    return new Set((await this.c.topic(topic)).members);
  }

  /**
   * Members of a topic only if it is already built. The strips and
   * connections just leave members out (or mark the rest "out"): building a
   * whole topic for that, 200 entries, made them take a minute.
   */
  private knownMembers(topic: string): Set<string> {
    return new Set(this.c.built.get(topic)?.members ?? []);
  }

  private segments(lead: { text: string; to?: string }[], from: string, members: Set<string>, on: On): TextSeg[] {
    return lead.map((s) => {
      const t = s.to ? this.c.nodes.get(s.to) : undefined;
      // Link targets that are not loaded yet are still links: the server loads them on demand.
      if (s.to && (!t || visible(t, on))) return { text: s.text, link: proseId(from, s.to), to: s.to, out: !members.has(s.to) };
      return { text: s.text };
    });
  }

  /**
   * A topic page. A topic built for the first time can take a while (the
   * sources rate-limit), so after PARTIAL_AFTER_MS the page answers with what
   * is known so far, marked pending: the seed, its lead, its most mentioned
   * members. The reader asks again until it is complete.
   */
  async topic(seed: string, f: Filter, o: Ctx): Promise<TopicPage> {
    const on = onOf(o);
    const building = this.c.topic(seed);
    let done = false;
    void building.then(() => { done = true; }, () => { done = true; });
    const deadline = Date.now() + PARTIAL_AFTER_MS;
    while (!done) {
      await Promise.race([building.catch(() => null), new Promise((r) => setTimeout(r, 150))]);
      const part = !done && Date.now() >= deadline ? this.c.partial(seed) : null;
      if (part) return { ...(await this.topicPage(part, f, on)), pending: true };
    }
    const t = await building;
    this.o.onTopic?.(seed, [...t.members].sort((a, b) => (t.score[b] ?? 0) - (t.score[a] ?? 0)));
    return this.topicPage(t, f, on);
  }

  private async topicPage(t: TopicModel, f: Filter, on: On): Promise<TopicPage> {
    const seed = t.seed;
    const seedNode = this.c.nodes.get(seed)!;
    const memberSet = new Set(t.members);
    // A topic whose seed is not on Earth (a planet, an idea) maps only what happened somewhere:
    // the places its article names (the equator, a telescope) are not where the topic is.
    const earthless = !seedNode.place;
    const all = t.members.map((id) => this.c.nodes.get(id)!).filter((n) => n && visible(n, on))
      .map((n) => (earthless && n.type === 'place' && n.id !== seed ? { ...lite(n, on), place: undefined } : lite(n, on)))
      .sort((a, b) => (t.score[b.id] ?? 0) - (t.score[a.id] ?? 0));
    const timeOnly = all.filter((e) => matchFilter(e, { time: f.time, near: f.near }));
    const members = timeOnly.filter((e) => matchFilter(e, { types: f.types }));
    const page = on.has(TEXT) ? await this.c.page(seed) : null;
    const lead = page ? this.segments(page.lead, seed, memberSet, on) : [{ text: seedNode.summary ?? seedNode.kind }];
    const when = on.has(FACTS) ? formatTime(seedNode.time) : '';
    return {
      seed, title: seedNode.title,
      line: [seedNode.summary ? cap(seedNode.summary) : seedNode.kind, /\d{3,4}/.test(seedNode.summary ?? '') ? '' : when].filter(Boolean).join(' · '),
      lead,
      stats: {
        total: members.length,
        byType: typeCounts(timeOnly),
        placedShare: all.length ? all.filter((e) => e.place).length / all.length : 0,
        datedShare: all.length ? all.filter((e) => e.time).length / all.length : 0,
        span: spanOf(members),
        bbox: placedBox(members),
        sources: [...new Set(all.flatMap((e) => e.sources))].filter((s) => s !== IMAGES),
      },
      unfilteredTotal: all.length,
      members,
    };
  }

  /**
   * The lineage drawn in the expanded timeline: the topic's dated ideas and
   * the Wikidata links between them, plus up to LINEAGE_OUT_CAP ideas from
   * other topics they link to. Only ideas that take part in a link are kept.
   */
  async lineage(seed: string, o: Ctx): Promise<Lineage> {
    const on = onOf(o);
    // Dates come from Wikidata: without it nothing can be placed in time.
    if (!on.has(FACTS)) return { nodes: [], links: [] };
    const t = await this.c.topic(seed);
    const memberSet = new Set(t.members);
    // A real idea: dated, and classed as a genre, movement, theory and so on (not a fallback, like a sports team).
    const isIdea = (n: Node | undefined): n is Node => !!n && n.type === 'idea' && !!n.time && n.id !== seed && namesAnIdea(n.kind) && visible(n, on);
    // Light records carry the lineage claims (P737, P155…): no full entities, no label lookups. If Wikidata
    // throttles, go on with what is loaded rather than fail.
    const memberIdeas = t.members.filter((id) => this.c.nodes.get(id)?.type === 'idea');
    await this.c.ensureLight(memberIdeas).catch(() => []);
    const ideas = memberIdeas.map((id) => this.c.nodes.get(id)).filter(isIdea);

    type Raw = { from: string; to: string; label: string; pid: string; source: string };
    const raw: Raw[] = [];
    for (const e of ideas.flatMap((n) => typedEdges(n.entity).filter((x) => LINEAGE[x.pid]))) {
      const rule = LINEAGE[e.pid];
      const [from, to] = rule.dir === 'back' ? [e.to, e.from] : [e.from, e.to];
      raw.push({ from, to, label: rule.label, pid: e.pid, source: FACTS });
    }
    if (on.has(TEXT)) {
      // Wikipedia's infobox: "Stylistic origins", "Derivative forms", "Influences". Wikidata rarely links genres.
      const read = [...ideas].sort((a, b) => b.importance - a.importance).slice(0, LINEAGE_PAGE_CAP);
      for (let i = 0; i < read.length; i += 6) {
        const boxes = await Promise.all(read.slice(i, i + 6).map((n) => this.c.infobox(n.id).catch(() => [])));
        boxes.forEach((box, k) => {
          const id = read[i + k].id;
          for (const row of box) {
            const rule = INFOBOX_LINEAGE.find((r) => r.re.test(row.label.toLowerCase()));
            if (!rule) continue;
            for (const other of row.to) {
              const [from, to] = rule.dir === 'back' ? [other, id] : [id, other];
              raw.push({ from, to, label: rule.label, pid: 'wp', source: TEXT });
            }
          }
        });
      }
    }

    const outIds = [...new Set(raw.flatMap((r) => [r.from, r.to]).filter((id) => !memberSet.has(id)))];
    if (outIds.length) await this.c.ensureLight(outIds).catch(() => []);
    const outKept = new Set(outIds.map((id) => this.c.nodes.get(id)).filter(isIdea).sort((a, b) => b.importance - a.importance).slice(0, LINEAGE_OUT_CAP).map((n) => n.id));
    const keepNode = (id: string) => isIdea(this.c.nodes.get(id)) && (memberSet.has(id) ? true : outKept.has(id));

    // One pill per idea: two items with the same title (Expressionism, expressionism) become one,
    // the topic's own first, then the better known.
    const canon = new Map<string, string>();
    const byTitle = new Map<string, Node>();
    for (const id of new Set(raw.flatMap((r) => [r.from, r.to]).filter(keepNode))) {
      const n = this.c.nodes.get(id)!;
      const k = n.title.toLowerCase();
      const had = byTitle.get(k);
      const better = !had || (memberSet.has(id) && !memberSet.has(had.id)) || (memberSet.has(id) === memberSet.has(had.id) && n.importance > had.importance);
      if (better) byTitle.set(k, n);
    }
    for (const id of new Set(raw.flatMap((r) => [r.from, r.to]).filter(keepNode))) canon.set(id, byTitle.get(this.c.nodes.get(id)!.title.toLowerCase())!.id);
    for (const r of raw) { r.from = canon.get(r.from) ?? r.from; r.to = canon.get(r.to) ?? r.to; }

    const links = new Map<string, LineageLink>();
    for (const r of raw) {
      if (r.from === r.to || !keepNode(r.from) || !keepNode(r.to)) continue;
      if (!memberSet.has(r.from) && !memberSet.has(r.to)) continue;
      const known = links.get(`${r.from}>${r.to}`) ?? links.get(`${r.to}>${r.from}`);
      if (known) {
        if (!known.sources.includes(r.source)) known.sources.push(r.source);
        continue;
      }
      links.set(`${r.from}>${r.to}`, {
        id: `l:${r.from}>${r.to}:${r.pid}`, from: r.from, to: r.to,
        kind: memberSet.has(r.from) && memberSet.has(r.to) ? 'grew' : 'drew',
        label: r.label, sources: [r.source],
      });
    }
    const ids = [...new Set([...links.values()].flatMap((l) => [l.from, l.to]))];
    const nodes: LineageNode[] = ids.map((id) => ({ ...lite(this.c.nodes.get(id)!, on), out: !memberSet.has(id) }))
      .sort((a, b) => a.time!.y - b.time!.y);
    return { nodes, links: [...links.values()] };
  }


  /**
   * A person's works over time (the Works view beside the lineage): what
   * Wikidata says they made, performed, wrote, composed or directed, with a
   * date, the best known WORKS_CAP of them. Empty without Wikidata.
   */
  async works(id: string, o: Ctx): Promise<Works> {
    const on = onOf(o);
    if (!on.has(FACTS) || !/^Q\d+$/.test(id)) return { role: 'made', total: 0, items: [] };
    const hits = (await this.c.raw.works(id)).body;
    const seen = new Map<string, string>();
    for (const h of hits) if (!seen.has(h.qid)) seen.set(h.qid, h.pid);
    const count = new Map<string, number>();
    for (const pid of seen.values()) count.set(pid, (count.get(pid) ?? 0) + 1);
    const top = [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
    const ids = [...seen.keys()].slice(0, WORKS_CAP);
    const [nodes, [who]] = await Promise.all([this.c.ensureLight(ids).catch(() => [] as Node[]), this.c.ensureLight([id]).catch(() => [] as Node[])]);
    // A standard someone recorded is dated by when it was written: one from before they could work is not theirs in time.
    const born = who?.type === 'person' ? who.time?.y : undefined;
    const items = nodes
      .filter((n) => n.time && visible(n, on) && !/^Q\d+$/.test(n.title) && n.id !== id && (born === undefined || n.time.y >= born + WORK_AGE))
      .map((n) => lite(n, on))
      .sort((a, b) => a.time!.y - b.time!.y);
    return { role: (top && WORK_ROLE[top]) || 'made', total: Math.max(seen.size, items.length), items };
  }

  // ── Entries ──────────────────────────────────────────────────────────

  private async node(id: string, on: On): Promise<Node> {
    const [n] = await this.c.ensure([id]);
    if (!n || !visible(n, on)) throw notFound(`Entry ${id} is not available from the enabled sources`);
    return n;
  }

  async lite(id: string, o: Ctx): Promise<EntryLite | null> {
    const on = onOf(o);
    const [n] = await this.c.ensureLight([id]);
    return n && visible(n, on) ? lite(n, on) : null;
  }

  async entry(id: string, topic: string | undefined, o: Ctx): Promise<Entry> {
    const on = onOf(o);
    const n = await this.node(id, on);
    const l = lite(n, on);
    const t = topic ?? (await this.homeTopic(id));
    const members = await this.members(t);
    const factSrc = keep([FACTS], on);
    const facts: Fact[] = [];
    if (factSrc.length) {
      if (l.place) facts.push({ label: 'Where', value: l.place.name, sources: factSrc, ...(n.placeFrom && n.placeFrom !== n.id ? { linkTo: n.placeFrom, out: !members.has(n.placeFrom) } : {}) });
      if (l.time && n.type !== 'person') facts.push({ label: 'When', value: formatTime(l.time), sources: factSrc });
      await this.c.ensureFactLabels(n);
      for (const f of factsOf(n, this.c.look)) {
        if (facts.some((x) => x.value === f.value)) continue;
        facts.push({ label: f.label, value: f.value, sources: factSrc, ...(f.linkTo ? { linkTo: f.linkTo, out: !members.has(f.linkTo) } : {}) });
      }
    }
    const page = on.has(TEXT) ? await this.c.page(id) : null;
    const text: TextSeg[] = page ? this.segments(page.lead, id, members, on) : [{ text: n.summary ? `${n.summary}.` : `${n.kind}.` }];
    const records: SourceRecord[] = [];
    if (page && on.has(TEXT)) records.push({ source: TEXT, url: page.url, detail: 'Text, links · CC BY-SA 4.0', fetchedAt: page.fetchedAt });
    if (on.has(FACTS)) records.push({ source: FACTS, url: `https://www.wikidata.org/wiki/${n.id}`, detail: 'Place, date, facts, relations · CC0', fetchedAt: n.fetchedAt });
    let media: Entry['media'];
    if (n.image && on.has(IMAGES)) {
      const img = await this.c.raw.image(n.image).catch(() => null);
      if (img?.body.thumb || img?.body.url) {
        media = {
          url: commonsThumb(n.image, 960), alt: n.title,
          credit: `Image: ${img.body.artist ? `${img.body.artist}, ` : ''}Wikimedia Commons`,
          licence: img.body.licence ?? 'see file page',
        };
        records.push({ source: IMAGES, url: img.body.descriptionUrl ?? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(n.image)}`, detail: `Image · ${media.licence}`, fetchedAt: img.fetchedAt });
      }
    }
    return { ...l, facts, text, records, topic: t, ...(media ? { media } : {}) };
  }

  async connections(id: string, topic: string | undefined, o: Ctx): Promise<ConnectionGroup[]> {
    const on = onOf(o);
    const n = await this.node(id, on);
    const members = this.knownMembers(topic ?? (await this.homeTopic(id)));
    const out = typedEdges(n.entity);
    const inbound = [...this.c.nodes.values()].filter((x) => x.id !== id).flatMap((x) => typedEdges(x.entity).filter((e) => e.to === id));
    const page = on.has(TEXT) ? await this.c.page(id) : null;
    const prose = (page?.links ?? []).slice(0, 40);
    await this.c.ensureLight([...out.map((e) => e.to), ...prose.map((p) => p.to)]).catch(() => []);

    const groups = new Map<string, ConnectionGroup>();
    const add = (label: string, link: string, targetId: string, sources: SourceId[]) => {
      const t = this.c.nodes.get(targetId);
      const src = keep(sources, on);
      if (!t || !visible(t, on) || !src.length) return;
      const g = groups.get(label) ?? { label, rows: [] };
      if (g.rows.some((r) => r.target.id === targetId)) return;
      g.rows.push({ link, target: lite(t, on), out: !members.has(targetId), sources: src });
      groups.set(label, g);
    };
    for (const e of out) add(PREDICATES[e.pid][0], typedId(e.from, e.to, e.pid), e.to, [FACTS]);
    for (const e of inbound) add(PREDICATES[e.pid][1], typedId(e.from, e.to, e.pid), e.from, [FACTS]);
    for (const p of prose) add('Mentioned', proseId(id, p.to), p.to, [TEXT]);
    const list = [...groups.values()];
    for (const g of list) g.rows.sort((a, b) => b.target.importance - a.target.importance);
    list.sort((a, b) => (a.label === 'Mentioned' ? 1 : 0) - (b.label === 'Mentioned' ? 1 : 0));
    return list;
  }

  // ── The two strips ───────────────────────────────────────────────────

  /** Here, at other times: within NEAR_KM of the entry, any date, outside its topic, by date. */
  async near(id: string, o: Ctx): Promise<Strip> {
    const on = onOf(o);
    const n = await this.node(id, on);
    const self = lite(n, on);
    if (!self.place) return { items: [], total: 0, km: NEAR_KM };
    const members = this.knownMembers(await this.homeTopic(id));
    const found = await this.c.around(self.place.lon, self.place.lat, NEAR_KM);
    const pool = new Map([...found, ...this.c.nodes.values()].map((x) => [x.id, x]));
    const hits: PlacedLite[] = [...pool.values()]
      .filter((x) => x.id !== id && !members.has(x.id) && visible(x, on) && !ADMIN.test(x.kind)).map((x) => lite(x, on))
      .filter((x) => x.place && x.time && distanceKm(x.place, self.place!) <= NEAR_KM)
      .map((x) => ({ ...x, distanceKm: Math.round(distanceKm(x.place!, self.place!)) }));
    // The strip shows the most notable few, in date order; the total counts all.
    const top = [...hits].sort((a, b) => b.importance - a.importance).slice(0, STRIP_SIZE).sort((a, b) => a.time!.y - b.time!.y);
    return { items: top, total: hits.length, km: NEAR_KM };
  }

  /** Elsewhere, at the same time: within SAME_TIME_YEARS, farther than NEAR_KM, outside the topic, by importance. */
  async sameTime(id: string, o: Ctx): Promise<Strip> {
    const on = onOf(o);
    const n = await this.node(id, on);
    const self = lite(n, on);
    if (!self.time) return { items: [], total: 0 };
    const window: [number, number] = [self.time.y - SAME_TIME_YEARS, (self.time.y2 ?? self.time.y) + SAME_TIME_YEARS];
    // A lifetime gives a long window; look around its middle so the strip stays "at the same time".
    const focus: [number, number] = self.time.y2 !== undefined && self.time.y2 - self.time.y > 2 * SAME_TIME_YEARS
      ? [Math.round((self.time.y + self.time.y2) / 2) - SAME_TIME_YEARS, Math.round((self.time.y + self.time.y2) / 2) + SAME_TIME_YEARS]
      : window;
    const members = this.knownMembers(await this.homeTopic(id));
    const found = await this.c.during(focus);
    const pool = new Map([...found, ...this.c.nodes.values()].map((x) => [x.id, x]));
    const hits = [...pool.values()]
      .filter((x) => x.id !== id && !members.has(x.id) && visible(x, on) && (x.type === 'event' || x.type === 'work')).map((x) => lite(x, on))
      .filter((x) => x.time && x.place && overlaps(x.time, window) && (x.time.y2 ?? x.time.y) - x.time.y <= 4 * SAME_TIME_YEARS)
      .filter((x) => !(self.place && x.place && distanceKm(x.place, self.place) <= NEAR_KM))
      .sort((a, b) => b.importance - a.importance);
    return { items: hits.slice(0, STRIP_SIZE), total: hits.length, window };
  }

  // ── Explore ──────────────────────────────────────────────────────────

  async explore(f: Filter, o: Ctx): Promise<ExplorePage> {
    const on = onOf(o);
    const found: Node[] = [];
    if (f.near) found.push(...(await this.c.around(f.near.lon, f.near.lat, Math.min(f.near.km, NEAR_KM))));
    if (f.time && !f.near) found.push(...(await this.c.during(f.time)));
    const pool = new Map([...found, ...this.c.nodes.values()].map((x) => [x.id, x]));
    const base = [...pool.values()].filter((x) => visible(x, on)).map((x) => lite(x, on)).filter((x) => matchFilter(x, { time: f.time, near: f.near }));
    const items = base.filter((x) => matchFilter(x, { types: f.types })).sort((a, b) => b.importance - a.importance);
    let title = 'Everything', kicker = '';
    if (f.near) {
      const name = items.find((x) => x.place)?.place?.name ?? `${f.near.lat.toFixed(1)}°, ${f.near.lon.toFixed(1)}°`;
      title = f.time ? `Around ${name}, ${formatRange(f.time)}` : `Around ${name}`;
      kicker = `What happened here · within ${f.near.km} km · any date`;
    } else if (f.time) {
      title = `${formatRange(f.time)}, everywhere`;
      kicker = 'Elsewhere, at the same time · show all';
    }
    const withDist = items.slice(0, 500).map((x) => (f.near && x.place ? { ...x, distanceKm: Math.round(distanceKm(x.place, f.near)) } : x));
    return { title, kicker, total: items.length, byType: typeCounts(base), items: withDist, span: spanOf(items), bbox: placedBox(items) };
  }

  // ── Links and hinges ─────────────────────────────────────────────────

  private async linkOf(id: string): Promise<Link | null> {
    const p = parseLinkId(id);
    if (!p) return null;
    if (p.kind === 'typed') {
      const pred = PREDICATES[p.pid!];
      if (!pred) return null;
      return { id, from: p.from, to: p.to, kind: 'typed', predicate: pred[0], claim: 'sourced', sources: [FACTS] };
    }
    const page = await this.c.page(p.from);
    const pl = page?.links.find((l) => l.to === p.to);
    if (!pl) return null;
    return { id, from: p.from, to: p.to, kind: 'prose', label: pl.label, sentence: pl.sentence, claim: 'sourced', sources: [TEXT] };
  }

  async link(id: string, topic: string | undefined, o: Ctx): Promise<LinkPreview | null> {
    const on = onOf(o);
    const l = await this.linkOf(id);
    if (!l) return null;
    const [t] = await this.c.ensureLight([l.to]);
    if (!t || !visible(t, on)) return null;
    const members = await this.members(topic ?? (await this.homeTopic(l.from)));
    return { link: l, target: lite(t, on), hinge: members.has(l.to) ? null : await this.hinge(id, o) };
  }

  /**
   * The entry two topics share across a link: among the entries both topics
   * hold, the most notable dated and placed one (happenings and works before
   * places). Failing that, the entry the link starts from, if it has both.
   */
  async hinge(id: string, o: Ctx): Promise<Hinge | null> {
    const on = onOf(o);
    if (!on.has(FACTS)) return null; // place and year come from Wikidata
    const l = await this.linkOf(id);
    if (!l) return null;
    const a = await this.homeTopic(l.from);
    const b = await this.homeTopic(l.to);
    const [ta, tb] = await Promise.all([this.c.topic(a), this.c.topic(b)]);
    const inB = new Set(tb.members);
    const shared = ta.members.filter((m) => inB.has(m) && m !== a && m !== b).map((m) => this.c.nodes.get(m)!).filter((n) => n?.place && n.time);
    const TYPE_RANK: Record<EntryType, number> = { event: 3, work: 3, idea: 2, person: 1, place: 0 };
    const rank = (n: Node) => TYPE_RANK[n.type] + n.importance;
    let h = shared.sort((x, y) => rank(y) - rank(x))[0];
    let text = h?.summary ? `${h.title}: ${h.summary}.` : '';
    if (!h) {
      const from = this.c.nodes.get(l.from);
      if (!from?.place || !from.time) return null;
      h = from;
      text = l.sentence ?? (h.summary ? `${h.title}: ${h.summary}.` : h.title);
    }
    const an = this.c.nodes.get(a)!, bn = this.c.nodes.get(b)!;
    // A long-lived hinge (a person, a movement) meets the topic we leave inside that topic's own span.
    const start = an.time && h.time!.y2 !== undefined ? Math.max(h.time!.y, an.time.y) : h.time!.y;
    const year = Math.min(start, h.time!.y2 ?? start);
    return {
      lonLat: [h.place!.lon, h.place!.lat], year,
      label: `${h.place!.name} · ${formatYear(year)}`,
      title: `Where ${an.title} and ${bn.title} meet: ${h.title}`,
      text,
      sources: keep(l.kind === 'prose' ? [TEXT, FACTS] : [FACTS], on),
    };
  }

  // ── Comparing two things ─────────────────────────────────────────────

  /** Two things on one clock (compare.ts). The id is "<A>~<B>". */
  async compare(id: string, o: Ctx): Promise<Compare | null> {
    return this.comparer.compare(id, onOf(o));
  }

  /** A typed term that names two things: the pair's id, or null. */
  async comparePair(q: string): Promise<{ id: string | null }> {
    return { id: await this.comparer.pair(q) };
  }

  async comparePartners(id: string, o: Ctx): Promise<ComparePartner[]> {
    return this.comparer.partners(id, onOf(o));
  }

  // ── Search ───────────────────────────────────────────────────────────

  async suggest(q: string, o: Ctx): Promise<Suggestion[]> {
    const on = onOf(o);
    if (!q.trim()) return [];
    // Called on every keystroke: entries already in memory answer in full, the
    // rest from labels and descriptions only (one light, cached call), never whole entities.
    const titles = (await this.c.raw.prefix(q, 10)).body;
    const ids = [...new Set((await this.c.idsForTitles(titles)).values())].slice(0, 8);
    await this.c.ensureLabels(ids.filter((id) => !this.c.nodes.has(id)));
    const out: Suggestion[] = [];
    for (const id of ids) {
      const n = this.c.nodes.get(id);
      if (n) {
        if (!visible(n, on)) continue;
        out.push({ kind: this.c.built.has(id) ? 'topic' : 'entry', id, topic: await this.homeTopic(id), type: n.type, title: n.title, meta: metaOf(n) });
        continue;
      }
      const l = this.c.look.label(id);
      if (!l?.label) continue;
      out.push({ kind: 'entry', id, topic: id, type: guessType(l.description), title: l.label, meta: l.description ? cap(l.description) : '' });
    }
    return out;
  }

  async resolve(q: string, o: Ctx): Promise<Resolution> {
    const on = onOf(o);
    const term = q.trim().replace(/^["“]|["”]$/g, '');
    if (!term) return { kind: 'none', term, suggestions: this.demoTitles() };
    const titles = (await this.c.raw.search(term, 8)).body;
    if (!titles.length) return { kind: 'none', term, suggestions: this.demoTitles() };
    const info = await this.c.raw.titles(titles);
    const exact = [...info.values()].find((i) => i.title.toLowerCase() === term.toLowerCase());
    const ambiguous = exact?.disambiguation ?? false;
    const ids = titles.map((t) => info.get(t.charAt(0).toUpperCase() + t.slice(1))).filter((i) => i?.qid && !i.disambiguation).map((i) => i!.qid!);
    const nodes = (await this.c.ensureLight(ids)).filter((n) => visible(n, on));
    if (!nodes.length) return { kind: 'none', term, suggestions: this.demoTitles() };
    const [first, ...rest] = nodes;
    if (ambiguous) {
      const also: Meaning[] = rest.slice(0, 4).map((n) => ({ title: n.title === first.title ? `${n.title} (${n.kind.toLowerCase()})` : n.title, type: n.type, meta: `${cap(n.type)} · ${metaOf(n)}`, topic: n.id }));
      return { kind: 'topic', topic: first.id, ...(also.length ? { also } : {}) };
    }
    const home = await this.homeTopic(first.id);
    return { kind: 'topic', topic: home, ...(home !== first.id ? { focus: first.id } : {}) };
  }

  private demoTitles() {
    return this.o.warm.map((q) => this.c.nodes.get(q)?.title).filter((x): x is string => !!x).slice(0, 3);
  }
}
