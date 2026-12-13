// The derived model in Postgres: entries (with columns for where and when,
// ready for queries by place and date) and other derived objects as jsonb.
import type { Node } from '../model/derive';
import type { ModelStore } from '../model/persist';
import { jsonForPg, type Db } from './pg';

export class PgModelStore implements ModelStore {
  constructor(private db: Db) {}

  async entries(qids: string[], version: string, whole: boolean): Promise<Node[]> {
    if (!qids.length) return [];
    const { rows } = await this.db.query<{ node: Node }>(
      `SELECT node FROM entry WHERE qid = ANY($1) AND version = $2 ${whole ? 'AND NOT light' : ''}`, [qids, version]);
    return rows.map((r) => r.node);
  }

  async putEntries(nodes: Node[], version: string): Promise<void> {
    if (!nodes.length) return;
    // One statement for the batch: unnest the columns.
    const col = <T>(f: (n: Node) => T) => nodes.map(f);
    await this.db.query(
      `INSERT INTO entry (qid, version, light, title, type, y, y2, lon, lat, importance, node)
       SELECT * FROM unnest($1::text[], $2::text[], $3::boolean[], $4::text[], $5::text[], $6::int[], $7::int[], $8::float8[], $9::float8[], $10::real[], $11::jsonb[])
       ON CONFLICT (qid) DO UPDATE SET version = EXCLUDED.version, light = EXCLUDED.light, title = EXCLUDED.title, type = EXCLUDED.type,
         y = EXCLUDED.y, y2 = EXCLUDED.y2, lon = EXCLUDED.lon, lat = EXCLUDED.lat, importance = EXCLUDED.importance, node = EXCLUDED.node, derived_at = now()
       WHERE entry.light OR NOT EXCLUDED.light OR entry.version <> EXCLUDED.version`,
      [col((n) => n.id), col(() => version), col((n) => !!n.light), col((n) => n.title), col((n) => n.type),
        col((n) => n.time?.y ?? null), col((n) => n.time?.y2 ?? null), col((n) => n.place?.lon ?? null), col((n) => n.place?.lat ?? null),
        col((n) => n.importance), col((n) => jsonForPg(n))]);
  }

  async get<T>(kind: string, id: string, version: string): Promise<T | null> {
    const { rows } = await this.db.query<{ data: T }>('SELECT data FROM derived WHERE kind = $1 AND id = $2 AND version = $3', [kind, id, version]);
    return rows[0]?.data ?? null;
  }

  async put(kind: string, id: string, version: string, data: unknown): Promise<void> {
    await this.db.query(
      `INSERT INTO derived (kind, id, version, data) VALUES ($1, $2, $3, $4::jsonb)
       ON CONFLICT (kind, id) DO UPDATE SET version = EXCLUDED.version, data = EXCLUDED.data, derived_at = now()`,
      [kind, id, version, jsonForPg(data)]);
  }
}
