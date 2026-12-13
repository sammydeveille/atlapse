// AtLapse API entry point: npm run atlapse:dev (or atlapse:start).
// Opens the raw cache, builds the in-memory model for the demo topics in the
// background, and serves the contract's routes.
import { config } from './config';
import { openStore, PgStore, type RawStore } from './raw/store';
import { openDb, type Db } from './db/pg';
import { PgModelStore } from './db/model';
import { Raw } from './raw/wiki';
import { Corpus } from './model/corpus';
import { MODEL_VERSION } from './model/derive';
import { Service } from './service';
import { activity, buildApp } from './api/app';
import { Warmer, WARM_HEADER } from './api/warm';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

/**
 * A hash of the code under `roots`. Over the server and the contract it is
 * the response cache's version; over the model and the raw readers it is the
 * derived model's version, so derived rows rebuild when the derivation changes.
 */
function codeVersion(roots = [here, path.resolve(here, '../../../../packages/contract/src')]): string {
  const h = createHash('sha1');
  const walk = (d: string) => {
    for (const f of readdirSync(d).sort()) {
      const p = path.join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.ts$/.test(f) && !/\.test\.ts$/.test(f)) h.update(readFileSync(p));
    }
  };
  for (const r of roots) try { walk(r); } catch { /* contract not beside us */ }
  return h.digest('hex').slice(0, 12);
}

/** Members of a newly complete topic read ahead, most relevant first. */
const READ_AHEAD = 8;

async function openDatabase(): Promise<Db | null> {
  if (!config.databaseUrl) return null;
  const tries = config.databaseRequired ? 10 : 1;
  for (let i = 1; ; i++) {
    try {
      return await openDb(config.databaseUrl);
    } catch (e) {
      if (i >= tries) { console.warn(`Database unavailable (${(e as Error).message}): raw cache in ${config.rawStore}, model in memory only`); return null; }
      await new Promise((r) => setTimeout(r, 1000 * i)); // the database container may still be starting
    }
  }
}

async function main() {
  const db = await openDatabase();
  const fallback = () => openStore(config.rawStore, { redisUrl: config.redisUrl, fileDir: config.fileStoreDir }).catch(async (e: Error) => {
    console.warn(`Raw cache: ${config.rawStore} unavailable (${e.message}); using files in ${config.fileStoreDir}`);
    return openStore('file', { redisUrl: config.redisUrl, fileDir: config.fileStoreDir });
  });
  const store: RawStore = db ? new PgStore(db) : await fallback();
  // API responses stay in Redis: small, hot, and fine to lose.
  const responses = await openStore(config.rawStore, { redisUrl: config.redisUrl, fileDir: config.fileStoreDir, prefix: 'atlapse:resp:' })
    .catch(() => openStore('memory', { redisUrl: '', fileDir: '' }));
  const version = codeVersion();
  const modelVersion = codeVersion([path.join(here, 'model'), path.join(here, 'raw')]);
  const raw = new Raw(store, { userAgent: config.userAgent, token: config.accessToken, ttl: config.ttl });
  const corpus = new Corpus(raw, { topicLinkCap: config.topicLinkCap, store: db ? new PgModelStore(db) : undefined, version: modelVersion });
  let warmer: Warmer | undefined;
  // Once a topic is complete, read ahead what its reader is likely to open next.
  const onTopic = (seed: string, ranked: string[]) => warmer?.add([
    `/v1/entries/${seed}?topic=${seed}`,
    ...ranked.filter((id) => id !== seed).slice(0, READ_AHEAD).flatMap((id) => [`/v1/entries/${id}?topic=${seed}`, `/v1/entries/${id}/near`, `/v1/entries/${id}/same-time`]),
    `/v1/entries/${seed}/near`, `/v1/entries/${seed}/same-time`, `/v1/entries/${seed}/connections?topic=${seed}`,
  ]);
  const service = new Service(corpus, { warm: config.warm, onTopic });

  let warm: 'warming' | 'ready' | string = 'warming';
  const app = await buildApp(service, {
    corsOrigin: config.corsOrigin,
    checkResponses: process.env.NODE_ENV !== 'production',
    logger: true,
    cache: { store: responses, version, ttl: config.responseTtl },
    info: () => ({ readAhead: warmer ? { queued: warmer.pending, done: warmer.done, readers: activity.readers } : null, identified: !!config.accessToken, store: store.kind, responses: responses.kind, model: MODEL_VERSION, modelVersion, code: version, warm, entries: corpus.nodes.size, topics: [...corpus.built.keys()] }),
  });
  await app.listen({ port: config.port, host: config.host });
  warmer = new Warmer(app, () => activity.readers);

  const t0 = Date.now();
  // One topic at a time keeps the upstream polite; each is then cached.
  (async () => {
    for (const seed of config.warm) {
      try {
        // Through the API, so the response cache fills and the read-ahead starts for each.
        for (let i = 0; i < 120; i++) {
          const r = await app.inject({ method: 'GET', url: `/v1/topics/${seed}`, headers: { [WARM_HEADER]: '1' } });
          if (r.statusCode >= 400) throw new Error(`HTTP ${r.statusCode}`);
          if (!(r.json() as { pending?: boolean }).pending) break;
          await new Promise((res) => setTimeout(res, 1000)); // still building: ask again, as a reader would
        }
      } catch (e) {
        app.log.warn(`warm-up: ${seed} failed: ${(e as Error).message}`);
      }
    }
    warm = 'ready';
    app.log.info(`warm-up done in ${((Date.now() - t0) / 1000).toFixed(1)} s: ${corpus.nodes.size} entries, store ${store.kind}`);
  })();

  const stop = async () => { await app.close(); await store.close(); await responses.close(); await db?.end(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

void main();
