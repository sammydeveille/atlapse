// npm run atlapse:import-redis: copies the raw records Redis held before
// Postgres (atlapse:raw:*) into raw_payload, keeping their remaining TTL,
// then deletes them from Redis. Nothing is fetched again.
import { gunzipSync } from 'node:zlib';
import { createClient } from 'redis';
import { config } from '../config';
import { openDb } from './pg';
import { PgStore, type RawRecord } from '../raw/store';

if (!config.databaseUrl) throw new Error('Set DATABASE_URL');
const db = await openDb(config.databaseUrl);
const pg = new PgStore(db);
const r = createClient({ url: config.redisUrl });
await r.connect();
const PREFIX = 'atlapse:raw:';
let n = 0;
for await (const batch of r.scanIterator({ MATCH: `${PREFIX}*`, COUNT: 500 })) {
  const keys = Array.isArray(batch) ? batch : [batch];
  for (const k of keys) {
    const [v, ttl] = await Promise.all([r.get(k), r.ttl(k)]);
    if (!v || ttl === -2) continue;
    const rec = JSON.parse(gunzipSync(Buffer.from(v, 'base64')).toString('utf8')) as RawRecord;
    await pg.set(k.slice(PREFIX.length), rec, ttl > 0 ? ttl : 7 * 86_400);
    await r.del(k);
    if (++n % 1000 === 0) console.log(`${n}…`);
  }
}
console.log(`Copied ${n} raw records from Redis to Postgres.`);
await r.quit();
await db.end();
