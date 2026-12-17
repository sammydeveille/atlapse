// StubData: the data port over the hand-written demo fixtures. It applies the
// same rules the server will (source filtering, true totals, the two strips,
// hinges) so the UI behaves as it will on real data.
import {
  ENTRIES, FETCHED_AT, HINGES, SOURCES, TERMS, TOPICS, TYPED_LINKS, type RawEntry,
} from '../../fixtures/demos';
import type {
  ConnectionGroup, Entry, EntryLite, EntryType, ExplorePage, Fact, Filter, Hinge, Lineage, LineageLink, LineageNode, Link,
  Resolution, Source, SourceId, Strip, Suggestion, TextSeg, TopicPage, Works,
} from './contract';
import { splitPair } from './contract';
import type { AtLapseData, Ctx, LinkPreview } from './port';
import { COMPARES, COMPARE_NAMES } from '../../fixtures/compares';
import type { Compare, ComparePartner } from '../domain/compare';
import { distanceKm, bboxOf } from '../domain/geo';
import { formatTime, overlaps, formatRange } from '../domain/time';

export const NEAR_KM = 50; // tuned on the server later, never in the UI
export const SAME_TIME_YEARS = 10;
const STRIP_SIZE = 8;

const RAW = new Map(ENTRIES.map((e) => [e.id, e]));
const TOPIC = new Map(TOPICS.map((t) => [t.seed, t]));
const TEXT_SOURCE = 'wikipedia';
const IMAGE_SOURCE = 'commons';
const FACT_SOURCE = 'wikidata';

const LINK_RE = /\[([^\]|]+)\|([^\]]+)\]/g;

type ProseLink = { id: string; from: string; to: string; label: string; sentence: string };

function sentenceAround(text: string, index: number): string {
  const start = Math.max(text.lastIndexOf('. ', index) + 2, 0);
  let end = text.indexOf('. ', index);
  end = end === -1 ? text.length : end + 1;
  return text.slice(start === 1 ? 0 : start, end).replace(LINK_RE, '$1').trim();
}

const PROSE: ProseLink[] = [];
for (const e of ENTRIES) {
  if (!e.text) continue;
  for (const m of e.text.matchAll(LINK_RE)) {
    PROSE.push({ id: `p:${e.id}>${m[2]}`, from: e.id, to: m[2], label: m[1], sentence: sentenceAround(e.text, m.index ?? 0) });
  }
}

const TYPED: Link[] = TYPED_LINKS.map((l) => ({
  id: `t:${l.from}>${l.to}:${l.predicate}`,
  from: l.from, to: l.to, kind: 'typed', predicate: l.predicate,
  sentence: l.sentence, claim: l.attributedTo ? 'attributed' : 'sourced',
  attributedTo: l.attributedTo, sources: l.src,
}));

const LINKS = new Map<string, Link>([
  ...PROSE.map((p): [string, Link] => [p.id, { id: p.id, from: p.from, to: p.to, kind: 'prose', sentence: p.sentence, claim: 'sourced', sources: [TEXT_SOURCE] }]),
  ...TYPED.map((l): [string, Link] => [l.id, l]),
]);

const INVERSE: Record<string, string> = {
  'Created by': 'Created', 'Written by': 'Wrote', 'Part of': 'Includes', 'Member of': 'Members',
  'Took part': 'Participants', 'Named after': 'Gave its name to', 'Painted during': 'Painted then',
  'Movement': 'Associated with', 'Sibling': 'Sibling', 'Compared with': 'Compared with',
  'Draws on': 'Drawn on by', 'Performed with': 'Performed with', 'Performed at': 'Performers',
  'Subject of': 'About', 'Preceded': 'Preceded by', 'Led to': 'Followed from', 'Grew out of': 'Led to',
};

const enabledSet = (o: Ctx) => new Set(o.sources);
const visible = (e: RawEntry, on: Set<SourceId>) => e.src.some((s) => on.has(s));
const keep = (src: SourceId[], on: Set<SourceId>) => src.filter((s) => on.has(s));

function factSources(e: RawEntry, on: Set<SourceId>) {
  return keep(e.src.filter((s) => s !== IMAGE_SOURCE), on);
}

function lite(e: RawEntry, on: Set<SourceId>): EntryLite {
  const sources = keep(e.src, on);
  const base = factSources(e, on).length > 0;
  return {
    id: e.id, type: e.type, kind: e.kind, title: e.title,
    summary: e.summary ?? e.kind, importance: e.imp, sources,
    ...(e.time && base ? { time: { precision: 'year' as const, ...e.time } } : {}),
    ...(e.place && base ? { place: e.place } : {}),
  };
}

/** A topic: the defined members, or on the fly the seed plus what it links to. */
function membersOf(seed: string): string[] {
  const t = TOPIC.get(seed);
  if (t) return t.members;
  const linked = [...LINKS.values()].filter((l) => l.from === seed || l.to === seed).map((l) => (l.from === seed ? l.to : l.from));
  return [seed, ...new Set(linked)].filter((id) => RAW.get(id)?.time || RAW.get(id)?.place);
}

function homeTopicOf(id: string): string {
  if (TOPIC.has(id)) return id;
  const t = TOPICS.find((t) => t.members.includes(id));
  return t ? t.seed : id;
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

function matchFilter(e: EntryLite, f: Filter): boolean {
  if (f.types?.length && !f.types.includes(e.type)) return false;
  if (f.time && !(e.time && overlaps(e.time, f.time))) return false;
  if (f.near && !(e.place && distanceKm(e.place, f.near) <= f.near.km)) return false;
  return true;
}

function segments(text: string, members: Set<string>, on: Set<SourceId>): TextSeg[] {
  const out: TextSeg[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK_RE)) {
    const i = m.index ?? 0;
    if (i > last) out.push({ text: text.slice(last, i) });
    const target = RAW.get(m[2]);
    if (target && visible(target, on)) out.push({ text: m[1], link: '', to: m[2], out: !members.has(m[2]) });
    else out.push({ text: m[1] });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

function withLinkIds(from: string, segs: TextSeg[]): TextSeg[] {
  return segs.map((s) => ('link' in s ? { ...s, link: `p:${from}>${s.to}` } : s));
}

function cleanFact(f: NonNullable<RawEntry['facts']>[number], on: Set<SourceId>): Fact | null {
  let value = f.value;
  let sources = keep(f.src, on);
  let alts = (f.alt ?? []).map((a) => ({ value: a.value, sources: keep(a.src, on) })).filter((a) => a.sources.length);
  if (!sources.length && alts.length) {
    value = alts[0].value; sources = alts[0].sources; alts = alts.slice(1);
  }
  if (!sources.length) return null;
  return { label: f.label, value, sources, ...(alts.length ? { alternatives: [{ value, sources }, ...alts] } : {}), ...(f.linkTo ? { linkTo: f.linkTo } : {}) };
}

/** Typed links the lineage reads. `back`: the target came first (A grew out of B). */
// Each link reads from the earlier idea to the later one: "<from> <label> <to>".
const LINEAGE_PREDICATES: Record<string, { dir: 'back' | 'fwd'; cross: boolean; label: string }> = {
  'Grew out of': { dir: 'back', cross: false, label: 'led to' },
  'Led to': { dir: 'fwd', cross: false, label: 'led to' },
  'Draws on': { dir: 'back', cross: true, label: 'fed into' },
  'Compared with': { dir: 'back', cross: true, label: 'is compared with' },
};

const delay = <T,>(v: T, ms = 40) => new Promise<T>((r) => setTimeout(() => r(v), ms));

function nearestPlaceName(lon: number, lat: number, km: number): string {
  let best: { d: number; name: string } | null = null;
  for (const e of ENTRIES) {
    if (!e.place) continue;
    const d = distanceKm(e.place, { lon, lat });
    if (d <= km && (!best || d < best.d)) best = { d, name: e.place.name };
  }
  return best?.name ?? `${lat.toFixed(1)}°, ${lon.toFixed(1)}°`;
}


/** "A vs B", "A and B", "A & B", "A / B": the side each half names, if it names one. */
function sideNamed(half: string): string | null {
  const h = half.trim().toLowerCase();
  for (const [id, names] of Object.entries(COMPARE_NAMES)) if (names.includes(h)) return id;
  return null;
}
export function pairFor(q: string): string | null {
  const p = splitPair(q);
  if (!p) return null;
  const [x, y] = [p.a, p.b].map(sideNamed);
  if (!x || !y || x === y) return null;
  return COMPARES.find((c) => (c.a.id === x && c.b.id === y) || (c.a.id === y && c.b.id === x))?.id ?? null;
}

export class StubData implements AtLapseData {
  async sources(): Promise<Source[]> {
    return delay(SOURCES);
  }

  async suggest(q: string, o: Ctx): Promise<Suggestion[]> {
    const on = enabledSet(o);
    const n = q.trim().toLowerCase();
    if (!n) return [];
    const hits = ENTRIES.filter((e) => visible(e, on) && e.title.toLowerCase().split(/[\s,()]+/).some((w) => w.startsWith(n)) || (n.length > 2 && e.title.toLowerCase().includes(n)))
      .filter((e) => visible(e, on))
      .sort((a, b) => b.imp - a.imp)
      .slice(0, 8);
    return delay(hits.map((e) => {
      const l = lite(e, on);
      return {
        kind: TOPIC.has(e.id) ? 'topic' : 'entry', id: e.id, topic: homeTopicOf(e.id), type: e.type, title: e.title,
        meta: [formatTime(l.time), l.place?.name].filter(Boolean).join(' · ') || e.kind,
      } satisfies Suggestion;
    }), 20);
  }

  async resolve(q: string, o: Ctx): Promise<Resolution> {
    const on = enabledSet(o);
    const n = q.trim().toLowerCase().replace(/^["“]|["”]$/g, '');
    const term = TERMS.find((t) => t.term === n);
    if (term?.dominant) {
      return delay({ kind: 'topic', topic: term.dominant, also: term.meanings });
    }
    if (term) return delay({ kind: 'meanings', term: q.trim(), meanings: term.meanings });
    const topic = TOPICS.find((t) => RAW.get(t.seed)!.title.toLowerCase() === n || RAW.get(t.seed)!.title.toLowerCase().includes(n));
    if (topic && visible(RAW.get(topic.seed)!, on)) return delay({ kind: 'topic', topic: topic.seed });
    const entry = ENTRIES.filter((e) => visible(e, on)).find((e) => e.title.toLowerCase() === n) ?? ENTRIES.filter((e) => visible(e, on)).find((e) => e.title.toLowerCase().includes(n));
    if (entry) {
      const home = homeTopicOf(entry.id);
      return delay({ kind: 'topic', topic: home, ...(home !== entry.id ? { focus: entry.id } : {}) });
    }
    return delay({ kind: 'none', term: q.trim(), suggestions: ['Vincent van Gogh', 'Age of Revolutions', 'Mercury'] });
  }

  async lineage(seed: string, o: Ctx): Promise<Lineage> {
    const on = enabledSet(o);
    const members = new Set(membersOf(seed));
    const isIdea = (id: string) => { const e = RAW.get(id); return !!e && e.type === 'idea' && !!e.time && visible(e, on) && id !== seed; };
    const links: LineageLink[] = [];
    for (const l of TYPED_LINKS) {
      const rule = LINEAGE_PREDICATES[l.predicate];
      if (!rule || !isIdea(l.from) || !isIdea(l.to)) continue;
      if (!members.has(l.from) && !members.has(l.to)) continue;
      const src = keep(l.src, on);
      if (!src.length) continue;
      let [from, to] = rule.dir === 'back' ? [l.to, l.from] : [l.from, l.to];
      // Links read earlier to later, so a symmetric one (compared with) follows time.
      if (RAW.get(from)!.time!.y > RAW.get(to)!.time!.y) [from, to] = [to, from];
      const out = !members.has(from) || !members.has(to);
      links.push({
        id: `t:${l.from}>${l.to}:${l.predicate}`, from, to, kind: rule.cross || out ? 'drew' : 'grew',
        label: l.attributedTo ? `${rule.label}, according to ${l.attributedTo}` : rule.label,
        ...(l.sentence ? { sentence: l.sentence } : {}), sources: src,
      });
    }
    const ids = [...new Set(links.flatMap((l) => [l.from, l.to]))];
    const nodes: LineageNode[] = ids.map((id) => ({ ...lite(RAW.get(id)!, on), out: !members.has(id) })).sort((a, b) => a.time!.y - b.time!.y);
    return delay({ nodes, links });
  }

  async works(id: string, o: Ctx): Promise<Works> {
    const on = enabledSet(o);
    const role = { 'Created by': 'made', 'Written by': 'wrote', 'Performed by': 'performed' } as const;
    if (!on.has(FACT_SOURCE)) return delay({ role: 'made', total: 0, items: [] });
    const ties = TYPED_LINKS.filter((l) => l.to === id && l.predicate in role && keep(l.src, on).length);
    const items = [...new Set(ties.map((l) => l.from))].map((w) => RAW.get(w)).filter((e): e is RawEntry => !!e && !!e.time && visible(e, on))
      .map((e) => lite(e, on)).sort((a, b) => a.time!.y - b.time!.y);
    return delay({ role: role[ties[0]?.predicate as keyof typeof role] ?? 'made', total: items.length, items });
  }

  async topic(seed: string, f: Filter, o: Ctx): Promise<TopicPage> {
    const on = enabledSet(o);
    const seedRaw = RAW.get(seed);
    if (!seedRaw) throw new Error(`Unknown topic ${seed}`);
    const all = membersOf(seed).map((id) => RAW.get(id)!).filter((e) => visible(e, on)).map((e) => lite(e, on)).sort((a, b) => b.importance - a.importance);
    const timeOnly = all.filter((e) => matchFilter(e, { time: f.time, near: f.near }));
    const members = timeOnly.filter((e) => matchFilter(e, { types: f.types }));
    const memberSet = new Set(membersOf(seed));
    const lead = seedRaw.text && on.has(TEXT_SOURCE) ? withLinkIds(seed, segments(seedRaw.text, memberSet, on)) : [{ text: seedRaw.summary ?? seedRaw.kind }];
    const placed = all.filter((e) => e.place);
    return delay({
      seed, title: seedRaw.title, line: TOPIC.get(seed)?.line ?? `${seedRaw.kind}${seedRaw.time ? ' · ' + formatTime(lite(seedRaw, on).time) : ''}`,
      lead,
      stats: {
        total: members.length,
        byType: typeCounts(timeOnly),
        placedShare: all.length ? placed.length / all.length : 0,
        datedShare: all.length ? all.filter((e) => e.time).length / all.length : 0,
        span: spanOf(members),
        bbox: bboxOf(members.filter((e) => e.place).map((e) => e.place!)),
        sources: [...new Set(all.flatMap((e) => e.sources))].filter((s) => s !== IMAGE_SOURCE),
      },
      unfilteredTotal: all.length,
      members,
    });
  }

  async entry(id: string, topic: string | undefined, o: Ctx): Promise<Entry> {
    const on = enabledSet(o);
    const e = RAW.get(id);
    if (!e || !visible(e, on)) throw new Error(`Entry ${id} is not available from the enabled sources`);
    const l = lite(e, on);
    const t = topic ?? homeTopicOf(id);
    const members = new Set(membersOf(t));
    const fs = factSources(e, on);
    const facts: Fact[] = [];
    if (l.place) facts.push({ label: 'Where', value: l.place.name, sources: fs.filter((s) => s !== 'moma') });
    if (l.time) {
      const born = (e.facts ?? []).find((x) => x.label === 'Born');
      if (!born) facts.push({ label: e.type === 'person' ? 'Lived' : 'When', value: formatTime(l.time), sources: fs });
    }
    for (const f of e.facts ?? []) {
      const c = cleanFact(f, on);
      if (c) facts.push(c);
    }
    const text = e.text && on.has(TEXT_SOURCE) ? withLinkIds(id, segments(e.text, members, on)) : [{ text: e.summary ?? `${e.kind}.` }];
    const records = (e.records ?? keep(e.src, on).map((s) => ({ source: s, url: SOURCES.find((x) => x.id === s)!.url, detail: s === TEXT_SOURCE ? 'Text, links' : 'Place, date, relations' })))
      .filter((r) => on.has(r.source))
      .map((r) => ({ ...r, detail: `${r.detail} · ${SOURCES.find((s) => s.id === r.source)!.licence}`, fetchedAt: FETCHED_AT }));
    return delay({
      ...l, facts, text, records, topic: t,
      ...(e.media && on.has(IMAGE_SOURCE) ? { media: e.media } : {}),
    });
  }

  async lite(id: string, o: Ctx): Promise<EntryLite | null> {
    const on = enabledSet(o);
    const e = RAW.get(id);
    return delay(e && visible(e, on) ? lite(e, on) : null, 0);
  }

  async connections(id: string, topic: string | undefined, o: Ctx): Promise<ConnectionGroup[]> {
    const on = enabledSet(o);
    const members = new Set(membersOf(topic ?? homeTopicOf(id)));
    const groups = new Map<string, ConnectionGroup>();
    const add = (label: string, link: Link, targetId: string) => {
      const t = RAW.get(targetId);
      const sources = keep(link.sources, on);
      if (!t || !visible(t, on) || !sources.length) return;
      const g = groups.get(label) ?? { label, rows: [] };
      if (g.rows.some((r) => r.target.id === targetId)) return;
      g.rows.push({ link: link.id, target: lite(t, on), out: !members.has(targetId), sources });
      groups.set(label, g);
    };
    for (const l of TYPED) {
      const according = l.attributedTo ? `, according to ${l.attributedTo}` : '';
      if (l.from === id) add(`${l.predicate}${according}`, l, l.to);
      else if (l.to === id) add(`${INVERSE[l.predicate ?? ''] ?? l.predicate}${according}`, l, l.from);
    }
    for (const p of PROSE) if (p.from === id) add('Mentioned', LINKS.get(p.id)!, p.to);
    const list = [...groups.values()];
    list.sort((a, b) => (a.label === 'Mentioned' ? 1 : 0) - (b.label === 'Mentioned' ? 1 : 0));
    return delay(list);
  }

  async near(id: string, o: Ctx): Promise<Strip> {
    const on = enabledSet(o);
    const e = RAW.get(id);
    const self = e && lite(e, on);
    if (!self?.place) return delay({ items: [], total: 0, km: NEAR_KM });
    const members = new Set(membersOf(homeTopicOf(id)));
    const hits = ENTRIES.filter((x) => x.id !== id && !members.has(x.id) && visible(x, on)).map((x) => lite(x, on))
      .filter((x) => x.place && distanceKm(x.place, self.place!) <= NEAR_KM)
      .map((x) => ({ ...x, distanceKm: Math.round(distanceKm(x.place!, self.place!)) }))
      .sort((a, b) => (a.time?.y ?? 1e9) - (b.time?.y ?? 1e9));
    return delay({ items: hits.slice(0, STRIP_SIZE), total: hits.length, km: NEAR_KM });
  }

  async sameTime(id: string, o: Ctx): Promise<Strip> {
    const on = enabledSet(o);
    const e = RAW.get(id);
    const self = e && lite(e, on);
    if (!self?.time) return delay({ items: [], total: 0 });
    const window: [number, number] = [self.time.y - SAME_TIME_YEARS, (self.time.y2 ?? self.time.y) + SAME_TIME_YEARS];
    const members = new Set(membersOf(homeTopicOf(id)));
    const hits = ENTRIES.filter((x) => x.id !== id && !members.has(x.id) && visible(x, on)).map((x) => lite(x, on))
      .filter((x) => x.time && overlaps(x.time, window))
      .filter((x) => !(self.place && x.place && distanceKm(x.place, self.place) <= NEAR_KM))
      .sort((a, b) => b.importance - a.importance);
    return delay({ items: hits.slice(0, STRIP_SIZE), total: hits.length, window });
  }

  async explore(f: Filter, o: Ctx): Promise<ExplorePage> {
    const on = enabledSet(o);
    const base = ENTRIES.filter((x) => visible(x, on)).map((x) => lite(x, on)).filter((x) => matchFilter(x, { time: f.time, near: f.near }));
    const items = base.filter((x) => matchFilter(x, { types: f.types }));
    let title = 'Everything', kicker = '';
    if (f.near) {
      const name = nearestPlaceName(f.near.lon, f.near.lat, f.near.km);
      title = f.time ? `Around ${name}, ${formatRange(f.time)}` : `Around ${name}`;
      kicker = `What happened here · within ${f.near.km} km · any date`;
      items.sort((a, b) => b.importance - a.importance);
    } else if (f.time) {
      title = `${formatRange(f.time)}, everywhere`;
      kicker = 'Elsewhere, at the same time · show all';
      items.sort((a, b) => b.importance - a.importance);
    }
    const withDist = items.map((x) => (f.near && x.place ? { ...x, distanceKm: Math.round(distanceKm(x.place, f.near)) } : x));
    return delay({
      title, kicker, total: items.length, byType: typeCounts(base), items: withDist,
      span: spanOf(items), bbox: bboxOf(items.filter((x) => x.place).map((x) => x.place!)),
    });
  }

  async link(id: string, topic: string | undefined, o: Ctx): Promise<LinkPreview | null> {
    const on = enabledSet(o);
    const l = LINKS.get(id);
    const t = l && RAW.get(l.to);
    if (!l || !t || !visible(t, on)) return delay(null, 0);
    const members = new Set(membersOf(topic ?? homeTopicOf(l.from)));
    return delay({ link: l, target: lite(t, on), hinge: members.has(l.to) ? null : await this.hinge(id, o) }, 0);
  }

  async hinge(id: string, o: Ctx): Promise<Hinge | null> {
    const on = enabledSet(o);
    const l = LINKS.get(id);
    if (!l) return null;
    const a = homeTopicOf(l.from), b = homeTopicOf(l.to);
    const h = HINGES.find((x) => (x.between[0] === a && x.between[1] === b) || (x.between[0] === b && x.between[1] === a));
    if (!h || !keep(h.src, on).length) return null;
    return { lonLat: [h.lon, h.lat], year: h.year, label: h.label, title: h.title, text: h.text, sources: keep(h.src, on) };
  }

  async compare(id: string): Promise<Compare | null> {
    const c = COMPARES.find((x) => x.id === id);
    if (c) return delay(c);
    // B~A: the same pair seen from the other side.
    const r = COMPARES.find((x) => `${x.b.id}~${x.a.id}` === id);
    return delay(r ? mirror(r) : null);
  }

  async comparePair(q: string): Promise<string | null> {
    return delay(pairFor(q), 10);
  }

  async comparePartners(id: string): Promise<ComparePartner[]> {
    const out = COMPARES.filter((c) => c.a.id === id || c.b.id === id).map((c) => {
      const other = c.a.id === id ? c.b : c.a;
      const together = c.items.filter((x) => x.rung === 'together').length;
      return { compare: c.id, title: other.title, note: together ? `${together} things together` : other.kind };
    });
    return delay(out, 10);
  }

  async homeTopic(id: string): Promise<string> {
    return homeTopicOf(id);
  }
}

/** Exposed for tests: every fixture row has a known type and at least one source. */
export const __fixtures = { ENTRIES, TOPICS, LINKS };

/** A hand-made pair with its sides swapped, for "B ⇄ A". */
function mirror(c: Compare): Compare {
  const flip = (w: 'a' | 'b') => (w === 'a' ? 'b' : 'a');
  return {
    ...c,
    id: `${c.b.id}~${c.a.id}`,
    title: `${c.b.title} ⇄ ${c.a.title}`,
    a: c.b,
    b: c.a,
    rows: c.rows.map((r) => ({ ...r, a: r.b, b: r.a })),
    series: c.series && { ...c.series, a: c.series.b, b: c.series.a },
    events: c.events?.map((e) => ({ ...e, side: flip(e.side) })),
  };
}
