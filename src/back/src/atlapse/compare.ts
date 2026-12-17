// Comparing two things on one clock (compare-design.md): where and when each
// was, where they touch, and the overlap ladder, time first. Computed from
// the same raw cache as everything else: whole Wikidata entities for stays
// (residence, work, schooling, head office, with their start and end
// qualifiers) and figures (revenue, staff), the query service for the parts
// of a spread (a pandemic by country), and both topics for what they share.
import {
  pairId, parsePairId, splitPair,
  type Compare, type CompareHinge, type CompareItem, type CompareMode, type ComparePartner, type CompareSide,
  type Series, type SideEvent, type SourceId, type ThreadRow,
} from '@atlapse/contract';
import { NEAR_KM } from './config';
import type { Corpus, TopicModel } from './model/corpus';
import type { Node } from './model/derive';
import { best, itemId, parseTime, type WdTime } from './model/wd';
import { distanceKm, formatYear } from './model/rules';
import type { WdClaim, WdEntity } from './raw/wiki';

const TEXT = 'wikipedia', FACTS = 'wikidata';

/** A topic not built yet gets this long; past it, the comparison uses what is known so far. */
const TOPIC_WAIT_MS = 8000;
/** Rows drawn in the threads chart: places both reached first, then the most visited. */
const ROW_CAP = 14;
/** Places closer than this are one row. */
const SAME_ROW_KM = 25;
/** How far a point in time (an arrival, a birth) reaches either side when stays are matched. */
const POINT_REACH = 0.5;
const PARTNER_CAP = 6;
/** Entries listed under "In both searches". */
const SHARED_CAP = 8;
const NOW = new Date().getUTCFullYear() + new Date().getUTCMonth() / 12;

type Side = 'a' | 'b';
/** One stay or arrival of one side at a place. `t1 === t0` for a point in time. */
type Visit = { side: Side; place: string; lon: number; lat: number; t0: number; t1: number; from?: string };
type Row = ThreadRow & { visits: Visit[] };

/** A Wikidata time as a fractional year: 1926-05-26 → 1926.4. */
export const yearOf = (t: WdTime) => t.y + ((t.m ?? 1) - 1) / 12 + ((t.d ?? 1) - 1) / 365;
const qual = (c: WdClaim, pid: string) => parseTime({ rank: 'normal', mainsnak: c.qualifiers?.[pid]?.[0] ?? { snaktype: 'novalue', property: pid } });
const short = (n: Node) => (n.type === 'person' ? n.title.split(/\s+/).filter((w) => !/^(jr\.?|sr\.?|ii|iii)$/i.test(w)).pop() ?? n.title : n.title);
const fmt = (t: number) => formatYear(Math.floor(t));
function span(a: number, b: number): string {
  const x = Math.floor(a), y = Math.floor(b);
  return x === y ? fmt(a) : `${fmt(a)}–${fmt(b)}`;
}
const overlap = (a: [number, number], b: [number, number]): [number, number] | null => {
  const s = Math.max(a[0], b[0]), e = Math.min(a[1], b[1]);
  return e >= s ? [s, e] : null;
};
const reach = (v: Visit): [number, number] => (v.t1 > v.t0 ? [v.t0, v.t1] : [v.t0 - POINT_REACH, v.t0 + POINT_REACH]);
/** "COVID-19 pandemic in Italy" → "Italy". */
const placeName = (name: string, side: Node) => name.replace(new RegExp(`^${side.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s+(in|on)\\s+(the\\s+)?`, 'i'), '');

/**
 * A place too broad to say two people were in the same place: a country, a
 * continent, a confederation. Read from its Wikidata description; towns
 * described as "city in the state of …" are not.
 */
export function coarse(description?: string): boolean {
  if (!description) return false;
  const d = description.toLowerCase();
  if (/^(city|town|village|municipality|commune|capital|borough|neighbou?rhood|suburb|port|hamlet|quarter|district of)\b/.test(d)) return false;
  return /\b(country|continent|sovereign state|confederation|empire|kingdom|federation|republic|region|historical state|former state|state in|state of|province|realm|sea|ocean|gulf|bay|strait|river|mountain range)\b/.test(d);
}

/** Same rule as the front end's domain/compare.ts prefersAligned: under 10% of the shorter span. */
export function prefersAligned(a: [number, number], b: [number, number]): boolean {
  const o = overlap(a, b);
  const shorter = Math.min(a[1] - a[0], b[1] - b[0]) || 1;
  return !o || (o[1] - o[0]) / shorter < 0.1;
}

/** Stays with a start and end qualifier, read from whole entities, by property: the place is the value's own place. */
const LIFE_STAYS: Record<string, string> = { P551: 'lived', P937: 'worked', P69: 'studied', P108: 'worked' };
const ORG_STAYS: Record<string, string> = { P159: 'head office', P740: 'founded' };
/** Figures a comparison of organisations can draw, in this order of preference. */
const MEASURES: { pid: string; measure: string }[] = [
  { pid: 'P2139', measure: 'Revenue' },
  { pid: 'P1128', measure: 'Employees' },
  { pid: 'P2295', measure: 'Net profit' },
  { pid: 'P2403', measure: 'Total assets' },
];
const CURRENCY: Record<string, string> = { Q4917: 'US$', Q4916: '€', Q25224: '£', Q8146: '¥', Q39099: 'CN¥', Q41044: '₽', Q1104069: 'CA$', Q259502: 'A$', Q25344: 'CHF', Q202040: '₩', Q80524: '₹' };
/** Relations that make two entries worth comparing, with the note the Compare menu shows. */
const PARTNER_PROPS: Record<string, string> = {
  P1327: 'Partner', P26: 'Spouse', P3373: 'Sibling', P737: 'Influenced by', P1066: 'Student of', P802: 'Student',
  P1038: 'Relative', P3342: 'Significant person', P1365: 'Replaces', P1366: 'Replaced by', P155: 'Follows', P156: 'Followed by',
};

export class Comparer {
  constructor(private c: Corpus, private homeTopic: (id: string) => Promise<string>) {}

  /** A topic, or what is known of it so far when building takes too long. */
  private async topicSoon(seed: string): Promise<TopicModel | null> {
    const building = this.c.topic(seed).catch(() => null);
    const late = new Promise<null>((r) => setTimeout(() => r(null), TOPIC_WAIT_MS).unref?.());
    return (await Promise.race([building, late])) ?? this.c.partial(seed);
  }

  private async whole(id: string): Promise<WdEntity | undefined> {
    return (await this.c.raw.entities([id]).catch(() => new Map())).get(id)?.body as WdEntity | undefined;
  }

  // ── Pairs from a search ─────────────────────────────────────────────

  /** The pair a typed term names, or null. A whole article title ("Romeo and Juliet") is never split. */
  async pair(q: string): Promise<string | null> {
    const p = splitPair(q);
    if (!p) return null;
    if (!p.explicit) {
      const whole = (await this.c.raw.titles([q.trim()]).catch(() => new Map())).values().next().value;
      if (whole && !whole.missing && whole.qid) return null;
    }
    const [a, b] = await Promise.all([this.one(p.a), this.one(p.b)]);
    return a && b && a !== b ? pairId(a, b) : null;
  }

  /** The entry a half names: the first search hit with an item that is not a disambiguation page. */
  private async one(term: string): Promise<string | null> {
    const titles = (await this.c.raw.search(term, 4).catch(() => null))?.body ?? [];
    if (!titles.length) return null;
    const info = await this.c.raw.titles(titles).catch(() => new Map());
    for (const t of titles) {
      const i = info.get(t.charAt(0).toUpperCase() + t.slice(1));
      if (i?.qid && !i.disambiguation) return i.qid;
    }
    return null;
  }

  // ── Partners for the Compare menu ───────────────────────────────────

  /** Entries worth comparing with: Wikidata relations of the same kind of thing first, then the most mentioned in the article. */
  async partners(id: string, on: Set<SourceId>): Promise<ComparePartner[]> {
    if (!on.has(FACTS) || !/^Q\d+$/.test(id)) return [];
    const [[n], e] = await Promise.all([this.c.ensureLight([id]), this.whole(id)]);
    if (!n) return [];
    const notes = new Map<string, string>();
    for (const [pid, note] of Object.entries(PARTNER_PROPS)) {
      for (const c of e ? best(e, pid) : []) {
        const to = c.mainsnak.datavalue?.value?.id as string | undefined;
        if (to && to !== id && !notes.has(to)) notes.set(to, note);
      }
    }
    if (on.has(TEXT)) {
      const page = await this.c.page(id).catch(() => null);
      for (const l of [...(page?.links ?? [])].sort((x, y) => y.count - x.count).slice(0, 30)) {
        if (!notes.has(l.to) && l.to !== id) notes.set(l.to, `Mentioned ${l.count === 1 ? 'once' : `${l.count} times`} in the article`);
      }
    }
    const nodes = await this.c.ensureLight([...notes.keys()]).catch(() => [] as Node[]);
    const related = new Set(Object.values(PARTNER_PROPS));
    const rank = (x: Node) => (related.has(notes.get(x.id)!) ? 10 : 0) + x.importance + (x.time ? 0.5 : 0);
    return nodes
      .filter((x) => x.type === n.type && x.time && x.sources.some((s) => on.has(s)))
      .sort((x, y) => rank(y) - rank(x))
      .slice(0, PARTNER_CAP)
      .map((x) => ({ compare: pairId(id, x.id), title: x.title, note: notes.get(x.id)! }));
  }

  // ── The comparison ──────────────────────────────────────────────────

  async compare(id: string, on: Set<SourceId>): Promise<Compare | null> {
    const ids = parsePairId(id);
    // Place and time come from Wikidata: without it there is nothing to put on one clock.
    if (!ids || !ids.every((q) => /^Q\d+$/.test(q)) || !on.has(FACTS)) return null;
    const [na, nb] = await Promise.all(ids.map(async (q) => (await this.c.ensureLight([q]).catch(() => []))[0]));
    if (!na || !nb || !na.time || !nb.time) return null;
    const [ea, eb, ta, tb] = await Promise.all([this.whole(na.id), this.whole(nb.id), this.topicSoon(na.id), this.topicSoon(nb.id)]);

    const series = na.type !== 'person' && nb.type !== 'person' && ea && eb ? this.figures(ea, eb) : undefined;
    const mode: CompareMode = series ? 'figures' : na.type === 'person' && nb.type === 'person' ? 'lives' : 'spread';
    const [visitsA, visitsB] = await Promise.all([this.visits('a', na, ea, ta, mode), this.visits('b', nb, eb, tb, mode)]);
    const a = await this.side(na, ea, visitsA, series?.a);
    const b = await this.side(nb, eb, visitsB, series?.b);
    const rows = rowsOf([...visitsA, ...visitsB]);
    const aligned = mode !== 'figures' && prefersAligned(a.span, b.span);
    const alignUnit = mode === 'spread' && Math.max(a.span[1] - a.span[0], b.span[1] - b.span[0]) <= 8 ? 'month' as const : 'year' as const;
    const ctx: Ctx = { a, b, na, nb, rows, mode, alignUnit };

    const together = await this.together(na, nb, ta, tb, on);
    const shared = await this.shared(na, nb, ta, tb, together, on);
    const items: CompareItem[] = [
      ...shared,
      ...together.map(({ lonLat: _, ...x }) => x),
      ...sameBoth(ctx),
      ...(mode === 'figures' ? crossingItems(ctx, series!) : sameTime(ctx)),
      ...samePlace(ctx),
      ...(aligned ? echoes(ctx) : []),
    ];
    const events = mode === 'figures' ? this.events(na, nb, ta, tb, series!) : undefined;
    const sources: SourceId[] = [...new Set<SourceId>([FACTS, ...(on.has(TEXT) && (ta || tb) ? [TEXT] : [])])];
    const out: Compare = {
      id: pairId(na.id, nb.id),
      title: `${na.title} ⇄ ${nb.title}`,
      a, b, mode,
      verdict: verdictOf(ctx, items, aligned, series),
      ...(mode !== 'figures' ? { alignLabel: mode === 'lives' ? 'At the same age' : 'Since first record', alignUnit } : {}),
      startAligned: aligned,
      rows: rows.slice(0, ROW_CAP).map(({ visits: _, ...r }) => r),
      hinges: hingesOf(ctx, together, aligned),
      items,
      ...(series ? { series } : {}),
      ...(events?.length ? { events } : {}),
      sources,
    };
    return out;
  }

  private async side(n: Node, e: WdEntity | undefined, visits: Visit[], series?: [number, number][]): Promise<CompareSide> {
    const start = e ? parseTime(best(e, n.type === 'person' ? 'P569' : 'P571')[0]) ?? parseTime(best(e, 'P580')[0]) : undefined;
    const t0 = start ? yearOf(start) : n.time!.y;
    const end = n.time!.y2;
    // The living and the still running reach today; a spread with no end reaches its last arrival.
    const lastSeen = Math.max(t0, ...visits.map((v) => v.t1), ...(series ?? []).map(([y]) => y));
    const t1 = end !== undefined ? end + 0.99 : n.type === 'person' || n.type === 'place' || n.type === 'idea' || series ? Math.max(NOW, lastSeen) : lastSeen;
    // A spread counts from its first record, which can come before the item's own start date.
    const zero = n.type === 'person' ? t0 : Math.min(t0, ...visits.map((v) => v.t0));
    return {
      id: n.id, title: n.title, short: short(n), type: n.type, kind: n.kind,
      span: [Math.min(t0, zero), Math.max(t1, zero)], zero, topic: await this.homeTopic(n.id),
    };
  }

  /** Where and when one side was: stays from Wikidata, a spread's parts, and the side's dated, placed happenings. */
  private async visits(side: Side, n: Node, e: WdEntity | undefined, t: TopicModel | null, mode: CompareMode): Promise<Visit[]> {
    const out: Visit[] = [];
    const pts: { pid: string; at?: number }[] = [];
    if (e && n.type === 'person') {
      const born = parseTime(best(e, 'P569')[0]), died = parseTime(best(e, 'P570')[0]);
      if (born) pts.push({ pid: 'P19', at: yearOf(born) });
      if (died) pts.push({ pid: 'P20', at: yearOf(died) });
    } else if (e) {
      const founded = parseTime(best(e, 'P571')[0]);
      if (founded) pts.push({ pid: 'P740', at: yearOf(founded) });
    }
    const stays: { to: string; t0: number; t1: number }[] = [];
    for (const [pid] of Object.entries(n.type === 'person' ? LIFE_STAYS : ORG_STAYS)) {
      for (const c of e ? best(e, pid) : []) {
        const to = c.mainsnak.datavalue?.value?.id as string | undefined;
        const s = qual(c, 'P580'), f = qual(c, 'P582');
        if (!to || !s) continue;
        stays.push({ to, t0: yearOf(s), t1: f ? yearOf(f) : n.time?.y2 !== undefined ? n.time.y2 + 0.99 : NOW });
      }
    }
    const points = pts.map((p) => ({ to: e ? itemId(e, p.pid) : undefined, at: p.at })).filter((p): p is { to: string; at: number } => !!p.to && p.at !== undefined);
    const places = await this.c.ensureLight([...stays.map((s) => s.to), ...points.map((p) => p.to)]).catch(() => [] as Node[]);
    const where = new Map(places.filter((p) => p.place).map((p) => [p.id, p]));
    const add = (to: string, t0: number, t1: number) => {
      const p = where.get(to);
      if (p?.place && !coarse(p.summary)) out.push({ side, place: p.type === 'place' ? p.title : p.place.name, lon: p.place.lon, lat: p.place.lat, t0, t1, from: to });
    };
    for (const p of points) add(p.to, p.at, p.at);
    for (const s of stays) add(s.to, s.t0, Math.max(s.t0, s.t1));

    if (mode === 'spread') {
      const parts = (await this.c.raw.parts(n.id).catch(() => null))?.body ?? [];
      for (const h of parts) out.push({ side, place: placeName(h.place, n), lon: h.lon, lat: h.lat, t0: h.t, t1: h.t, from: h.qid });
    }

    // Happenings and works the side's article links to, dated and placed, inside its span: points in time.
    const lo = n.time!.y - (mode === 'spread' ? 1 : 0), hi = (n.time!.y2 ?? (n.type === 'person' ? NOW : n.time!.y + 10)) + 1;
    const members = (t?.members ?? []).map((m) => this.c.nodes.get(m)).filter((m): m is Node => !!m && m.id !== n.id && !!m.place && !!m.time
      && (m.type === 'event' || m.type === 'work') && (m.time.y2 ?? m.time.y) - m.time.y <= 3 && m.time.y >= lo && m.time.y <= hi)
      .sort((x, y) => (t!.score[y.id] ?? 0) - (t!.score[x.id] ?? 0)).slice(0, 24);
    // Their places' descriptions say which are too broad (a country, a sea): labels are one light, cached read.
    await this.c.ensureLabels([...new Set(members.map((m) => m.placeFrom).filter((x): x is string => !!x && !this.c.look.label(x)?.description))]).catch(() => {});
    for (const m of members) {
      if (m.placeFrom && m.placeFrom !== m.id && coarse(this.c.look.label(m.placeFrom)?.description)) continue;
      const at = m.time!.y + ((m.time!.m ?? 1) - 1) / 12;
      out.push({ side, place: m.place!.name, lon: m.place!.lon, lat: m.place!.lat, t0: at, t1: at, from: m.id });
    }
    return out;
  }

  /**
   * Together, sourced: works both made (Wikidata's creator, author, performer
   * claims), and happenings and works both articles link to, dated inside
   * the years both were around.
   */
  private async together(na: Node, nb: Node, ta: TopicModel | null, tb: TopicModel | null, on: Set<SourceId>): Promise<Together[]> {
    const both = overlap([na.time!.y, na.time!.y2 ?? NOW], [nb.time!.y, nb.time!.y2 ?? NOW]);
    const ids = new Map<string, SourceId[]>();
    if (na.type === 'person' && nb.type === 'person') {
      const [wa, wb] = await Promise.all([na, nb].map((n) => this.c.raw.works(n.id).then((r) => r.body).catch(() => [])));
      const inB = new Set(wb.map((w) => w.qid));
      for (const w of wa) if (inB.has(w.qid)) ids.set(w.qid, [FACTS]);
    }
    if (on.has(TEXT) && ta && tb) {
      const inB = new Set(tb.members);
      for (const m of ta.members) if (inB.has(m) && m !== na.id && m !== nb.id) ids.set(m, [...new Set([...(ids.get(m) ?? []), TEXT, FACTS])]);
    }
    const nodes = await this.c.ensureLight([...ids.keys()]).catch(() => [] as Node[]);
    const kept = nodes.filter((n) => n.time && (n.type === 'event' || n.type === 'work') && (!both || (n.time.y <= both[1] + 1 && (n.time.y2 ?? n.time.y) >= both[0] - 1)))
      .filter((n) => ids.get(n.id)!.includes(FACTS) && (ids.get(n.id)!.length === 1 || (n.time!.y2 ?? n.time!.y) - n.time!.y <= 10))
      .sort((x, y) => y.importance - x.importance).slice(0, 8)
      .sort((x, y) => x.time!.y - y.time!.y);
    return kept.map((n) => ({
      rung: 'together' as const, title: n.title, when: span(n.time!.y, n.time!.y2 ?? n.time!.y), t: n.time!.y + ((n.time!.m ?? 1) - 1) / 12,
      type: n.type, src: ids.get(n.id)!, entry: n.id,
      ...(n.place ? { where: n.place.name, lonLat: [n.place.lon, n.place.lat] as [number, number] } : {}),
      ...(ids.get(n.id)!.length === 1 ? { note: 'Credited to both on Wikidata' } : {}),
    }));
  }

  /**
   * In both searches: entries each side's topic holds, of any kind (people,
   * ideas, places), most notable first. What two search terms have in common
   * before time and place are read; works and happenings already under
   * Together are left out.
   */
  private async shared(na: Node, nb: Node, ta: TopicModel | null, tb: TopicModel | null, together: Together[], on: Set<SourceId>): Promise<CompareItem[]> {
    if (!ta || !tb || !on.has(TEXT)) return [];
    const inB = new Set(tb.members);
    const skip = new Set([na.id, nb.id, ...together.map((x) => x.entry)]);
    const ids = ta.members.filter((m) => inB.has(m) && !skip.has(m));
    const nodes = await this.c.ensureLight(ids).catch(() => [] as Node[]);
    return nodes.filter((n) => n.sources.some((s) => on.has(s)))
      .sort((x, y) => y.importance - x.importance).slice(0, SHARED_CAP)
      .map((n) => ({
        rung: 'shared' as const, title: n.title, when: [n.kind, n.time ? span(n.time.y, n.time.y2 ?? n.time.y) : ''].filter(Boolean).join(' · '),
        t: n.time?.y ?? 0, type: n.type, src: [TEXT], entry: n.id, ...(n.place ? { where: n.place.name } : {}),
      }));
  }

  /** Figures for two organisations: the first measure both report for at least three of the same years, in one unit. */
  private figures(ea: WdEntity, eb: WdEntity): Series | undefined {
    for (const { pid, measure } of MEASURES) {
      const a = yearly(ea, pid), b = yearly(eb, pid);
      if (!a || !b || a.unit !== b.unit) continue;
      const common = a.points.filter(([y]) => b.points.some(([z]) => z === y));
      if (common.length < 3) continue;
      const max = Math.max(...[...a.points, ...b.points].map(([, v]) => Math.abs(v)));
      const [div, scale] = max >= 1e9 ? [1e9, ' bn'] : max >= 1e6 ? [1e6, ' m'] : [1, ''];
      const cur = a.unit ? CURRENCY[a.unit] ?? '' : '';
      const unit = pid === 'P1128' ? `people${scale ? `, ${scale.trim()}` : ''}` : `${cur}${scale}${pid === 'P2403' ? '' : ' a year'}`.trim();
      const s = (p: [number, number][]) => p.map(([y, v]) => [y, Math.round((v / div) * 100) / 100] as [number, number]);
      return { measure, unit, note: 'As reported, from Wikidata. Years without a figure are left out', a: s(a.points), b: s(b.points) };
    }
    return undefined;
  }

  /** Each side's best-known dated happenings inside the figures' years, for the lanes under the chart. */
  private events(na: Node, nb: Node, ta: TopicModel | null, tb: TopicModel | null, s: Series): SideEvent[] {
    const ys = [...s.a, ...s.b].map(([y]) => y);
    const lo = Math.min(...ys), hi = Math.max(...ys) + 1;
    const pick = (side: Side, n: Node, t: TopicModel | null) => (t?.members ?? [])
      .map((m) => this.c.nodes.get(m)).filter((m): m is Node => !!m && m.id !== n.id && m.type === 'event' && !!m.time && m.time.y >= lo && m.time.y <= hi)
      .sort((x, y) => y.importance - x.importance).slice(0, 3)
      .map((m) => ({ side, t: m.time!.y + ((m.time!.m ?? 1) - 1) / 12, title: m.title }));
    return [...pick('a', na, ta), ...pick('b', nb, tb)];
  }
}

/** A quantity per year, from claims with a point in time; the latest claim for a year wins. */
function yearly(e: WdEntity, pid: string): { unit?: string; points: [number, number][] } | undefined {
  const by = new Map<number, number>();
  let unit: string | undefined;
  for (const c of (e.claims?.[pid] ?? []).filter((x) => x.rank !== 'deprecated' && x.mainsnak.snaktype === 'value')) {
    const v = c.mainsnak.datavalue?.value;
    const at = qual(c, 'P585');
    if (!v || v.amount === undefined || !at) continue;
    const u = typeof v.unit === 'string' && v.unit !== '1' ? v.unit.split('/').pop() : undefined;
    if (unit !== undefined && u !== unit) continue;
    unit = u;
    by.set(at.y, Number(v.amount));
  }
  if (by.size < 3) return undefined;
  return { unit, points: [...by].sort((x, y) => x[0] - y[0]) };
}

// ── Rows and the ladder ─────────────────────────────────────────────────

/** A together item, with where it happened for the hinge. */
type Together = CompareItem & { lonLat?: [number, number] };
type Ctx = { a: CompareSide; b: CompareSide; na: Node; nb: Node; rows: Row[]; mode: CompareMode; alignUnit: 'year' | 'month' };

/** Visits → place rows: one row per place (near places are one), both sides' first, then the most visited. */
export function rowsOf(visits: Visit[]): Row[] {
  const rows: Row[] = [];
  for (const v of [...visits].sort((x, y) => x.t0 - y.t0)) {
    const r = rows.find((x) => x.place === v.place || distanceKm(x, v) <= SAME_ROW_KM);
    if (r) r.visits.push(v);
    else rows.push({ place: v.place, lon: v.lon, lat: v.lat, a: [], b: [], visits: [v] });
  }
  for (const r of rows) {
    for (const side of ['a', 'b'] as const) {
      // Overlapping stays at one place merge into one.
      const ss = r.visits.filter((v) => v.side === side).map((v) => [v.t0, v.t1] as [number, number]).sort((x, y) => x[0] - y[0]);
      const merged: [number, number][] = [];
      for (const s of ss) {
        const last = merged[merged.length - 1];
        if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
        else merged.push([...s]);
      }
      r[side] = merged.map(([x, y]) => [round(x), round(y)]);
    }
  }
  const both = (r: Row) => (r.a.length && r.b.length ? 1 : 0);
  return rows.sort((x, y) => both(y) - both(x) || y.visits.length - x.visits.length);
}
const round = (t: number) => Math.round(t * 100) / 100;

/** Same place, same time: rows where both sides' stays overlap. One item per place. */
function sameBoth(c: Ctx): CompareItem[] {
  const out: (CompareItem & { len: number })[] = [];
  for (const r of c.rows) {
    let lo = Infinity, hi = -Infinity;
    for (const va of r.visits.filter((v) => v.side === 'a')) {
      for (const vb of r.visits.filter((v) => v.side === 'b')) {
        const o = overlap(reach(va), reach(vb));
        if (o) { lo = Math.min(lo, o[0]); hi = Math.max(hi, o[1]); }
      }
    }
    if (lo === Infinity) continue;
    out.push({
      rung: 'sameBoth', title: `Both in ${r.place}`, when: span(lo, hi), where: r.place, t: round(lo), type: 'place', src: [FACTS], len: hi - lo,
      note: c.mode === 'lives' ? 'From where each lived and worked. Not a claim that they met' : 'From when each reached it',
    });
  }
  return out.sort((x, y) => y.len - x.len).slice(0, 5).map(({ len: _, ...x }) => x).sort((x, y) => x.t - y.t);
}

/** Same time, apart: the longest stretches when both were somewhere, in different places. */
function sameTime(c: Ctx): CompareItem[] {
  const va = c.rows.flatMap((r) => r.visits.filter((v) => v.side === 'a' && v.t1 > v.t0).map((v) => ({ ...v, row: r.place })));
  const vb = c.rows.flatMap((r) => r.visits.filter((v) => v.side === 'b' && v.t1 > v.t0).map((v) => ({ ...v, row: r.place })));
  const out: (CompareItem & { len: number })[] = [];
  for (const x of va) {
    for (const y of vb) {
      if (x.row === y.row || distanceKm(x, y) <= NEAR_KM) continue;
      const o = overlap([x.t0, x.t1], [y.t0, y.t1]);
      if (!o || o[1] - o[0] < 1) continue;
      out.push({
        rung: 'sameTime', title: `${c.a.short} in ${x.row}, ${c.b.short} in ${y.row}`, when: span(o[0], o[1]), where: `${x.row} · ${y.row}`,
        t: round(o[0]), type: 'place', src: [FACTS], len: o[1] - o[0],
      });
    }
  }
  const seen = new Set<string>();
  return out.sort((x, y) => y.len - x.len).filter((x) => !seen.has(x.title) && !!seen.add(x.title)).slice(0, 3)
    .map(({ len: _, ...x }) => x).sort((x, y) => x.t - y.t);
}

/** Same place, other times: rows both reached, never at once. */
function samePlace(c: Ctx): CompareItem[] {
  const out: CompareItem[] = [];
  for (const r of c.rows) {
    if (!r.a.length || !r.b.length) continue;
    const met = r.visits.some((x) => x.side === 'a' && r.visits.some((y) => y.side === 'b' && overlap(reach(x), reach(y))));
    if (met) continue;
    const ya = r.a.map(([s, e]) => span(s, e)).slice(0, 2).join(', '), yb = r.b.map(([s, e]) => span(s, e)).slice(0, 2).join(', ');
    out.push({
      rung: 'samePlace', title: r.place, when: c.mode === 'spread' ? `${ya} · ${yb}` : `${c.a.short} ${ya} · ${c.b.short} ${yb}`,
      where: r.place, t: Math.min(r.a[0][0], r.b[0][0]), type: 'place', src: [FACTS],
    });
  }
  return out.slice(0, 8);
}

/** Echoes, read aligned: places both reached at about the same time after their own start. */
function echoes(c: Ctx): CompareItem[] {
  const k = c.alignUnit === 'month' ? 12 : 1;
  const unit = c.alignUnit === 'month' ? 'month' : c.mode === 'lives' ? 'age' : 'year';
  const out: (CompareItem & { gap: number })[] = [];
  for (const r of c.rows) {
    if (!r.a.length || !r.b.length) continue;
    const da = Math.round((r.a[0][0] - c.a.zero) * k), db = Math.round((r.b[0][0] - c.b.zero) * k);
    if (da < 0 || db < 0) continue;
    const word = (n: number) => (unit === 'age' ? `age ${n}` : `${unit} ${n}`);
    out.push({
      rung: 'echo', title: c.mode === 'spread' ? `Reached ${r.place}` : `In ${r.place}`, when: `${cap(word(da))} · ${word(db)}`, where: r.place,
      t: Math.min(r.a[0][0], r.b[0][0]), type: 'place', src: [FACTS], gap: Math.abs(da - db),
    });
  }
  return out.sort((x, y) => x.gap - y.gap).slice(0, 4).map(({ gap: _, ...x }) => x);
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Lead changes, for figures: each crossing is a "same time" item. */
function crossingItems(c: Ctx, s: Series): CompareItem[] {
  const bm = new Map(s.b);
  const out: CompareItem[] = [];
  let prev = 0;
  for (const [t, va] of s.a) {
    const vb = bm.get(t);
    if (vb === undefined) continue;
    const sign = Math.sign(va - vb);
    if (prev !== 0 && sign !== 0 && sign !== prev) {
      const lead = sign > 0 ? c.a : c.b;
      out.push({ rung: 'sameTime', title: `${lead.short} ahead on ${s.measure.toLowerCase()}`, when: fmt(t), where: `${num(sign > 0 ? va : vb)} against ${num(sign > 0 ? vb : va)}`, t, type: 'event', src: [FACTS] });
    }
    if (sign !== 0) prev = sign;
  }
  return out.slice(-5);
}
const num = (v: number) => v.toLocaleString('en-GB', { maximumFractionDigits: 2 });

function hingesOf(c: Ctx, together: Together[], aligned: boolean): CompareHinge[] {
  const out: CompareHinge[] = [];
  for (const r of c.rows) {
    if (out.length >= 2 || !r.a.length || !r.b.length) continue;
    let lo = Infinity, hi = -Infinity;
    for (const x of r.visits) for (const y of r.visits) {
      if (x.side !== 'a' || y.side !== 'b') continue;
      const o = overlap(reach(x), reach(y));
      if (o) { lo = Math.min(lo, o[0]); hi = Math.max(hi, o[1]); }
    }
    if (lo !== Infinity) {
      out.push({ t: round(lo), ...(hi - lo >= 1 ? { t2: round(hi) } : {}), place: r.place, lonLat: [r.lon, r.lat], label: `${r.place} · ${span(lo, hi)}` });
    } else if (aligned && !out.length) {
      out.push({ t: Math.min(r.a[0][0], r.b[0][0]), place: r.place, lonLat: [r.lon, r.lat], label: `${r.place} · ${fmt(r.b[0][0])} and ${fmt(r.a[0][0])}` });
    }
  }
  // A work or happening both are tied to, where it has a place: the strongest hinge.
  const first = together.find((x) => x.lonLat);
  if (first?.lonLat && !out.some((h) => h.lonLat && distanceKm({ lon: h.lonLat[0], lat: h.lonLat[1] }, { lon: first.lonLat![0], lat: first.lonLat![1] }) <= SAME_ROW_KM)) {
    out.unshift({ t: first.t, place: first.where, lonLat: first.lonLat, label: `${first.title} · ${first.when}` });
  }
  return out.slice(0, 3);
}

function verdictOf(c: Ctx, items: CompareItem[], aligned: boolean, s?: Series): string {
  const { a, b } = c;
  const count = (rung: CompareItem['rung']) => items.filter((x) => x.rung === rung);
  if (s) {
    const lead = (t: number) => {
      const va = s.a.find(([y]) => y === t)?.[1], vb = s.b.find(([y]) => y === t)?.[1];
      return va === undefined || vb === undefined ? null : va >= vb ? a.short : b.short;
    };
    const years = s.a.map(([y]) => y).filter((y) => s.b.some(([z]) => z === y));
    const first = years[0], last = years[years.length - 1];
    const changes = count('sameTime').length;
    return `${s.measure}, as reported to Wikidata: ${lead(first)} led in ${fmt(first)}, ${lead(last)} in ${fmt(last)}. ` +
      (changes ? `The lead changed ${changes === 1 ? 'once' : `${changes} times`}.` : 'The lead never changed.');
  }
  const parts: string[] = [];
  const shared = count('shared').length;
  if (shared) parts.push(`Your two searches share ${shared === SHARED_CAP ? `${shared} or more` : shared} ${shared === 1 ? 'entry' : 'entries'}.`);
  const o = overlap(a.span, b.span);
  if (aligned) {
    const gap = Math.round(Math.abs(b.zero - a.zero));
    parts.push(`${gap} years apart, so shown aligned by ${c.mode === 'lives' ? 'age' : 'first record'}.`);
  } else if (o && c.mode === 'lives') {
    parts.push(`Their lives overlap for ${Math.round(o[1] - o[0])} years.`);
  } else if (o) {
    parts.push(`Both under way ${span(o[0], o[1])}.`);
  }
  const tog = count('together');
  if (tog.length) parts.push(`${tog.length} ${tog.length === 1 ? 'work or happening' : 'works and happenings'} tied to both, from ${tog[0].when}.`);
  const met = count('sameBoth');
  if (met.length) parts.push(`In the same place at the same time: ${met.slice(0, 3).map((x) => x.where).join(', ')}.`);
  const places = c.rows.filter((r) => r.a.length && r.b.length).length;
  if (!met.length && places) parts.push(`${places} ${places === 1 ? 'place' : 'places'} reached by both.`);
  if (!tog.length && !met.length && !places) parts.push('Nothing on record ties them together.');
  return parts.join(' ');
}

export type { Visit };
