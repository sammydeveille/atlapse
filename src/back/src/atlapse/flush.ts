// npm run atlapse:flush: drops the raw cache and the response cache, so the next reads fetch again.
// Only needed when the upstream data must be refreshed before the TTL; a model
// change rebuilds derived rows by itself (they carry the code's version).
import { config } from './config';
import { openStore, PgStore } from './raw/store';
import { openDb } from './db/pg';

if (config.databaseUrl) {
  const db = await openDb(config.databaseUrl);
  console.log(`Dropped ${await new PgStore(db).clear()} raw records from Postgres.`);
  const { rowCount } = await db.query('DELETE FROM derived');
  const e = await db.query('DELETE FROM entry');
  console.log(`Dropped ${(rowCount ?? 0) + (e.rowCount ?? 0)} derived rows from Postgres.`);
  await db.end();
}
for (const [what, prefix] of [['raw records', undefined], ['cached responses', 'atlapse:resp:']] as const) {
  const store = await openStore(config.rawStore, { redisUrl: config.redisUrl, fileDir: config.fileStoreDir, prefix }).catch(() => null);
  if (!store) continue;
  console.log(`Dropped ${await store.clear()} ${what} from ${store.kind}.`);
  await store.close();
}
