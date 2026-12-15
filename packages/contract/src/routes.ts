// The route table: one row per read the data port needs. The server registers
// from it, the front end's HttpData builds URLs from it, and the OpenAPI
// document is generated from it. Query values travel as strings, so the query
// schemas coerce; lists are comma-separated.
import { z } from 'zod';
import {
  Compare, ComparePair, ComparePartner, ConnectionGroup, Entry, EntryLite, EntryType, ExplorePage, Filter, Hinge, HomeTopic, Lineage, Works, LinkPreview,
  Resolution, Source, Strip, Suggestion, TopicPage,
} from './schemas';

export const API_PREFIX = '/v1';

const csv = z
  .string()
  .optional()
  .transform((s) => (s ? s.split(',').map((x) => x.trim()).filter(Boolean) : undefined));

/** The reader's enabled sources (Settings > Sources). Absent means all. */
const sourcesQ = { sources: csv.describe('Enabled source ids, comma-separated. Absent means all.') };

const filterQ = {
  types: csv.pipe(z.array(EntryType).optional()).describe('Entry types, comma-separated'),
  from: z.coerce.number().optional().describe('Start year (astronomical)'),
  to: z.coerce.number().optional().describe('End year (astronomical)'),
  lon: z.coerce.number().optional(),
  lat: z.coerce.number().optional(),
  km: z.coerce.number().optional(),
};

const topicQ = { topic: z.string().optional().describe('The topic the entry is read in') };

export type RouteDef = {
  id: string;
  method: 'GET';
  /** Fastify-style path, `:name` for params. */
  path: string;
  summary: string;
  params?: z.AnyZodObject;
  query?: z.AnyZodObject;
  response: z.ZodTypeAny;
};

const r = <T extends RouteDef>(d: T) => d;

export const routes = {
  sources: r({ id: 'sources', method: 'GET', path: '/sources', summary: 'Source registry', response: z.array(Source) }),
  suggest: r({
    id: 'suggest', method: 'GET', path: '/suggest', summary: 'Up to 8 suggestions while typing',
    query: z.object({ q: z.string(), ...sourcesQ }), response: z.array(Suggestion),
  }),
  resolve: r({
    id: 'resolve', method: 'GET', path: '/resolve', summary: 'Resolve a search to a topic, a list of meanings, or nothing',
    query: z.object({ q: z.string(), ...sourcesQ }), response: Resolution,
  }),
  topic: r({
    id: 'topic', method: 'GET', path: '/topics/:seed', summary: 'A topic: lead, true totals, ranked members',
    params: z.object({ seed: z.string() }), query: z.object({ ...filterQ, ...sourcesQ }), response: TopicPage,
  }),
  lineage: r({
    id: 'lineage', method: 'GET', path: '/topics/:seed/lineage', summary: 'The topic\'s ideas in time and the sourced links between them',
    params: z.object({ seed: z.string() }), query: z.object({ ...sourcesQ }), response: Lineage,
  }),
  works: r({
    id: 'works', method: 'GET', path: '/entries/:id/works', summary: 'A person\'s dated works (made, performed, wrote), best known first',
    params: z.object({ id: z.string() }), query: z.object({ ...sourcesQ }), response: Works,
  }),
  entry: r({
    id: 'entry', method: 'GET', path: '/entries/:id', summary: 'A full entry with facts, text, media and source records',
    params: z.object({ id: z.string() }), query: z.object({ ...topicQ, ...sourcesQ }), response: Entry,
  }),
  lite: r({
    id: 'lite', method: 'GET', path: '/entries/:id/lite', summary: 'A light entry, or null',
    params: z.object({ id: z.string() }), query: z.object({ ...sourcesQ }), response: EntryLite.nullable(),
  }),
  connections: r({
    id: 'connections', method: 'GET', path: '/entries/:id/connections', summary: 'Links grouped by relation',
    params: z.object({ id: z.string() }), query: z.object({ ...topicQ, ...sourcesQ }), response: z.array(ConnectionGroup),
  }),
  near: r({
    id: 'near', method: 'GET', path: '/entries/:id/near', summary: 'Here, at other times',
    params: z.object({ id: z.string() }), query: z.object({ ...sourcesQ }), response: Strip,
  }),
  sameTime: r({
    id: 'sameTime', method: 'GET', path: '/entries/:id/same-time', summary: 'Elsewhere, at the same time',
    params: z.object({ id: z.string() }), query: z.object({ ...sourcesQ }), response: Strip,
  }),
  homeTopic: r({
    id: 'homeTopic', method: 'GET', path: '/entries/:id/home-topic', summary: 'The topic an entry opens in from outside any topic',
    params: z.object({ id: z.string() }), response: HomeTopic,
  }),
  explore: r({
    id: 'explore', method: 'GET', path: '/explore', summary: 'Entries for a point and/or a time range',
    query: z.object({ ...filterQ, ...sourcesQ }), response: ExplorePage,
  }),
  link: r({
    id: 'link', method: 'GET', path: '/links/:id', summary: 'A link with its target and, when it leaves the topic, the hinge',
    params: z.object({ id: z.string() }), query: z.object({ ...topicQ, ...sourcesQ }), response: LinkPreview.nullable(),
  }),
  hinge: r({
    id: 'hinge', method: 'GET', path: '/links/:id/hinge', summary: 'The entry two topics share across a link, or null',
    params: z.object({ id: z.string() }), query: z.object({ ...sourcesQ }), response: Hinge.nullable(),
  }),
  compare: r({
    id: 'compare', method: 'GET', path: '/compare/:id', summary: 'Two things on one clock: the overlap ladder, threads and hinges. The id is "<A>~<B>". Null when either is unknown',
    params: z.object({ id: z.string() }), query: z.object({ ...sourcesQ }), response: Compare.nullable(),
  }),
  comparePair: r({
    id: 'comparePair', method: 'GET', path: '/compare-pair', summary: 'A typed term that names two things ("covid vs plague"): the pair id, or null',
    query: z.object({ q: z.string(), ...sourcesQ }), response: ComparePair,
  }),
  comparePartners: r({
    id: 'comparePartners', method: 'GET', path: '/entries/:id/compare-partners', summary: 'Things worth comparing an entry with, best overlap first',
    params: z.object({ id: z.string() }), query: z.object({ ...sourcesQ }), response: z.array(ComparePartner),
  }),
} as const satisfies Record<string, RouteDef>;

export type RouteId = keyof typeof routes;

/** Filter <-> query string, used by both sides so they cannot drift. */
export function filterToQuery(f: Filter): Record<string, string> {
  const q: Record<string, string> = {};
  if (f.types?.length) q.types = f.types.join(',');
  if (f.time) { q.from = String(f.time[0]); q.to = String(f.time[1]); }
  if (f.near) { q.lon = String(f.near.lon); q.lat = String(f.near.lat); q.km = String(f.near.km); }
  return q;
}

export function queryToFilter(q: { types?: EntryType[]; from?: number; to?: number; lon?: number; lat?: number; km?: number }): Filter {
  const f: Filter = {};
  if (q.types?.length) f.types = q.types;
  if (q.from !== undefined && q.to !== undefined) f.time = [q.from, q.to];
  if (q.lon !== undefined && q.lat !== undefined && q.km !== undefined) f.near = { lon: q.lon, lat: q.lat, km: q.km };
  return f;
}

/** Fills `:name` params and appends the query. */
export function buildPath(path: string, params: Record<string, string> = {}, query: Record<string, string | undefined> = {}): string {
  const p = path.replace(/:(\w+)/g, (_, k: string) => encodeURIComponent(params[k] ?? ''));
  const qs = Object.entries(query).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(v!)}`).join('&');
  return `${API_PREFIX}${p}${qs ? `?${qs}` : ''}`;
}
