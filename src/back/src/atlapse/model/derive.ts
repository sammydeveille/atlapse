// Raw Wikidata entity → model node. Pure: given the entity and a way to look
// up the labels and places it refers to, it always derives the same node, so
// a change here only needs a restart (the model is rebuilt from the raw
// cache), never a fetch.
import type { EntryType, Place, SourceId, Time } from '@atlapse/contract';
import type { WdClaim, WdEntity, WdLabel } from '../raw/wiki';
import { best, coord, description, enwiki, firstTime, itemId, itemIds, label, quantity, sitelinkCount, str, type WdTime } from './wd';
import { formatTime } from './rules';

/** Bump when derive changes shape, so logs show which model a server runs. */
export const MODEL_VERSION = 1;

export type Node = {
  id: string; // Wikidata QID, also the entry id
  title: string;
  enwiki?: string;
  summary?: string;
  type: EntryType;
  kind: string;
  time?: Time;
  place?: Place;
  /** Where the place came from: the entry's own coordinates, or the entity it names. */
  placeFrom?: string;
  importance: number;
  sitelinks: number;
  image?: string;
  sources: SourceId[];
  entity: WdEntity;
  fetchedAt: string;
  /** Built from the query service's few claims (a list row), not the whole entity: opening it fetches the rest. */
  light?: true;
};

export type Lookup = {
  label(qid: string): WdLabel | undefined;
  entity(qid: string): WdEntity | undefined;
};

const HUMAN = 'Q5';

/** Where an entry is, by type: own coordinates first, then the place it names. */
const PLACE_PROPS: Record<EntryType, string[]> = {
  person: ['P19', 'P551', 'P20'],
  work: ['P1071', 'P276', 'P195', 'P131'],
  event: ['P276', 'P131'],
  place: ['P131', 'P276'],
  idea: ['P276'],
};
/** Countries are too coarse for a pin and their entities are huge: never fetched for a place. */
const PLACE_ORDER = ['P1071', 'P19', 'P276', 'P131', 'P195', 'P551', 'P20'];

/** Ids an entity needs before it can be derived: classes and occupations (labels), candidate places (entities). */
export function refsOf(e: WdEntity): { labels: string[]; places: string[] } {
  const labels = [...itemIds(e, 'P31').slice(0, 4), ...itemIds(e, 'P106').slice(0, 2), ...['P276', 'P131'].map((p) => itemId(e, p)).filter((x): x is string => !!x)];
  const places = coord(e) ? [] : PLACE_ORDER.map((p) => itemId(e, p)).filter((x): x is string => !!x).slice(0, 2);
  return { labels, places };
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const IDEA_RE = /\b(movement|genre|style|ideology|religion|denomination|philosophy|theory|concept|technique|period|era|age|currency|discipline|language|school of|field of study|academic discipline|doctrine|tradition|culture|idea)\b/;
const EVENT_RE = /\b(battle|war|revolution|revolt|uprising|rebellion|insurrection|treaty|declaration|election|exhibition|exposition|fair|festival|earthquake|eruption|fire|flood|coup|siege|massacre|conference|congress|concert|expedition|mission|flyby|landing|protest|independence|ceremony|execution|assassination|riot|event|occurrence|campaign|invasion|occupation|crisis|reform|inauguration|coronation|wedding|transit|discovery|spaceflight|space probe|disaster|pandemic|epidemic|strike|movement of)\b/;
const WORK_RE = /\b(painting|print|woodblock|song|single|album|film|book|novel|pamphlet|poem|essay|sculpture|statue|series|opera|symphony|composition|musical work|written work|literary work|work of art|artwork|manuscript|letter|anthem|play|monument|memorial|tower|bridge|palace|cathedral|church|fortress|castle|building|structure|arch|mausoleum|amphitheatre|amphitheater)\b/;
const PLACE_RE = /\b(planet|city|town|village|commune|municipality|country|state|island|mountain|volcano|river|lake|sea|ocean|crater|basin|planitia|region|province|county|district|museum|studio|school|university|street|square|park|neighbourhood|neighborhood|quarter|capital|port|colony|archaeological site|ancient city|human settlement|territory|kingdom|empire|republic|asylum|hospital|cabaret|café|cafe|theatre|theater)\b/;

/** Whether a class label names an idea (a genre, a movement, a theory), rather than falling back to one. */
export const namesAnIdea = (kind: string) => IDEA_RE.test(kind.toLowerCase());

function classify(e: WdEntity, classLabels: string[]): EntryType {
  if (itemIds(e, 'P31').includes(HUMAN)) return 'person';
  if (best(e, 'P170').length || best(e, 'P50').length || best(e, 'P86').length || best(e, 'P175').length) return 'work';
  const first = (classLabels[0] ?? '').toLowerCase();
  for (const [re, t] of [[IDEA_RE, 'idea'], [WORK_RE, 'work'], [EVENT_RE, 'event'], [PLACE_RE, 'place']] as const) if (re.test(first)) return t;
  const ls = classLabels.join(' | ').toLowerCase();
  if (WORK_RE.test(ls)) return 'work';
  if (EVENT_RE.test(ls)) return 'event';
  if (PLACE_RE.test(ls)) return 'place';
  if (best(e, 'P585').length || (best(e, 'P580').length && best(e, 'P582').length && !coord(e))) return 'event';
  if (coord(e)) return 'place';
  return 'idea';
}

/** Before this, dates are geology or astronomy, not history: left off the timeline. */
const DEEP_TIME = -100_000;

function toTime(a: WdTime | undefined, b?: WdTime): Time | undefined {
  if (a && a.y < DEEP_TIME) a = undefined;
  if (b && b.y < DEEP_TIME) b = undefined;
  if (!a && !b) return undefined;
  if (!a) a = b, b = undefined;
  const t: Time = { y: a!.y, precision: a!.precision };
  if (b && b.y !== a!.y) {
    t.y2 = b.y;
    t.precision = a!.precision === 'decade' || a!.precision === 'century' ? a!.precision : 'year';
  } else if (a!.m && (a!.precision === 'month' || a!.precision === 'day')) {
    t.m = a!.m;
  }
  if (a!.approx || b?.approx) t.approx = true;
  return t;
}

function timeOf(e: WdEntity, type: EntryType): Time | undefined {
  switch (type) {
    case 'person':
      return toTime(firstTime(e, 'P569'), firstTime(e, 'P570'));
    case 'event':
      return toTime(firstTime(e, 'P585', 'P580', 'P571', 'P1619'), firstTime(e, 'P582', 'P576'));
    case 'work':
      return toTime(firstTime(e, 'P571', 'P577', 'P1191', 'P1619', 'P580'), firstTime(e, 'P582'));
    case 'place':
      return toTime(firstTime(e, 'P571', 'P1619', 'P580'), firstTime(e, 'P576', 'P582'));
    case 'idea':
      return toTime(firstTime(e, 'P580', 'P571', 'P585', 'P577'), firstTime(e, 'P582', 'P576'));
  }
}

function placeOf(e: WdEntity, type: EntryType, title: string, look: Lookup): { place?: Place; placeFrom?: string } {
  const own = coord(e);
  if (own) {
    const named = type === 'place' ? title : (itemId(e, 'P131') && look.label(itemId(e, 'P131')!)?.label) || (itemId(e, 'P276') && look.label(itemId(e, 'P276')!)?.label) || title;
    return { place: { ...own, name: named }, placeFrom: e.id };
  }
  for (const pid of PLACE_PROPS[type]) {
    const ref = itemId(e, pid);
    const pe = ref ? look.entity(ref) : undefined;
    const c = pe && coord(pe);
    if (c) return { place: { ...c, name: label(pe!) ?? title }, placeFrom: ref };
  }
  return {};
}

/** 0..1 from how many Wikipedias have an article (about 300 at most). */
export const importanceOf = (sitelinks: number) => Math.round(Math.min(1, Math.max(0.05, Math.log10(sitelinks + 1) / Math.log10(300))) * 100) / 100;

/** The title an entry is shown by: the article title without its "(disambiguation)", else the label. */
export function titleOf(e: WdEntity): string {
  const t = enwiki(e);
  if (t) return t.replace(/\s+\([^)]*\)$/, '');
  return label(e) ?? e.id;
}

export function derive(e: WdEntity, look: Lookup, fetchedAt: string): Node {
  const title = titleOf(e);
  const classLabels = itemIds(e, 'P31').map((q) => look.label(q)?.label).filter((x): x is string => !!x);
  const type = classify(e, classLabels);
  const occupation = itemIds(e, 'P106').map((q) => look.label(q)?.label).find(Boolean);
  const kind = cap((type === 'person' ? occupation : classLabels[0]) ?? type);
  const time = timeOf(e, type);
  const { place, placeFrom } = placeOf(e, type, title, look);
  const sl = sitelinkCount(e);
  const image = str(e, 'P18');
  const sources: SourceId[] = [...(enwiki(e) ? ['wikipedia'] : []), 'wikidata', ...(image ? ['commons'] : [])];
  const summary = description(e);
  return {
    id: e.id, title, enwiki: enwiki(e), summary: summary ? cap(summary) : undefined, type, kind,
    time, place, placeFrom, importance: importanceOf(sl), sitelinks: sl, image, sources, entity: slim(e), fetchedAt,
    ...(e.light ? { light: true as const } : {}),
  };
}

// ── Typed links and facts ────────────────────────────────────────────

/** Wikidata properties shown as Connections: label from the entry, label from the target. */
export const PREDICATES: Record<string, [string, string]> = {
  P170: ['Created by', 'Created'],
  P50: ['Written by', 'Wrote'],
  P86: ['Composed by', 'Composed'],
  P175: ['Performed by', 'Performed'],
  P361: ['Part of', 'Includes'],
  P179: ['Part of the series', 'Includes'],
  P463: ['Member of', 'Members'],
  P1344: ['Took part', 'Participants'],
  P710: ['Participants', 'Took part'],
  P138: ['Named after', 'Gave its name to'],
  P135: ['Movement', 'Associated with'],
  P3373: ['Sibling', 'Sibling'],
  P22: ['Father', 'Child'],
  P25: ['Mother', 'Child'],
  P26: ['Spouse', 'Spouse'],
  P737: ['Influenced by', 'Influenced'],
  P941: ['Inspired by', 'Inspired'],
  P1066: ['Student of', 'Students'],
  P800: ['Notable work', 'Notable work of'],
  P195: ['Held by', 'Holds'],
  P1071: ['Made in', 'Made here'],
  P19: ['Born in', 'Birthplace of'],
  P20: ['Died in', 'Died here'],
  P276: ['Location', 'Location of'],
  P793: ['Significant event', 'Significant event of'],
  P828: ['Caused by', 'Led to'],
  P1542: ['Led to', 'Caused by'],
  P155: ['Follows', 'Followed by'],
  P156: ['Followed by', 'Follows'],
  P921: ['About', 'Subject of'],
  P180: ['Depicts', 'Depicted in'],
  P108: ['Worked for', 'Employed'],
  P69: ['Studied at', 'Alumni'],
  P39: ['Position held', 'Held by'],
  P607: ['Fought in', 'Combatants'],
  P1441: ['Appears in', 'Characters'],
};

export type TypedEdge = { pid: string; from: string; to: string };

export function typedEdges(e: WdEntity): TypedEdge[] {
  const out: TypedEdge[] = [];
  for (const pid of Object.keys(PREDICATES)) for (const to of itemIds(e, pid).slice(0, 12)) if (to !== e.id) out.push({ pid, from: e.id, to });
  return out;
}

/** Fact rows by type: [label, property]. Item values become links when the target is an entry. */
const FACTS: Record<EntryType, [string, string][]> = {
  person: [['Born', 'P569'], ['Born in', 'P19'], ['Died', 'P570'], ['Died in', 'P20'], ['Occupation', 'P106'], ['Movement', 'P135'], ['Citizenship', 'P27']],
  work: [['Created by', 'P170'], ['Written by', 'P50'], ['Created', 'P571'], ['Published', 'P577'], ['Medium', 'P186'], ['Genre', 'P136'], ['Held by', 'P195'], ['Location', 'P276']],
  event: [['Date', 'P585'], ['Began', 'P580'], ['Ended', 'P582'], ['Location', 'P276'], ['Country', 'P17'], ['Part of', 'P361']],
  place: [['Country', 'P17'], ['Located in', 'P131'], ['Founded', 'P571'], ['Population', 'P1082']],
  idea: [['Began', 'P580'], ['Ended', 'P582'], ['Founded by', 'P112'], ['Part of', 'P361']],
};

/** Ids a node's facts need labels for. */
export function factRefs(n: Node): string[] {
  return FACTS[n.type].flatMap(([, pid]) => itemIds(n.entity, pid).slice(0, 3));
}

const UNITS: Record<string, string> = { Q174728: 'cm', Q11573: 'm', Q174789: 'mm', Q218593: 'in' };

export type RawFact = { label: string; value: string; linkTo?: string };

export function factsOf(n: Node, look: Lookup): RawFact[] {
  const out: RawFact[] = [];
  for (const [lbl, pid] of FACTS[n.type]) {
    const cs = best(n.entity, pid);
    if (!cs.length) continue;
    const v0 = cs[0].mainsnak.datavalue;
    if (v0?.type === 'time') {
      const t = firstTime(n.entity, pid);
      if (t) out.push({ label: lbl, value: (t.d && t.m ? `${t.d} ` : '') + formatTime({ y: t.y, m: t.m, precision: t.precision, approx: t.approx }) });
    } else if (v0?.type === 'wikibase-entityid') {
      const ids = itemIds(n.entity, pid).slice(0, 3);
      const names = ids.map((q) => look.label(q)?.label).filter((x): x is string => !!x);
      if (names.length) out.push({ label: lbl, value: names.map(cap).join(', '), ...(ids.length === 1 ? { linkTo: ids[0] } : {}) });
    } else if (v0?.type === 'quantity') {
      const q = quantity(n.entity, pid);
      if (q) out.push({ label: lbl, value: q.amount.toLocaleString('en-GB') });
    }
  }
  const h = quantity(n.entity, 'P2048'), w = quantity(n.entity, 'P2049');
  if (h && w) out.push({ label: 'Size', value: `${h.amount} × ${w.amount} ${UNITS[h.unit ?? ''] ?? ''}`.trim() });
  return out;
}

/** Claims the model reads after derivation (facts, connections). */
const KEEP = new Set(['P31', 'P106', 'P18', 'P625', 'P2048', 'P2049', ...Object.keys(PREDICATES), ...Object.values(FACTS).flat().map(([, p]) => p)]);

/**
 * The entity as the model keeps it in memory: the claims it reads, without
 * references, and only the English sitelink. Whole entities stay in the raw
 * cache; holding them all in memory ran the API out of heap.
 */
export function slim(e: WdEntity): WdEntity {
  const claims: Record<string, WdClaim[]> = {};
  for (const [pid, cs] of Object.entries(e.claims ?? {})) {
    if (!KEEP.has(pid)) continue;
    claims[pid] = cs.filter((c) => c.rank !== 'deprecated').slice(0, 12).map((c) => ({
      rank: c.rank, mainsnak: c.mainsnak, ...(c.qualifiers?.P1480 ? { qualifiers: { P1480: c.qualifiers.P1480 } } : {}),
    }));
  }
  const en = e.sitelinks?.enwiki;
  return { id: e.id, labels: e.labels, descriptions: e.descriptions, claims, ...(en ? { sitelinks: { enwiki: en } } : {}) };
}

/** A place an entry points to, as kept in memory: its name and coordinates. */
export function slimPlace(e: WdEntity): WdEntity {
  return { id: e.id, labels: e.labels, claims: e.claims?.P625 ? { P625: e.claims.P625.slice(0, 1).map((c) => ({ rank: c.rank, mainsnak: c.mainsnak })) } : {} };
}
