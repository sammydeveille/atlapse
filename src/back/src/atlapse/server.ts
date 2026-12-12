// AtLapse API entry point: npm run atlapse:dev (or atlapse:start).
// Opens the raw cache, builds the in-memory model for the demo topics in the
// background, and serves the contract's routes.
import { config } from './config';
import { openStore } from './raw/store';
import { Raw } from './raw/wiki';
import { Corpus } from './model/corpus';
import { MODEL_VERSION } from './model/derive';
import { Service } from './service';
import { buildApp } from './api/app';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** A hash of the server's and the contract's code: the response cache's version. */
function codeVersion(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const roots = [here, path.resolve(here, '../../../../packages/contract/src')];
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

async function main() {
  const store = await openStore(config.rawStore, { redisUrl: config.redisUrl, fileDir: config.fileStoreDir }).catch(async (e: Error) => {
    console.warn(`Raw cache: ${config.rawStore} unavailable (${e.message}); using files in ${config.fileStoreDir}`);
    return openStore('file', { redisUrl: config.redisUrl, fileDir: config.fileStoreDir });
  });
  const responses = await openStore(store.kind as 'redis' | 'file' | 'memory', { redisUrl: config.redisUrl, fileDir: config.fileStoreDir, prefix: 'atlapse:resp:' });
  const version = codeVersion();
  const raw = new Raw(store, { userAgent: config.userAgent, ttl: config.ttl });
  const corpus = new Corpus(raw, { topicLinkCap: config.topicLinkCap });
  const service = new Service(corpus, { warm: config.warm });

  let warm: 'warming' | 'ready' | string = 'warming';
  const app = await buildApp(service, {
    corsOrigin: config.corsOrigin,
    checkResponses: process.env.NODE_ENV !== 'production',
    logger: true,
    cache: { store: responses, version, ttl: config.responseTtl },
    info: () => ({ store: store.kind, model: MODEL_VERSION, code: version, warm, entries: corpus.nodes.size, topics: [...corpus.built.keys()] }),
  });
  await app.listen({ port: config.port, host: config.host });

  const t0 = Date.now();
  // One topic at a time keeps the upstream polite; each is then cached.
  (async () => {
    for (const seed of config.warm) {
      try {
        await corpus.topic(seed);
      } catch (e) {
        app.log.warn(`warm-up: ${seed} failed: ${(e as Error).message}`);
      }
    }
    warm = 'ready';
    app.log.info(`warm-up done in ${((Date.now() - t0) / 1000).toFixed(1)} s: ${corpus.nodes.size} entries, store ${store.kind}`);
  })();

  const stop = async () => { await app.close(); await store.close(); await responses.close(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

void main();
