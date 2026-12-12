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
  /** redis (default) | file | memory. The raw cache only: the model is always in memory. */
  rawStore: (env.RAW_STORE ?? 'redis') as 'redis' | 'file' | 'memory',
  redisUrl: env.REDIS_URL ?? `redis://localhost:${env.REDIS_PORT ?? 6379}`,
  fileStoreDir: env.RAW_FILE_DIR ?? path.resolve(here, '../../.cache/raw'),
  /**
   * Wikimedia asks for a descriptive User-Agent. No personal details by
   * default: set WIKI_USER_AGENT to add a contact URL or address when this
   * runs anywhere public.
   */
  userAgent: env.WIKI_USER_AGENT ?? 'AtLapse/0.1 (prototype history atlas; local development) Node.js',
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
