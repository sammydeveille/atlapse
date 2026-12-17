// The shapes the UI reads, as zod schemas. One definition validates the stubs,
// the server's responses and the OpenAPI document. Words follow ui-spec.md §2.
// Moved here from src/front/src/atlapse/data/contract.ts (which re-exports it).
import { z } from 'zod';

export const EntryType = z.enum(['person', 'event', 'work', 'place', 'idea']);
export type EntryType = z.infer<typeof EntryType>;
export const ENTRY_TYPES: EntryType[] = ['person', 'event', 'work', 'place', 'idea'];

export const SourceId = z.string();
export type SourceId = string;
export type NodeId = string;
export type LinkId = string;

export const Source = z.object({
  id: SourceId,
  label: z.string(),
  short: z.string(),
  description: z.string(),
  url: z.string(),
  licence: z.string(),
});
export type Source = z.infer<typeof Source>;

/** Astronomical years (1 BCE = 0). Never a JS Date. */
export const Time = z.object({
  y: z.number(),
  y2: z.number().optional(),
  m: z.number().optional(),
  precision: z.enum(['day', 'month', 'year', 'decade', 'century']).default('year'),
  approx: z.boolean().optional(),
});
export type Time = z.infer<typeof Time>;

export const Place = z.object({
  lon: z.number(),
  lat: z.number(),
  name: z.string(),
});
export type Place = z.infer<typeof Place>;

/** Light entry: what lists, pins and timeline marks need. */
export const EntryLite = z.object({
  id: z.string(),
  type: EntryType,
  kind: z.string(),
  title: z.string(),
  summary: z.string().optional(),
  time: Time.optional(),
  place: Place.optional(),
  importance: z.number(),
  sources: z.array(SourceId),
  /** A small image (about 330 px wide) from Wikimedia Commons; credit and licence are on the full entry. */
  thumb: z.string().optional(),
});
export type EntryLite = z.infer<typeof EntryLite>;

export const Alternative = z.object({ value: z.string(), sources: z.array(SourceId) });
export type Alternative = z.infer<typeof Alternative>;

/** One fact with its sources. `alternatives` is set only when sources differ. */
export const Fact = z.object({
  label: z.string(),
  value: z.string(),
  sources: z.array(SourceId),
  alternatives: z.array(Alternative).optional(),
  linkTo: z.string().optional(),
  out: z.boolean().optional(),
});
export type Fact = z.infer<typeof Fact>;

export const TextSeg = z.union([
  z.object({ text: z.string(), link: z.string(), to: z.string(), out: z.boolean() }),
  z.object({ text: z.string() }),
]);
export type TextSeg = z.infer<typeof TextSeg>;
export type LinkSeg = { text: string; link: LinkId; to: NodeId; out: boolean };
export const isLinkSeg = (s: TextSeg): s is LinkSeg => 'link' in s;

export const SourceRecord = z.object({
  source: SourceId,
  url: z.string(),
  detail: z.string(),
  fetchedAt: z.string(),
});
export type SourceRecord = z.infer<typeof SourceRecord>;

export const Media = z.object({ url: z.string().optional(), alt: z.string(), credit: z.string(), licence: z.string() });
export type Media = z.infer<typeof Media>;

export const Entry = EntryLite.extend({
  facts: z.array(Fact),
  text: z.array(TextSeg),
  media: Media.optional(),
  records: z.array(SourceRecord),
  topic: z.string(),
});
export type Entry = z.infer<typeof Entry>;

export const Link = z.object({
  id: z.string(),
  from: z.string(),
  to: z.string(),
  kind: z.enum(['prose', 'typed', 'computed']),
  predicate: z.string().optional(),
  label: z.string().optional(),
  sentence: z.string().optional(),
  claim: z.enum(['sourced', 'attributed', 'computed']),
  attributedTo: z.string().optional(),
  sources: z.array(SourceId),
});
export type Link = z.infer<typeof Link>;

export const ConnectionRow = z.object({ link: z.string(), target: EntryLite, out: z.boolean(), sources: z.array(SourceId) });
export type ConnectionRow = z.infer<typeof ConnectionRow>;
export const ConnectionGroup = z.object({ label: z.string(), rows: z.array(ConnectionRow) });
export type ConnectionGroup = z.infer<typeof ConnectionGroup>;

const ByType = z.record(EntryType, z.number()) as unknown as z.ZodType<Partial<Record<EntryType, number>>>;
const Span = z.tuple([z.number(), z.number()]);
const BBox = z.tuple([z.number(), z.number(), z.number(), z.number()]);

export const TopicStats = z.object({
  total: z.number(),
  byType: ByType,
  placedShare: z.number(),
  datedShare: z.number(),
  span: Span.optional(),
  bbox: BBox.optional(),
  sources: z.array(SourceId),
});
export type TopicStats = z.infer<typeof TopicStats>;

export const TopicPage = z.object({
  seed: z.string(),
  title: z.string(),
  line: z.string(),
  lead: z.array(TextSeg),
  /** True totals for the current filter. */
  stats: TopicStats,
  unfilteredTotal: z.number(),
  /** Ranked, filtered. */
  members: z.array(EntryLite),
  /** The topic is still being built: this is what is known so far. Ask again for the rest. */
  pending: z.boolean().optional(),
});
export type TopicPage = z.infer<typeof TopicPage>;

export const PlacedLite = EntryLite.extend({ distanceKm: z.number().optional() });
export type PlacedLite = z.infer<typeof PlacedLite>;

export const Strip = z.object({ items: z.array(PlacedLite), total: z.number(), window: Span.optional(), km: z.number().optional() });
export type Strip = z.infer<typeof Strip>;

export const ExplorePage = z.object({
  title: z.string(),
  kicker: z.string(),
  total: z.number(),
  byType: ByType,
  items: z.array(PlacedLite),
  span: Span.optional(),
  bbox: BBox.optional(),
});
export type ExplorePage = z.infer<typeof ExplorePage>;

export const Hinge = z.object({
  lonLat: z.tuple([z.number(), z.number()]),
  year: z.number(),
  label: z.string(),
  title: z.string(),
  text: z.string(),
  sources: z.array(SourceId),
});
export type Hinge = z.infer<typeof Hinge>;

export const LinkPreview = z.object({ link: Link, target: EntryLite, hinge: Hinge.nullable() });
export type LinkPreview = z.infer<typeof LinkPreview>;

export const Suggestion = z.object({
  kind: z.enum(['topic', 'entry']),
  id: z.string(),
  topic: z.string(),
  type: EntryType,
  title: z.string(),
  meta: z.string(),
});
export type Suggestion = z.infer<typeof Suggestion>;

export const Meaning = z.object({
  title: z.string(),
  type: EntryType,
  meta: z.string(),
  topic: z.string().optional(),
  count: z.number().optional(),
});
export type Meaning = z.infer<typeof Meaning>;

export const Resolution = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('topic'), topic: z.string(), focus: z.string().optional(), also: z.array(Meaning).optional() }),
  z.object({ kind: z.literal('meanings'), term: z.string(), meanings: z.array(Meaning) }),
  z.object({ kind: z.literal('none'), term: z.string(), suggestions: z.array(z.string()) }),
]);
export type Resolution = z.infer<typeof Resolution>;

export const Filter = z.object({
  types: z.array(EntryType).optional(),
  time: Span.optional(),
  near: z.object({ lon: z.number(), lat: z.number(), km: z.number() }).optional(),
});
export type Filter = z.infer<typeof Filter>;

/**
 * The lineage of a topic: its ideas, placed in time, and the sourced links
 * between them, drawn when the reader expands the timeline. `out` marks an
 * idea from another topic that one of them draws on (clicking it crosses).
 */
export const LineageNode = EntryLite.extend({ out: z.boolean() });
export type LineageNode = z.infer<typeof LineageNode>;
/** `from` is the earlier idea. `grew`: one grew out of the other. `drew`: a link that reaches another topic. */
export const LineageLink = z.object({
  id: z.string(),
  from: z.string(),
  to: z.string(),
  kind: z.enum(['grew', 'drew']),
  /** Reads from the earlier idea to the later one: "<from> <label> <to>", e.g. "swing led to bebop". */
  label: z.string(),
  sentence: z.string().optional(),
  sources: z.array(SourceId),
});
export type LineageLink = z.infer<typeof LineageLink>;
export const Lineage = z.object({ nodes: z.array(LineageNode), links: z.array(LineageLink) });
export type Lineage = z.infer<typeof Lineage>;

/**
 * A person's works over time: paintings they made, albums they recorded,
 * books they wrote. `role` names the relation that most of them share, for
 * the heading. `total` counts every dated work Wikidata knows; `items` holds
 * the best known of them (up to a cap), each with its date.
 */
export const Works = z.object({
  role: z.enum(['made', 'performed', 'wrote', 'composed', 'directed']),
  total: z.number(),
  items: z.array(EntryLite),
});
export type Works = z.infer<typeof Works>;

export const HomeTopic = z.object({ topic: z.string() });
export type HomeTopic = z.infer<typeof HomeTopic>;

// ── Comparing two things ───────────────────────────────────────────────
// "Same clock, two threads": one shared time axis, A and B each draw a
// thread on it, and wherever they touch is a hinge (compare-design.md).

/** The overlap ladder, time first. `shared`: entries both searches found (comparing two search terms). */
export const Rung = z.enum(['shared', 'together', 'sameBoth', 'sameTime', 'samePlace', 'echo']);
export type Rung = z.infer<typeof Rung>;
/** What the threads show: lives that move between places, spreads that reach places, or figures. */
export const CompareMode = z.enum(['lives', 'spread', 'figures']);
export type CompareMode = z.infer<typeof CompareMode>;
export const CompareSideId = z.enum(['a', 'b']);
export type CompareSideId = z.infer<typeof CompareSideId>;

const Stay = z.tuple([z.number(), z.number()]);

export const CompareSide = z.object({
  id: z.string(),
  title: z.string(),
  short: z.string(),
  type: EntryType,
  kind: z.string(),
  /** Fractional years: a month is a twelfth. */
  span: Stay,
  /** The time counted as zero in the aligned view (birth, founding, first record). */
  zero: z.number(),
  /** The topic the side opens in, when it can be opened. */
  topic: z.string().optional(),
});
export type CompareSide = z.infer<typeof CompareSide>;

/** One place row in the threads chart: when each side was there (a stay, or an arrival as [t, t]). */
export const ThreadRow = z.object({ place: z.string(), lon: z.number(), lat: z.number(), a: z.array(Stay), b: z.array(Stay) });
export type ThreadRow = z.infer<typeof ThreadRow>;

export const CompareItem = z.object({
  rung: Rung,
  title: z.string(),
  when: z.string(),
  where: z.string().optional(),
  t: z.number(),
  type: EntryType,
  src: z.array(SourceId),
  /** The entry the row opens. */
  entry: z.string().optional(),
  note: z.string().optional(),
});
export type CompareItem = z.infer<typeof CompareItem>;

/** Where the two touch. `t2` ends a stretch in the calendar view. */
export const CompareHinge = z.object({
  t: z.number(),
  t2: z.number().optional(),
  place: z.string().optional(),
  lonLat: z.tuple([z.number(), z.number()]).optional(),
  label: z.string(),
});
export type CompareHinge = z.infer<typeof CompareHinge>;

export const Series = z.object({
  measure: z.string(),
  unit: z.string(),
  note: z.string(),
  a: z.array(Stay),
  b: z.array(Stay),
});
export type Series = z.infer<typeof Series>;
export const SideEvent = z.object({ side: CompareSideId, t: z.number(), title: z.string() });
export type SideEvent = z.infer<typeof SideEvent>;

export const Compare = z.object({
  id: z.string(),
  title: z.string(),
  a: CompareSide,
  b: CompareSide,
  mode: CompareMode,
  verdict: z.string(),
  /** The aligned view's name: "At the same age", "Since first record". None for figures. */
  alignLabel: z.string().optional(),
  /** Aligned units: years (lives) or months (spreads). */
  alignUnit: z.enum(['year', 'month']).optional(),
  /** Open in the aligned view: the calendar overlap is under 10% of the shorter span. */
  startAligned: z.boolean(),
  rows: z.array(ThreadRow),
  hinges: z.array(CompareHinge),
  items: z.array(CompareItem),
  series: Series.optional(),
  events: z.array(SideEvent).optional(),
  sources: z.array(SourceId),
});
export type Compare = z.infer<typeof Compare>;

export const ComparePartner = z.object({ compare: z.string(), title: z.string(), note: z.string() });
export type ComparePartner = z.infer<typeof ComparePartner>;

/** A typed term that names two things ("covid vs plague"): the pair's id, or null. */
export const ComparePair = z.object({ id: z.string().nullable() });
export type ComparePair = z.infer<typeof ComparePair>;
