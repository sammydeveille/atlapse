// Collection rules: the reader's icon and colour for a collection, and the
// overview of what its searches hold together (counts, types, years, places,
// and the entries found in more than one search). Pure: no React, no store.
import type { EntryLite, EntryType } from '../data/contract';
import { timeAnchor } from './time';

/** The colours a collection can take. The hex values for each theme live in atlapse.css. */
export const COLLECTION_COLORS = [
  { id: 'clay', name: 'Clay' },
  { id: 'amber', name: 'Amber' },
  { id: 'olive', name: 'Olive' },
  { id: 'teal', name: 'Teal' },
  { id: 'blue', name: 'Blue' },
  { id: 'indigo', name: 'Indigo' },
  { id: 'plum', name: 'Plum' },
  { id: 'stone', name: 'Stone' },
] as const;
export type CollectionColor = (typeof COLLECTION_COLORS)[number]['id'];

/** The icons a collection can take, drawn by ui/collectionIcons. */
export const COLLECTION_ICONS = [
  { id: 'folder', name: 'Folder' },
  { id: 'star', name: 'Star' },
  { id: 'heart', name: 'Heart' },
  { id: 'bolt', name: 'Bolt' },
  { id: 'gem', name: 'Gem' },
  { id: 'eye', name: 'Eye' },
  { id: 'bulb', name: 'Idea' },
  { id: 'key', name: 'Key' },
  { id: 'palette', name: 'Art' },
  { id: 'brush', name: 'Painting' },
  { id: 'camera', name: 'Photography' },
  { id: 'film', name: 'Film' },
  { id: 'music', name: 'Music' },
  { id: 'mic', name: 'Voice' },
  { id: 'headphones', name: 'Listening' },
  { id: 'book', name: 'Books' },
  { id: 'quill', name: 'Writing' },
  { id: 'scroll', name: 'Document' },
  { id: 'news', name: 'News' },
  { id: 'cap', name: 'Learning' },
  { id: 'landmark', name: 'History' },
  { id: 'crown', name: 'Royalty' },
  { id: 'shield', name: 'Defence' },
  { id: 'sword', name: 'War' },
  { id: 'castle', name: 'Castle' },
  { id: 'temple', name: 'Faith' },
  { id: 'pyramid', name: 'Ancient' },
  { id: 'scale', name: 'Law' },
  { id: 'flag', name: 'Politics' },
  { id: 'people', name: 'People' },
  { id: 'person', name: 'Person' },
  { id: 'coins', name: 'Money' },
  { id: 'chart', name: 'Economy' },
  { id: 'factory', name: 'Industry' },
  { id: 'city', name: 'City' },
  { id: 'home', name: 'Home' },
  { id: 'globe', name: 'World' },
  { id: 'map', name: 'Map' },
  { id: 'pin', name: 'Place' },
  { id: 'compass', name: 'Travel' },
  { id: 'anchor', name: 'Sea' },
  { id: 'ship', name: 'Ships' },
  { id: 'plane', name: 'Flight' },
  { id: 'train', name: 'Rail' },
  { id: 'rocket', name: 'Space' },
  { id: 'planet', name: 'Planets' },
  { id: 'sun', name: 'Sun' },
  { id: 'moon', name: 'Moon' },
  { id: 'atom', name: 'Physics' },
  { id: 'flask', name: 'Science' },
  { id: 'microscope', name: 'Biology' },
  { id: 'dna', name: 'Genetics' },
  { id: 'virus', name: 'Disease' },
  { id: 'medical', name: 'Medicine' },
  { id: 'cpu', name: 'Computing' },
  { id: 'code', name: 'Code' },
  { id: 'leaf', name: 'Nature' },
  { id: 'tree', name: 'Forest' },
  { id: 'flower', name: 'Flowers' },
  { id: 'mountain', name: 'Mountains' },
  { id: 'wave', name: 'Water' },
  { id: 'flame', name: 'Fire' },
  { id: 'bird', name: 'Birds' },
  { id: 'fish', name: 'Fish' },
  { id: 'coffee', name: 'Food' },
  { id: 'trophy', name: 'Sport' },
  { id: 'hourglass', name: 'Time' },
  { id: 'calendar', name: 'Dates' },
] as const;
export type CollectionIcon = (typeof COLLECTION_ICONS)[number]['id'];

export const isCollectionColor = (x: unknown): x is CollectionColor => COLLECTION_COLORS.some((c) => c.id === x);
export const isCollectionIcon = (x: unknown): x is CollectionIcon => COLLECTION_ICONS.some((c) => c.id === x);

/** One search of the collection, with the entries of the topic it is about. */
export type CollectionPart = { search: string; title: string; topic: string; members: EntryLite[] };

/** A dated entry, with the search (and its topic) it was first found in. */
export type CollectionDated = { entry: EntryLite; search: string; topic: string };

export type CollectionSummary = {
  /** Searches with a topic to count (a comparison or a list of meanings has none). */
  counted: number;
  /** Different entries across all of them. */
  total: number;
  byType: Partial<Record<EntryType, number>>;
  /** First and last year of the dated entries. */
  span?: [number, number];
  /** Each search's own years, the outliers left out. */
  spans: { search: string; title: string; span?: [number, number] }[];
  /** The years every search with a span shares, when there are two or more. */
  overlap?: [number, number];
  /** Places, by how many entries are there. */
  places: { name: string; n: number }[];
  placeCount: number;
  /** Entries in more than one search, the most shared first. */
  shared: { entry: EntryLite; in: string[]; topic: string }[];
  dated: CollectionDated[];
};

const yearsOf = (e: EntryLite): [number, number] | null => (e.time ? [e.time.y, e.time.y2 ?? e.time.y] : null);

/** The years most of a search's entries fall in: a few very early or very late entries don't stretch it. */
export function coreSpan(members: EntryLite[]): [number, number] | undefined {
  const ys = members.flatMap((m) => yearsOf(m) ?? []).sort((a, b) => a - b);
  if (!ys.length) return undefined;
  if (ys.length < 12) return [ys[0], ys[ys.length - 1]];
  const at = (p: number) => ys[Math.min(ys.length - 1, Math.max(0, Math.round(p * (ys.length - 1))))];
  return [at(0.05), at(0.95)];
}

export function summarize(parts: CollectionPart[]): CollectionSummary {
  const seen = new Map<string, { entry: EntryLite; in: string[]; topic: string }>();
  for (const p of parts) {
    for (const m of p.members) {
      const had = seen.get(m.id);
      if (!had) seen.set(m.id, { entry: m, in: [p.search], topic: p.topic });
      else if (!had.in.includes(p.search)) had.in.push(p.search);
    }
  }
  const all = [...seen.values()];
  const byType: Partial<Record<EntryType, number>> = {};
  const places = new Map<string, number>();
  let lo = Infinity;
  let hi = -Infinity;
  const dated: CollectionDated[] = [];
  for (const x of all) {
    const e = x.entry;
    byType[e.type] = (byType[e.type] ?? 0) + 1;
    if (e.place?.name) places.set(e.place.name, (places.get(e.place.name) ?? 0) + 1);
    const ys = yearsOf(e);
    if (ys) {
      lo = Math.min(lo, ys[0]);
      hi = Math.max(hi, ys[1]);
      dated.push({ entry: e, search: x.in[0], topic: x.topic });
    }
  }
  const spans = parts.map((p) => ({ search: p.search, title: p.title, span: coreSpan(p.members) }));
  const withSpan = spans.filter((s) => s.span).map((s) => s.span!);
  let overlap: [number, number] | undefined;
  if (withSpan.length >= 2) {
    const a = Math.max(...withSpan.map((s) => s[0]));
    const b = Math.min(...withSpan.map((s) => s[1]));
    if (a <= b) overlap = [a, b];
  }
  const shared = all
    .filter((x) => x.in.length > 1)
    .sort((a, b) => b.in.length - a.in.length || b.entry.importance - a.entry.importance);
  return {
    counted: parts.length,
    total: all.length,
    byType,
    span: dated.length ? [lo, hi] : undefined,
    spans,
    overlap,
    places: [...places.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)),
    placeCount: places.size,
    shared,
    dated,
  };
}

/** The years a timeline shows for a set of dated entries, with a little room either side. */
export function framedYears(dated: CollectionDated[]): [number, number] | null {
  if (!dated.length) return null;
  const ts = dated.map((d) => timeAnchor(d.entry.time!));
  const a = Math.min(...ts);
  const b = Math.max(...ts);
  const span = Math.max(4, b - a);
  return [a - span * 0.06, b + span * 0.06];
}

/** What a collection's page can order its searches by. */
export type SearchOrderKey = { opened: number; added: number; date?: number };

/**
 * Orders a collection's searches. `desc` puts the most recent first (last
 * opened, last added, latest date). Searches with no date go last either way.
 */
export function orderSearches<T>(rows: { row: T; key: SearchOrderKey }[], by: 'opened' | 'added' | 'date', dir: 'asc' | 'desc'): T[] {
  const sign = dir === 'asc' ? 1 : -1;
  return [...rows]
    .sort((a, b) => {
      const x = a.key[by];
      const y = b.key[by];
      if (x === undefined || y === undefined) return x === y ? 0 : x === undefined ? 1 : -1;
      return (x - y) * sign;
    })
    .map((r) => r.row);
}
