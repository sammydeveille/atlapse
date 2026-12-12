// The one small state object the screen is drawn from (frontend-architecture.md §5).
import type { EntryType, Filter, LinkId, Meaning, NodeId, SourceId } from '../data/contract';

export type SearchId = string;
export type Theme = 'light' | 'dark' | 'system';

export type ViewFilter = Omit<Filter, 'near'> & {
  near?: { lon: number; lat: number; km: number; name?: string };
};

export type ViewState = {
  v: 2;
  term?: string;
  topic?: NodeId; // seed of the current topic
  focus?: NodeId; // open entry
  filter: ViewFilter;
  /** The filter is a neighbourhood across everything (map click, "Show all"), not a filter on the topic. */
  explore?: boolean;
  /** A term with no dominant meaning: the panel lists the meanings. */
  meanings?: string;
  timelineRange?: [number, number]; // zoomed range, not a filter
};

export type PathStep = { view: ViewState; via?: LinkId };

export type Search = {
  id: SearchId;
  query: string;
  title: string;
  path: PathStep[];
  also?: Meaning[];
  updatedAt: number;
};

export type SavedEntry = { id: NodeId; topic: NodeId; title: string; type: EntryType; addedAt: number };

export type Page = 'search' | 'library';

export type AppState = {
  searches: Search[]; // Recents, by last use
  currentId: SearchId | null;
  page: Page;
  enabledSources: SourceId[];
  saved: SavedEntry[];
  prefs: { panelWidth: number; sidebarOpen: boolean; theme: Theme };
  overlay: null | 'settings';
};

export const PANEL_MIN = 360;
export const PANEL_MAX = 640;
export const PANEL_DEFAULT = 420;

export const ALL_SOURCES: SourceId[] = ['wikipedia', 'wikidata', 'commons', 'moma'];

export const initialState = (): AppState => ({
  searches: [],
  currentId: null,
  page: 'search',
  enabledSources: [...ALL_SOURCES],
  saved: [],
  prefs: { panelWidth: PANEL_DEFAULT, sidebarOpen: true, theme: 'system' },
  overlay: null,
});

export const emptyView = (): ViewState => ({ v: 2, filter: {} });

export function filterIsEmpty(f: ViewFilter): boolean {
  return !f.types?.length && !f.time && !f.near;
}

export function sameView(a: ViewState, b: ViewState): boolean {
  return (
    a.topic === b.topic &&
    a.focus === b.focus &&
    !!a.explore === !!b.explore &&
    a.meanings === b.meanings &&
    JSON.stringify(normFilter(a.filter)) === JSON.stringify(normFilter(b.filter))
  );
}

function normFilter(f: ViewFilter) {
  return {
    types: f.types?.length ? [...f.types].sort() : undefined,
    time: f.time,
    near: f.near ? [f.near.lon, f.near.lat, f.near.km] : undefined,
  };
}
