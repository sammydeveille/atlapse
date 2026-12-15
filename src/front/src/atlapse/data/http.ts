// HttpData: the data port over the AtLapse API (src/back/src/atlapse). URLs
// come from the contract's route table, so the client and the server cannot
// disagree on a path or a query name. Responses are checked against the
// contract's schemas in development.
import { buildPath, filterToQuery, routes, type RouteDef } from '@atlapse/contract';
import type {
  Compare, ComparePartner, ConnectionGroup, Entry, EntryLite, ExplorePage, Filter, Hinge, Lineage, Resolution, Source, Strip, Suggestion, TopicPage, Works,
} from './contract';
import type { AtLapseData, Ctx, LinkPreview } from './port';

export const DEFAULT_API_URL = 'http://localhost:4100';

export class HttpData implements AtLapseData {
  constructor(private base = DEFAULT_API_URL, private check = process.env.NODE_ENV !== 'production') {}

  private async get<T>(d: RouteDef, params: Record<string, string>, query: Record<string, string | undefined>, signal?: AbortSignal, nullOn404 = false): Promise<T> {
    const res = await fetch(this.base + buildPath(d.path, params, query), { signal, headers: { Accept: 'application/json' } });
    if (nullOn404 && res.status === 404) return null as T;
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error ?? `${d.id}: HTTP ${res.status}`);
    }
    const json = (await res.json()) as unknown;
    if (this.check) {
      const r = d.response.safeParse(json);
      if (!r.success) console.warn(`[HttpData] ${d.id} does not match the contract`, r.error.issues.slice(0, 3));
      else return r.data as T;
    }
    return json as T;
  }

  private src = (o: Ctx) => ({ sources: o.sources.join(',') });

  sources(): Promise<Source[]> {
    return this.get(routes.sources, {}, {});
  }
  suggest(q: string, o: Ctx): Promise<Suggestion[]> {
    return this.get(routes.suggest, {}, { q, ...this.src(o) }, o.signal);
  }
  resolve(q: string, o: Ctx): Promise<Resolution> {
    return this.get(routes.resolve, {}, { q, ...this.src(o) }, o.signal);
  }
  topic(seed: string, f: Filter, o: Ctx): Promise<TopicPage> {
    return this.get(routes.topic, { seed }, { ...filterToQuery(f), ...this.src(o) }, o.signal);
  }
  lineage(seed: string, o: Ctx): Promise<Lineage> {
    return this.get(routes.lineage, { seed }, this.src(o), o.signal);
  }
  works(id: string, o: Ctx): Promise<Works> {
    return this.get(routes.works, { id }, this.src(o), o.signal);
  }
  entry(id: string, topic: string | undefined, o: Ctx): Promise<Entry> {
    return this.get(routes.entry, { id }, { topic, ...this.src(o) }, o.signal);
  }
  lite(id: string, o: Ctx): Promise<EntryLite | null> {
    return this.get(routes.lite, { id }, this.src(o), o.signal, true);
  }
  connections(id: string, topic: string | undefined, o: Ctx): Promise<ConnectionGroup[]> {
    return this.get(routes.connections, { id }, { topic, ...this.src(o) }, o.signal);
  }
  near(id: string, o: Ctx): Promise<Strip> {
    return this.get(routes.near, { id }, this.src(o), o.signal);
  }
  sameTime(id: string, o: Ctx): Promise<Strip> {
    return this.get(routes.sameTime, { id }, this.src(o), o.signal);
  }
  explore(f: Filter, o: Ctx): Promise<ExplorePage> {
    return this.get(routes.explore, {}, { ...filterToQuery(f), ...this.src(o) }, o.signal);
  }
  link(id: string, topic: string | undefined, o: Ctx): Promise<LinkPreview | null> {
    return this.get(routes.link, { id }, { topic, ...this.src(o) }, o.signal, true);
  }
  hinge(id: string, o: Ctx): Promise<Hinge | null> {
    return this.get(routes.hinge, { id }, this.src(o), o.signal, true);
  }
  compare(id: string, o: Ctx): Promise<Compare | null> {
    return this.get(routes.compare, { id }, this.src(o), o.signal, true);
  }
  async comparePair(q: string, o: Ctx): Promise<string | null> {
    return (await this.get<{ id: string | null }>(routes.comparePair, {}, { q, ...this.src(o) }, o.signal)).id;
  }
  comparePartners(id: string, o: Ctx): Promise<ComparePartner[]> {
    return this.get(routes.comparePartners, { id }, this.src(o), o.signal);
  }

  async homeTopic(id: string): Promise<string> {
    return (await this.get<{ topic: string }>(routes.homeTopic, { id }, {})).topic;
  }
}
