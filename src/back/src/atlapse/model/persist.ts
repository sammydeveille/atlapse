// Where derived objects can be kept between runs. The model does not know
// it is Postgres (db/model.ts); tests use MemoryModelStore. Every object is
// stored with the version of the code that derived it, and read back only
// for that version, so a change to the derivation rebuilds instead of
// serving rows of the old shape.
import type { Node } from './derive';

export interface ModelStore {
  /** Entries derived by this version; `whole` leaves out light ones. */
  entries(qids: string[], version: string, whole: boolean): Promise<Node[]>;
  putEntries(nodes: Node[], version: string): Promise<void>;
  get<T>(kind: string, id: string, version: string): Promise<T | null>;
  put(kind: string, id: string, version: string, data: unknown): Promise<void>;
}

export class MemoryModelStore implements ModelStore {
  readonly rows = new Map<string, { version: string; data: unknown }>();
  async entries(qids: string[], version: string, whole: boolean) {
    return qids.map((q) => this.rows.get(`entry:${q}`)).filter((r) => r?.version === version)
      .map((r) => structuredClone(r!.data) as Node).filter((n) => !whole || !n.light);
  }
  async putEntries(nodes: Node[], version: string) {
    for (const n of nodes) this.rows.set(`entry:${n.id}`, { version, data: structuredClone(n) });
  }
  async get<T>(kind: string, id: string, version: string) {
    const r = this.rows.get(`${kind}:${id}`);
    return r?.version === version ? (structuredClone(r.data) as T) : null;
  }
  async put(kind: string, id: string, version: string, data: unknown) {
    this.rows.set(`${kind}:${id}`, { version, data: structuredClone(data) });
  }
}
