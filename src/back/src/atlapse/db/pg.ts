// Postgres for AtLapse: the durable home of what was fetched (raw_payload)
// and of what was derived from it (entry, derived).
//
// The model keeps changing while the UX iterates, so only the raw payloads
// are the record. Every derived row carries the version of the code that made
// it (a hash of the model's source): change the derivation and old rows are
// simply ignored, then rebuilt from raw_payload on demand, with no migration
// and no refetch. Schema changes here are additive migrations, run at start.
import pg from 'pg';

export type Db = pg.Pool;

const MIGRATIONS: string[] = [
  // 1: raw payloads, entries and other derived objects.
  `CREATE TABLE IF NOT EXISTS raw_payload (
     key        text PRIMARY KEY,
     source     text NOT NULL,
     url        text NOT NULL,
     fetched_at timestamptz NOT NULL,
     expires_at timestamptz NOT NULL,
     body       jsonb NOT NULL
   );
   CREATE INDEX IF NOT EXISTS raw_payload_source ON raw_payload (source);
   CREATE TABLE IF NOT EXISTS entry (
     qid        text PRIMARY KEY,
     version    text NOT NULL,
     light      boolean NOT NULL,
     title      text NOT NULL,
     type       text NOT NULL,
     y          integer,
     y2         integer,
     lon        double precision,
     lat        double precision,
     importance real NOT NULL,
     node       jsonb NOT NULL,
     derived_at timestamptz NOT NULL DEFAULT now()
   );
   CREATE INDEX IF NOT EXISTS entry_version ON entry (version);
   CREATE INDEX IF NOT EXISTS entry_where ON entry (lat, lon) WHERE lat IS NOT NULL;
   CREATE INDEX IF NOT EXISTS entry_when ON entry (y) WHERE y IS NOT NULL;
   CREATE TABLE IF NOT EXISTS derived (
     kind       text NOT NULL,
     id         text NOT NULL,
     version    text NOT NULL,
     data       jsonb NOT NULL,
     derived_at timestamptz NOT NULL DEFAULT now(),
     PRIMARY KEY (kind, id)
   );`,
];

export async function openDb(url: string): Promise<Db> {
  const pool = new pg.Pool({ connectionString: url, max: 8 });
  pool.on('error', () => {}); // an idle client dropped: the next query reconnects
  await migrate(pool);
  return pool;
}

async function migrate(db: Db) {
  await db.query('CREATE TABLE IF NOT EXISTS schema_version (n integer PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  const { rows } = await db.query<{ n: number }>('SELECT coalesce(max(n), 0) AS n FROM schema_version');
  for (let i = rows[0].n; i < MIGRATIONS.length; i++) {
    const c = await db.connect();
    try {
      await c.query('BEGIN');
      await c.query(MIGRATIONS[i]);
      await c.query('INSERT INTO schema_version (n) VALUES ($1)', [i + 1]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK');
      throw e;
    } finally {
      c.release();
    }
  }
}

/** Postgres refuses NUL in jsonb text; Wikimedia payloads almost never carry one, but one must not lose a write. */
export const jsonForPg = (v: unknown) => JSON.stringify(v).replace(/\\u0000/g, '');
