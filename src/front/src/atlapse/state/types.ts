// The one small state object the screen is drawn from (frontend-architecture.md §5).
import type { EntryType, Filter, LinkId, Meaning, NodeId, SourceId } from '../data/contract';
import type { CollectionColor, CollectionIcon } from '../domain/collection';

export type SearchId = string;
export type Theme = 'light' | 'dark' | 'system';
export type Palette = 'folio' | 'rubric' | 'classic';
/** How the type filter in the panel is drawn: a row of tags (pills) or tabs. */
export type SectionStyle = 'tags' | 'tabs';
/** What the expanded timeline shows: the topic's lineage, or the open person's works. */
export type DeepTab = 'lineage' | 'works';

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
  /** Two things side by side (compare-design.md): the pair's id. Topic and focus stay as they were, for going back. */
  compare?: string;
  /** Calendar years, or each side's own clock (same age, since first record). Like the zoom, not a step. */
  align?: 'calendar' | 'aligned';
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

/**
 * A named group of searches, like a project: the reader's own way of keeping
 * related searches together. A search is in at most one collection, and stays
 * in Recents too. Internal and visible word: Collection.
 */
export type CollectionId = string;
export type Collection = {
  id: CollectionId; name: string; searches: SearchId[]; createdAt: number; updatedAt: number;
  /** The reader's icon and colour for it, as for a project. Unset: the plain folder. */
  icon?: CollectionIcon; color?: CollectionColor;
  /** How its page orders its searches. Unset: last opened first. */
  sort?: CollectionSort;
  /** When the reader pinned it to the sidebar. Unset: only on the Collections page. */
  pinnedAt?: number;
};
/** Last opened, when added to the collection, or the date of what each search is about. */
export type CollectionSort = { by: 'opened' | 'added' | 'date'; dir: 'asc' | 'desc' };

export type Page = 'search' | 'library' | 'collection' | 'collections';

/** What the main area shows: the map (the default) or the reading. */
export type MainContent = 'map' | 'reading';
/** The reader's swap, kept for the topic it was made in and dropped on crossing to another. */
export type LayoutOverride = { topic: NodeId; main: MainContent };

export type AppState = {
  searches: Search[]; // Recents, by last use
  currentId: SearchId | null;
  page: Page;
  enabledSources: SourceId[];
  saved: SavedEntry[];
  collections: Collection[]; // most recently changed first
  /** The collection shown when `page` is 'collection'. */
  collectionId: CollectionId | null;
  prefs: { panelWidth: number; sidebarOpen: boolean; sidebarWidth: number; theme: Theme; palette: Palette; sections: SectionStyle; lineageOpen: boolean; lineageHeight: number; deepTab: DeepTab; collectionPanelOpen: boolean };
  overlay: null | 'settings' | 'legend';
  layout: LayoutOverride | null;
};

/** The sidebar drags from its full width down to a narrow one, still readable. */
export const SIDEBAR_MAX = 232;
export const SIDEBAR_MIN = 168;

export const PANEL_MIN = 360;
/** Dragging can go a little past the wide width, for a long read. */
export const PANEL_MAX = 760;
export const PANEL_DEFAULT = 420;
/** The two widths the panel's edge button switches between. */
export const PANEL_NARROW = 420;
export const PANEL_WIDE = 640;
/** The lineage's height: dragged by its top edge, never below the minimum. */
export const LINEAGE_MIN_H = 220;
export const LINEAGE_MAX_H = 760;
export const LINEAGE_DEFAULT_H = 340;

export const ALL_SOURCES: SourceId[] = ['wikipedia', 'wikidata', 'commons', 'moma'];

export const initialState = (): AppState => ({
  searches: [],
  currentId: null,
  page: 'search',
  enabledSources: [...ALL_SOURCES],
  saved: [],
  collections: [],
  collectionId: null,
  prefs: { panelWidth: PANEL_DEFAULT, sidebarOpen: true, sidebarWidth: SIDEBAR_MAX, theme: 'system', palette: 'folio', sections: 'tags', lineageOpen: false, lineageHeight: LINEAGE_DEFAULT_H, deepTab: 'lineage', collectionPanelOpen: true },
  overlay: null,
  layout: null,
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
    a.compare === b.compare &&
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
