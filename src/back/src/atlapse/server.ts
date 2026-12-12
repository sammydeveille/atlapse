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

async function main() {
  const store = await openStore(config.rawStore, { redisUrl: config.redisUrl, fileDir: config.fileStoreDir }).catch(async (e: Error) => {
    console.warn(`Raw cache: ${config.rawStore} unavailable (${e.message}); using files in ${config.fileStoreDir}`);
    return openStore('file', { redisUrl: config.redisUrl, fileDir: config.fileStoreDir });
  });
  const raw = new Raw(store, { userAgent: config.userAgent, ttl: config.ttl });
  const corpus = new Corpus(raw, { topicLinkCap: config.topicLinkCap });
  const service = new Service(corpus, { warm: config.warm });

  let warm: 'warming' | 'ready' | string = 'warming';
  const app = await buildApp(service, {
    corsOrigin: config.corsOrigin,
    checkResponses: process.env.NODE_ENV !== 'production',
    logger: true,
    info: () => ({ store: store.kind, model: MODEL_VERSION, warm, entries: corpus.nodes.size, topics: [...corpus.built.keys()] }),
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

  const stop = async () => { await app.close(); await store.close(); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

void main();
