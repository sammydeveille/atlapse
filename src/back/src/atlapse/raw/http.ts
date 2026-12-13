// Polite HTTP for the Wikimedia APIs: a descriptive User-Agent, a per-host
// limit on concurrency and request rate, and retries that honour Retry-After
// and maxlag (https://www.mediawiki.org/wiki/API:Etiquette).

type Limit = { concurrency: number; minIntervalMs: number };

class HostLimiter {
  private active = 0;
  private last = 0;
  private pausedUntil = 0;
  private queue: (() => void)[] = [];
  constructor(private l: Limit) {}

  async run<T>(fn: () => Promise<T>): Promise<T> {
    await new Promise<void>((resolve) => {
      this.queue.push(resolve);
      this.pump();
    });
    try {
      return await fn();
    } finally {
      this.active--;
      this.pump();
    }
  }

  private pump() {
    if (this.active >= this.l.concurrency || !this.queue.length) return;
    const wait = Math.max(this.last + this.l.minIntervalMs, this.pausedUntil) - Date.now();
    if (wait > 0) {
      setTimeout(() => this.pump(), wait);
      return;
    }
    this.active++;
    this.last = Date.now();
    this.queue.shift()!();
    this.pump();
  }

  /** The host asked us to slow down: hold every queued request, not only the one that was refused. */
  pause(ms: number) {
    this.pausedUntil = Math.max(this.pausedUntil, Date.now() + ms);
  }
}

/**
 * Per host. The query service allows five parallel queries and a minute of
 * query time a minute per client; two at once, since more only gets refused.
 */
const LIMITS: Record<string, Limit> = {
  'query.wikidata.org': { concurrency: 2, minIntervalMs: 250 },
  'en.wikipedia.org': { concurrency: 2, minIntervalMs: 200 },
  // Full entities are heavy: Wikidata answers parallel batches with 429s.
  'www.wikidata.org': { concurrency: 2, minIntervalMs: 250 },
  default: { concurrency: 3, minIntervalMs: 100 },
};

const limiters = new Map<string, HostLimiter>();
function limiterFor(host: string) {
  let l = limiters.get(host);
  if (!l) limiters.set(host, (l = new HostLimiter(LIMITS[host] ?? LIMITS.default)));
  return l;
}

export class HttpError extends Error {
  constructor(public status: number, public url: string, msg: string) {
    super(msg);
  }
}

export type HttpStats = { requests: number; retries: number; bytes: number };
export const stats: HttpStats = { requests: 0, retries: 0, bytes: 0 };

const MAX_WAIT_MS = 15_000;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getJson<T = unknown>(
  url: string,
  o: { userAgent: string; accept?: string; timeoutMs?: number; tries?: number; body?: URLSearchParams; token?: string },
): Promise<T> {
  const host = new URL(url).host;
  const tries = o.tries ?? 4;
  for (let attempt = 1; ; attempt++) {
    const res = await limiterFor(host).run(async () => {
      stats.requests++;
      return fetch(url, {
        method: o.body ? 'POST' : 'GET',
        body: o.body,
        headers: { 'User-Agent': o.userAgent, Accept: o.accept ?? 'application/json', 'Accept-Encoding': 'gzip',
          // An OAuth 2 access token raises Wikimedia's per-client limits; the query service has its own and is left out.
          ...(o.token && host !== 'query.wikidata.org' ? { Authorization: `Bearer ${o.token}` } : {}) },
        signal: AbortSignal.timeout(o.timeoutMs ?? 30_000),
      }).catch((e: Error) => e);
    });

    let retryAfter = 0;
    let limited = false;
    if (res instanceof Error) {
      if (attempt >= tries) throw new HttpError(0, url, `${host}: ${res.message}`);
    } else if (res.ok) {
      // The body can still time out or drop (the query service streams its results as it computes them).
      const text = await res.text().catch((e: Error) => e);
      if (text instanceof Error) {
        if (attempt >= tries) throw new HttpError(0, url, `${host}: ${text.message}`);
        stats.retries++;
        await sleep(500 * 2 ** (attempt - 1));
        continue;
      }
      stats.bytes += text.length;
      if (process.env.ATLAPSE_DEBUG_HTTP) console.log(`[http] ${host} ${(text.length / 1e6).toFixed(2)} MB ${url.slice(0, 140)}`);
      const json = JSON.parse(text) as T & { error?: { code?: string; info?: string } };
      // The action API reports lag and rate limits in a 200 body.
      const code = json?.error?.code;
      if (code === 'maxlag' || code === 'ratelimited') {
        retryAfter = Number(res.headers.get('retry-after') ?? 5);
        limited = true;
        if (attempt >= tries) throw new HttpError(503, url, `${host}: ${code}`);
      } else {
        if (json?.error) throw new HttpError(400, url, `${host}: ${code} ${json.error.info ?? ''}`);
        return json;
      }
    } else if (res.status === 429 || res.status >= 500) {
      retryAfter = Number(res.headers.get('retry-after') ?? 0);
      limited = res.status === 429;
      if (attempt >= tries) throw new HttpError(res.status, url, `${host}: HTTP ${res.status}`);
    } else {
      throw new HttpError(res.status, url, `${host}: HTTP ${res.status}`);
    }
    stats.retries++;
    // Never hang a reader's request for minutes on one Retry-After.
    const wait = Math.min(MAX_WAIT_MS, Math.max(retryAfter * 1000, 500 * 2 ** (attempt - 1)));
    if (limited) limiterFor(host).pause(wait);
    await sleep(wait);
  }
}
