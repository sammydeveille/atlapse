// The HTTP layer: one Fastify route per row of the contract's route table.
// Query and params are parsed with the contract's zod schemas; responses are
// checked against them in development.
import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import { API_PREFIX, queryToFilter, routes, type RouteDef, type RouteId } from '@atlapse/contract';
import type { Service } from '../service';
import type { RawStore } from '../raw/store';
import { openApiDocument } from './openapi';
import { stats } from '../raw/http';
import { WARM_HEADER } from './warm';

type Handler = (p: Record<string, string>, q: any) => Promise<unknown>;

export function handlers(s: Service): Record<RouteId, Handler> {
  return {
    sources: () => s.sources(),
    suggest: (_, q) => s.suggest(q.q, q),
    resolve: (_, q) => s.resolve(q.q, q),
    topic: (p, q) => s.topic(p.seed, queryToFilter(q), q),
    lineage: (p, q) => s.lineage(p.seed, q),
    works: (p, q) => s.works(p.id, q),
    entry: (p, q) => s.entry(p.id, q.topic, q),
    lite: (p, q) => s.lite(p.id, q),
    connections: (p, q) => s.connections(p.id, q.topic, q),
    near: (p, q) => s.near(p.id, q),
    sameTime: (p, q) => s.sameTime(p.id, q),
    homeTopic: async (p) => ({ topic: await s.homeTopic(p.id) }),
    explore: (_, q) => s.explore(queryToFilter(q), q),
    link: (p, q) => s.link(p.id, q.topic, q),
    hinge: (p, q) => s.hinge(p.id, q),
    compare: (p, q) => s.compare(p.id, q),
    comparePair: (_, q) => s.comparePair(q.q),
    comparePartners: (p, q) => s.comparePartners(p.id, q),
  };
}

/**
 * Computed responses, kept in Redis under the code's hash: going back to an
 * earlier search answers from here, even after a restart, and any change to
 * the code (so to the model) starts a fresh set.
 */
export type ResponseCache = { store: RawStore; version: string; ttl: number };

/** Readers' requests in flight (read-ahead requests, marked with WARM_HEADER, are not counted). */
export const activity = { readers: 0 };

export async function buildApp(s: Service, o: { corsOrigin: string[]; checkResponses?: boolean; info?: () => unknown; logger?: boolean; cache?: ResponseCache }): Promise<FastifyInstance> {
  const app = Fastify({ logger: o.logger ?? false });
  await app.register(cors, { origin: o.corsOrigin });
  const h = handlers(s);
  const reader = (req: { headers: Record<string, unknown>; url: string }) => !req.headers[WARM_HEADER] && req.url.startsWith(API_PREFIX);
  const counted = new WeakSet<object>();
  const release = async (req: { headers: Record<string, unknown>; url: string; raw: object }) => {
    if (counted.delete(req.raw)) activity.readers = Math.max(0, activity.readers - 1);
  };
  app.addHook('onRequest', async (req) => { if (reader(req)) { counted.add(req.raw); activity.readers++; } });
  app.addHook('onResponse', release);
  app.addHook('onRequestAbort', release);
  const inFlight = new Map<string, Promise<unknown>>();

  for (const [id, d] of Object.entries(routes) as [RouteId, RouteDef][]) {
    app.get(API_PREFIX + d.path, async (req, reply) => {
      const params = d.params ? d.params.safeParse(req.params) : { success: true as const, data: {} };
      const query = d.query ? d.query.safeParse(req.query) : { success: true as const, data: {} };
      if (!params.success || !query.success) {
        return reply.code(400).send({ error: 'Bad request', issues: [...(params.success ? [] : params.error.issues), ...(query.success ? [] : query.error.issues)] });
      }
      const key = o.cache ? `${o.cache.version}:${req.url}` : '';
      const hit = o.cache ? await o.cache.store.get<unknown>(key).catch(() => null) : null;
      if (hit) {
        reply.header('Cache-Control', 'public, max-age=60').header('X-AtLapse-Cache', 'hit');
        return hit.body ?? null;
      }
      // Two readers (or the panel and a prefetch) asking at once share one computation.
      const flightKey = key || `${id}:${req.url}`;
      let job = inFlight.get(flightKey);
      if (!job) {
        job = h[id](params.data as Record<string, string>, query.data).finally(() => inFlight.delete(flightKey));
        inFlight.set(flightKey, job);
      }
      const out = await job;
      // A partial answer (a topic still being built) is never cached, here or in the browser.
      const pending = !!(out && typeof out === 'object' && (out as { pending?: boolean }).pending);
      if (o.cache && !pending) void o.cache.store.set(key, { url: req.url, fetchedAt: new Date().toISOString(), body: out ?? null }, o.cache.ttl).catch(() => {});
      if (o.checkResponses) {
        const chk = d.response.safeParse(out);
        if (!chk.success) req.log.warn({ route: id, issues: chk.error.issues.slice(0, 5) }, 'response does not match the contract');
      }
      // Wikipedia changes slowly and the raw cache holds for days: let browsers keep reads briefly.
      reply.header('Cache-Control', pending ? 'no-store' : 'public, max-age=60');
      return out ?? null;
    });
  }

  app.get('/openapi.json', async () => openApiDocument());
  app.get('/health', async () => ({ ok: true, upstream: stats, ...(o.info ? (o.info() as object) : {}) }));

  app.setErrorHandler((err: Error & { statusCode?: number }, req, reply) => {
    const code = err.statusCode && err.statusCode < 500 ? err.statusCode : 502;
    if (code >= 500) req.log.error(err);
    reply.code(code).send({ error: err.message });
  });
  return app;
}
