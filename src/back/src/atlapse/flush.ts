// npm run atlapse:flush: drops the raw cache, so the next reads fetch again.
// Only needed when the upstream data must be refreshed before the TTL; a model
// change needs a restart, not a flush.
import { config } from './config';
import { openStore } from './raw/store';

const store = await openStore(config.rawStore, { redisUrl: config.redisUrl, fileDir: config.fileStoreDir });
console.log(`Dropped ${await store.clear()} raw records from ${store.kind}.`);
await store.close();
