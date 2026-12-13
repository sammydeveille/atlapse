// Reads ahead while no one is waiting: the entries a reader is likely to open
// next (a topic's most relevant members, with their strips and connections)
// are requested through the API itself, one at a time, only when no reader's
// request is in flight. That fills the raw cache, the model and the response
// cache, at the pace the sources allow, without competing with the reader.
import type { FastifyInstance } from 'fastify';

export const WARM_HEADER = 'x-atlapse-warm';
const MAX_QUEUE = 400;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class Warmer {
  private queue: string[] = [];
  private seen = new Set<string>();
  private running = false;
  done = 0;

  constructor(private app: FastifyInstance, private busy: () => number) {}

  get pending() { return this.queue.length; }

  add(urls: string[]) {
    for (const u of urls) {
      if (this.seen.has(u) || this.queue.length >= MAX_QUEUE) continue;
      this.seen.add(u);
      this.queue.push(u);
    }
    void this.pump();
  }

  private async pump() {
    if (this.running) return;
    this.running = true;
    try {
      while (this.queue.length) {
        // Readers first: wait until nothing of theirs is in flight, then a little more.
        while (this.busy() > 0) await sleep(1000);
        await sleep(400);
        if (this.busy() > 0) continue;
        const url = this.queue.shift()!;
        await this.app.inject({ method: 'GET', url, headers: { [WARM_HEADER]: '1' } }).catch(() => {});
        this.done++;
      }
    } finally {
      this.running = false;
    }
  }
}
