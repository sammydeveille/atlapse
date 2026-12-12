// Picks the data adapter once, at the root:
//   NEXT_PUBLIC_DATA=stub (default)  hand-written demo fixtures, no server
//   NEXT_PUBLIC_DATA=http            the AtLapse API at NEXT_PUBLIC_API_URL
//                                    (default http://localhost:4100)
// Components never import this file: they go through the hooks in
// atlapse/hooks, which go through the query factories in ./queries.
import type { AtLapseData } from './port';
import { StubData } from './stub';
import { DEFAULT_API_URL, HttpData } from './http';

let instance: AtLapseData | null = null;

export function data(): AtLapseData {
  if (!instance) {
    instance = process.env.NEXT_PUBLIC_DATA === 'http'
      ? new HttpData(process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL)
      : new StubData();
  }
  return instance;
}
