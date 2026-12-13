// Settings for the AtLapse API. Everything has a working default for local
// development; the repo-root .env can override any of it.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(here, '../../../../.env'), quiet: true } as dotenv.DotenvConfigOptions);

const DAY = 86_400;
const env = process.env;

export const config = {
  port: Number(env.ATLAPSE_API_PORT ?? 4100),
  host: env.ATLAPSE_API_HOST ?? '127.0.0.1',
  /**
   * Postgres: the raw cache and the derived model, kept between runs. Without
   * it the API still runs, with the raw cache in RAW_STORE and the model only
   * in memory.
   */
  databaseUrl: env.DATABASE_URL ?? `postgres://atlapse:atlapse@localhost:${env.PORT_DB ?? 5433}/atlapse`,
  /** Set explicitly (as in Docker): wait for the database to start. The default is tried once. */
  databaseRequired: !!env.DATABASE_URL,
  /** Raw cache when there is no database: redis | file | memory. */
  rawStore: (env.RAW_STORE ?? 'redis') as 'redis' | 'file' | 'memory',
  redisUrl: env.REDIS_URL ?? `redis://localhost:${env.REDIS_PORT ?? 6379}`,
  fileStoreDir: env.RAW_FILE_DIR ?? path.resolve(here, '../../.cache/raw'),
  /**
   * Wikimedia asks for a descriptive User-Agent. No personal details by
   * default: set WIKI_USER_AGENT to add a contact URL or address when this
   * runs anywhere public.
   */
  userAgent: env.WIKI_USER_AGENT ?? 'AtLapse/0.1 (prototype history atlas; local development) Node.js',
  /**
   * Optional OAuth 2 access token (an owner-only consumer registered on
   * meta.wikimedia.org): Wikimedia gives identified clients far higher rate
   * limits than anonymous ones. Kept in .env, never in the repo.
   */
  accessToken: env.WIKI_ACCESS_TOKEN || undefined,
  /** How long raw responses stay cached before they are fetched again. */
  ttl: {
    page: Number(env.RAW_TTL_PAGE ?? 7 * DAY),
    entity: Number(env.RAW_TTL_ENTITY ?? 7 * DAY),
    discovery: Number(env.RAW_TTL_DISCOVERY ?? 3 * DAY),
    search: Number(env.RAW_TTL_SEARCH ?? 1 * DAY),
  },
  /** How long a computed API response stays in the response cache. */
  responseTtl: Number(env.RESPONSE_TTL ?? 1 * DAY),
  /** Topics built at start-up so the demos answer at once. */
  warm: (env.ATLAPSE_WARM ?? 'Q5582,Q5586,Q4691908,Q308,Q15869').split(',').filter(Boolean),
  /** Prose links read from a seed's article when building a topic. */
  topicLinkCap: Number(env.TOPIC_LINK_CAP ?? 200),
  corsOrigin: (env.ATLAPSE_CORS ?? 'http://localhost:3000').split(','),
};

/** Server-side defaults (backend-architecture.md §4), never tuned in the UI. */
export const NEAR_KM = 50;
export const SAME_TIME_YEARS = 10;
export const STRIP_SIZE = 8;
