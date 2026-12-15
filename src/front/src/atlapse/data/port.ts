// The one data interface the UI reads through (frontend-architecture.md §4.1).
// StubData implements it today over hand-written fixtures. HttpData will
// implement it over the API in the back end phase, with no change to screens.
import type {
  ConnectionGroup, Entry, EntryLite, ExplorePage, Filter, Hinge, Lineage, Link, Works, LinkId, NodeId,
  Resolution, Source, SourceId, Strip, Suggestion, TopicPage,
} from './contract';
import type { Compare, ComparePartner } from '../domain/compare';

/** Every call carries the reader's enabled sources (Settings > Sources). */
export type Ctx = { sources: SourceId[]; signal?: AbortSignal };

export type LinkPreview = { link: Link; target: EntryLite; hinge: Hinge | null };

export interface AtLapseData {
  sources(): Promise<Source[]>;
  suggest(q: string, o: Ctx): Promise<Suggestion[]>;
  resolve(q: string, o: Ctx): Promise<Resolution>;
  topic(seed: NodeId, f: Filter, o: Ctx): Promise<TopicPage>;
  /** The topic's ideas in time and the sourced links between them (the expanded timeline). */
  lineage(seed: NodeId, o: Ctx): Promise<Lineage>;
  /** A person's dated works (made, performed, wrote), best known first: the Works view beside the lineage. */
  works(id: NodeId, o: Ctx): Promise<Works>;
  entry(id: NodeId, topic: NodeId | undefined, o: Ctx): Promise<Entry>;
  lite(id: NodeId, o: Ctx): Promise<EntryLite | null>;
  connections(id: NodeId, topic: NodeId | undefined, o: Ctx): Promise<ConnectionGroup[]>;
  near(id: NodeId, o: Ctx): Promise<Strip>;
  sameTime(id: NodeId, o: Ctx): Promise<Strip>;
  explore(f: Filter, o: Ctx): Promise<ExplorePage>;
  link(id: LinkId, topic: NodeId | undefined, o: Ctx): Promise<LinkPreview | null>;
  hinge(id: LinkId, o: Ctx): Promise<Hinge | null>;
  /** Two things side by side: the overlap ladder, threads and hinges (compare-design.md). Null when the pair isn't known. */
  compare(id: string, o: Ctx): Promise<Compare | null>;
  /** A typed term that names two things ("covid vs plague"): the pair's id, or null. */
  comparePair(q: string, o: Ctx): Promise<string | null>;
  /** The things worth comparing an entry with, best overlap first. */
  comparePartners(id: NodeId, o: Ctx): Promise<ComparePartner[]>;
  /** The topic an entry opens in when reached from outside any topic. */
  homeTopic(id: NodeId): Promise<NodeId>;
}
