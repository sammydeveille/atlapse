// Picks the data adapter once, at the root (NEXT_PUBLIC_DATA=stub|http).
// Components never import this file: they go through the hooks in
// atlapse/hooks, which go through the query factories in ./queries.
import type { AtLapseData } from './port';
import { StubData } from './stub';

class HttpData implements AtLapseData {
  // Filled in during the back end phase, from the OpenAPI client.
  private nope(): never {
    throw new Error('HttpData is not built yet: set NEXT_PUBLIC_DATA=stub');
  }
  sources = () => this.nope();
  suggest = () => this.nope();
  resolve = () => this.nope();
  topic = () => this.nope();
  entry = () => this.nope();
  lite = () => this.nope();
  connections = () => this.nope();
  near = () => this.nope();
  sameTime = () => this.nope();
  explore = () => this.nope();
  link = () => this.nope();
  hinge = () => this.nope();
  homeTopic = () => this.nope();
}

let instance: AtLapseData | null = null;

export function data(): AtLapseData {
  if (!instance) instance = process.env.NEXT_PUBLIC_DATA === 'http' ? new HttpData() : new StubData();
  return instance;
}
