// The shapes the UI reads. Written as zod schemas so the same definitions can
// validate stubs now and API responses later (they move to packages/contract
// when the back end phase starts). Words follow ui-spec.md §2.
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
  z.object({ text: z.string() }),
  z.object({ text: z.string(), link: z.string(), to: z.string(), out: z.boolean() }),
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

export type ConnectionRow = { link: LinkId; target: EntryLite; out: boolean; sources: SourceId[] };
export type ConnectionGroup = { label: string; rows: ConnectionRow[] };

export type TopicStats = {
  total: number;
  byType: Partial<Record<EntryType, number>>;
  placedShare: number;
  datedShare: number;
  span?: [number, number];
  bbox?: [number, number, number, number];
  sources: SourceId[];
};

export type TopicPage = {
  seed: NodeId;
  title: string;
  line: string;
  lead: TextSeg[];
  stats: TopicStats; // true totals for the current filter
  unfilteredTotal: number;
  members: EntryLite[]; // ranked, filtered
};

export type Strip = { items: (EntryLite & { distanceKm?: number })[]; total: number; window?: [number, number]; km?: number };

export type ExplorePage = {
  title: string;
  kicker: string;
  total: number;
  byType: Partial<Record<EntryType, number>>;
  items: (EntryLite & { distanceKm?: number })[];
  span?: [number, number];
  bbox?: [number, number, number, number];
};

export type Hinge = { lonLat: [number, number]; year: number; label: string; title: string; text: string; sources: SourceId[] };

export type Suggestion = { kind: 'topic' | 'entry'; id: NodeId; topic: NodeId; type: EntryType; title: string; meta: string };

export type Meaning = { title: string; type: EntryType; meta: string; topic?: NodeId; count?: number };

export type Resolution =
  | { kind: 'topic'; topic: NodeId; focus?: NodeId; also?: Meaning[] }
  | { kind: 'meanings'; term: string; meanings: Meaning[] }
  | { kind: 'none'; term: string; suggestions: string[] };

export type Filter = {
  types?: EntryType[];
  time?: [number, number];
  near?: { lon: number; lat: number; km: number };
};
