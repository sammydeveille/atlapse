// The raw cache: responses from the sources, stored as fetched, with the URL
// and the fetch time. It knows nothing about the model, so changing the model
// never means fetching again, only deriving again.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm, readdir } from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createClient } from 'redis';

export type RawRecord<T = unknown> = { url: string; fetchedAt: string; body: T };

export interface RawStore {
  readonly kind: string;
  get<T>(key: string): Promise<RawRecord<T> | null>;
  set(key: string, rec: RawRecord, ttlSec: number): Promise<void>;
  /** Drops every raw record (npm run atlapse:flush). */
  clear(): Promise<number>;
  close(): Promise<void>;
}

const pack = (rec: RawRecord) => gzipSync(JSON.stringify(rec)).toString('base64');
const unpack = <T>(s: string) => JSON.parse(gunzipSync(Buffer.from(s, 'base64')).toString('utf8')) as RawRecord<T>;

export class MemoryStore implements RawStore {
  readonly kind = 'memory';
  private m = new Map<string, { exp: number; v: string }>();
  async get<T>(key: string) {
    const hit = this.m.get(key);
    if (!hit || hit.exp < Date.now()) return null;
    return unpack<T>(hit.v);
  }
  async set(key: string, rec: RawRecord, ttlSec: number) {
    this.m.set(key, { exp: Date.now() + ttlSec * 1000, v: pack(rec) });
  }
  async clear() { const n = this.m.size; this.m.clear(); return n; }
  async close() {}
}

export class RedisStore implements RawStore {
  readonly kind = 'redis';
  private constructor(private c: ReturnType<typeof createClient>, private prefix: string) {}
  static async connect(url: string, prefix = 'atlapse:raw:'): Promise<RedisStore> {
    const c = createClient({ url, socket: { reconnectStrategy: (n) => (n > 5 ? new Error('Redis unreachable') : 200 * n) } });
    c.on('error', () => {}); // surfaced by the failing command instead
    await c.connect();
    return new RedisStore(c, prefix);
  }
  async get<T>(key: string) {
    const v = await this.c.get(this.prefix + key);
    return v ? unpack<T>(v) : null;
  }
  async set(key: string, rec: RawRecord, ttlSec: number) {
    await this.c.set(this.prefix + key, pack(rec), { EX: Math.max(1, Math.round(ttlSec)) });
  }
  async clear() {
    let n = 0;
    for await (const keys of this.c.scanIterator({ MATCH: `${this.prefix}*`, COUNT: 500 })) {
      const list = Array.isArray(keys) ? keys : [keys];
      if (list.length) n += await this.c.del(list);
    }
    return n;
  }
  async close() { await this.c.quit(); }
}

/** Files on disk, for running without Redis. Same behaviour, TTL included. */
export class FileStore implements RawStore {
  readonly kind = 'file';
  constructor(private dir: string) {}
  private file(key: string) {
    return path.join(this.dir, createHash('sha1').update(key).digest('hex') + '.gz.b64');
  }
  async get<T>(key: string) {
    try {
      const [exp, v] = (await readFile(this.file(key), 'utf8')).split('\n');
      if (Number(exp) < Date.now()) return null;
      return unpack<T>(v);
    } catch {
      return null;
    }
  }
  async set(key: string, rec: RawRecord, ttlSec: number) {
    await mkdir(this.dir, { recursive: true });
    await writeFile(this.file(key), `${Date.now() + ttlSec * 1000}\n${pack(rec)}`);
  }
  async clear() {
    const files = await readdir(this.dir).catch(() => [] as string[]);
    await rm(this.dir, { recursive: true, force: true });
    return files.length;
  }
  async close() {}
}

/** `prefix` keeps separate stores apart in one Redis: `atlapse:raw:` (as fetched) and `atlapse:resp:` (API responses). */
export async function openStore(kind: 'redis' | 'file' | 'memory', o: { redisUrl: string; fileDir: string; prefix?: string }): Promise<RawStore> {
  if (kind === 'memory') return new MemoryStore();
  if (kind === 'file') return new FileStore(o.prefix ? `${o.fileDir}-${o.prefix.replace(/\W+/g, '')}` : o.fileDir);
  return RedisStore.connect(o.redisUrl, o.prefix);
}
