// npm run atlapse:flush: drops the raw cache and the response cache, so the next reads fetch again.
// Only needed when the upstream data must be refreshed before the TTL; a model
// change needs a restart, not a flush.
import { config } from './config';
import { openStore } from './raw/store';

for (const [what, prefix] of [['raw records', undefined], ['cached responses', 'atlapse:resp:']] as const) {
  const store = await openStore(config.rawStore, { redisUrl: config.redisUrl, fileDir: config.fileStoreDir, prefix });
  console.log(`Dropped ${await store.clear()} ${what} from ${store.kind}.`);
  await store.close();
}
