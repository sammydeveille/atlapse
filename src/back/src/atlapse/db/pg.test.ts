// Postgres stores against a real database: runs only with ATLAPSE_TEST_DB set,
// e.g. ATLAPSE_TEST_DB=postgres://atlapse:atlapse@localhost:5433/atlapse (npm run db:up).
// Uses its own schema, dropped afterwards.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { openDb, type Db } from './pg';
import { PgModelStore } from './model';
import { PgStore } from '../raw/store';
import type { Node } from '../model/derive';

const url = process.env.ATLAPSE_TEST_DB;
const schema = `atlapse_test_${process.pid}`;

describe.skipIf(!url)('Postgres stores', () => {
  let db: Db;
  beforeAll(async () => {
    const admin = new pg.Client({ connectionString: url });
    await admin.connect();
    await admin.query(`CREATE SCHEMA ${schema}`);
    await admin.end();
    db = await openDb(`${url}${url!.includes('?') ? '&' : '?'}options=-c%20search_path%3D${schema}`);
  });
  afterAll(async () => {
    await db?.query(`DROP SCHEMA ${schema} CASCADE`);
    await db?.end();
  });

  it('raw records: read back, hidden once expired but kept as a stale fallback, NUL tolerated', async () => {
    const s = new PgStore(db);
    await s.set('wd:entity:Q1', { url: 'u', fetchedAt: '2026-12-13T00:00:00.000Z', body: { id: 'Q1', note: 'a\u0000b' } }, 60);
    expect(await s.get('wd:entity:Q1')).toEqual({ url: 'u', fetchedAt: '2026-12-13T00:00:00.000Z', body: { id: 'Q1', note: 'ab' } });
    await db.query("UPDATE raw_payload SET expires_at = now() - interval '1 second'");
    expect(await s.get('wd:entity:Q1')).toBeNull();
    expect((await s.getStale('wd:entity:Q1'))?.body).toEqual({ id: 'Q1', note: 'ab' });
    const { rows } = await db.query('SELECT source FROM raw_payload');
    expect(rows[0].source).toBe('wd');
  });

  it('entries: by version, whole ones never replaced by light ones', async () => {
    const m = new PgModelStore(db);
    const node = (light: boolean): Node => ({ id: 'Q5582', title: 'Vincent van Gogh', type: 'person', kind: 'Painter', importance: 0.9, sitelinks: 200,
      sources: ['wikidata'], entity: { id: 'Q5582' }, fetchedAt: 'x', time: { y: 1853, y2: 1890, precision: 'year' }, place: { lon: 4.6, lat: 51.5, name: 'Zundert' }, ...(light ? { light: true } : {}) } as Node);
    await m.putEntries([node(false)], 'v1');
    await m.putEntries([node(true)], 'v1');
    expect((await m.entries(['Q5582'], 'v1', true))[0].light).toBeUndefined();
    expect(await m.entries(['Q5582'], 'v2', false)).toEqual([]);
    const { rows } = await db.query('SELECT y, y2, lat FROM entry');
    expect(rows[0]).toEqual({ y: 1853, y2: 1890, lat: 51.5 });
    await m.put('topic', 'Q5582', 'v1', { seed: 'Q5582', members: ['Q5582'] });
    expect(await m.get('topic', 'Q5582', 'v1')).toEqual({ seed: 'Q5582', members: ['Q5582'] });
    expect(await m.get('topic', 'Q5582', 'v2')).toBeNull();
  });
});
