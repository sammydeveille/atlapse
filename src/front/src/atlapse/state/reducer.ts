// Pure reducer. Async intents (search, follow, map click…) resolve their data
// in ./actions and then dispatch one of these events. Each rule in
// frontend-architecture.md §5 has a test in reducer.test.ts.
import type { EntryType, LinkId, Meaning, NodeId, SourceId } from '../data/contract';
import {
  type AppState, type Collection, type CollectionId, type CollectionSort, type PathStep, type Search, type SearchId, type Theme, type Palette, type SectionStyle, type DeepTab, SIDEBAR_MAX, SIDEBAR_MIN, type ViewFilter, type ViewState,
  type MainContent, LINEAGE_MAX_H, LINEAGE_MIN_H, PANEL_MAX, PANEL_MIN, PANEL_NARROW, PANEL_WIDE, emptyView, filterIsEmpty, sameView,
} from './types';
import { isCollectionColor, isCollectionIcon, type CollectionColor, type CollectionIcon } from '../domain/collection';

export type Event =
  | { type: 'searchStarted'; id: SearchId; query: string; title: string; view: ViewState; also?: Meaning[]; collection?: CollectionId; now: number }
  | { type: 'open'; entry: NodeId; now: number }
  | { type: 'follow'; link: LinkId; topic: NodeId; entry: NodeId; out: boolean; now: number }
  | { type: 'pickMeaning'; topic: NodeId; title: string; now: number }
  | { type: 'closeEntry'; now: number }
  | { type: 'setTypes'; types: EntryType[]; now: number }
  | { type: 'brush'; range: [number, number] | null; now: number }
  | { type: 'bracket'; range: [number, number] | null; now: number }
  | { type: 'clickMap'; near: { lon: number; lat: number; km: number; name?: string }; now: number }
  | { type: 'showAll'; filter: ViewFilter; now: number }
  | { type: 'clearFilter'; now: number }
  | { type: 'goTo'; index: number; now: number }
  | { type: 'restore'; view: ViewState; now: number }
  | { type: 'zoomTimeline'; range: [number, number] | null }
  | { type: 'compare'; pair: string; now: number }
  | { type: 'setAlign'; align: 'calendar' | 'aligned' }
  | { type: 'newSearch' }
  | { type: 'openRecent'; id: SearchId; now: number }
  | { type: 'closeSearch'; id: SearchId }
  | { type: 'openLibrary' }
  | { type: 'createCollection'; id: CollectionId; name: string; search?: SearchId; open?: boolean; now: number }
  | { type: 'renameCollection'; id: CollectionId; name: string; now: number }
  | { type: 'deleteCollection'; id: CollectionId }
  | { type: 'moveToCollection'; search: SearchId; collection: CollectionId | null; now: number }
  | { type: 'openCollection'; id: CollectionId }
  | { type: 'openCollections' }
  | { type: 'reorderPinned'; ids: CollectionId[] }
  | { type: 'pinCollection'; id: CollectionId; pinned: boolean; now: number }
  | { type: 'styleCollection'; id: CollectionId; icon?: CollectionIcon; color?: CollectionColor; now: number }
  | { type: 'toggleCollectionPanel' }
  | { type: 'sortCollection'; id: CollectionId; sort: CollectionSort }
  | { type: 'save'; entry: { id: NodeId; topic: NodeId; title: string; type: EntryType }; now: number }
  | { type: 'unsave'; id: NodeId }
  | { type: 'setSource'; id: SourceId; on: boolean }
  | { type: 'openSettings' }
  | { type: 'openLegend' }
  | { type: 'closeOverlay' }
  | { type: 'setPanelWidth'; px: number }
  | { type: 'toggleSidebar' }
  | { type: 'togglePanelWide' }
  | { type: 'toggleLineage' }
  | { type: 'setDeepTab'; tab: DeepTab; open?: boolean }
  | { type: 'setLineageHeight'; px: number }
  | { type: 'swapLayout'; topic: NodeId; main: MainContent; auto: MainContent }
  | { type: 'setTheme'; theme: Theme }
  | { type: 'setPalette'; palette: Palette }
  | { type: 'setSections'; sections: SectionStyle }
  | { type: 'setSidebarWidth'; px: number }
  | { type: 'hydrate'; state: Partial<AppState> };

export function currentSearch(s: AppState): Search | null {
  return s.searches.find((x) => x.id === s.currentId) ?? null;
}

export function currentView(s: AppState): ViewState | null {
  const c = currentSearch(s);
  return c ? c.path[c.path.length - 1].view : null;
}

/** Recents are ordered by last use. */
function withSearch(s: AppState, next: Search): AppState {
  return { ...s, searches: [next, ...s.searches.filter((x) => x.id !== next.id)] };
}

/** The collection a search is in, if any. */
export function collectionOf(s: AppState, search: SearchId): Collection | null {
  return s.collections.find((c) => c.searches.includes(search)) ?? null;
}

/** Takes `search` out of every collection, then puts it at the top of `target` (null: out of all). */
function placeSearch(cs: Collection[], search: SearchId, target: CollectionId | null, now: number): Collection[] {
  const out = cs.map((c) => (c.searches.includes(search) ? { ...c, searches: c.searches.filter((x) => x !== search) } : c));
  if (!target) return out;
  const i = out.findIndex((c) => c.id === target);
  if (i < 0) return out;
  const c = { ...out[i], searches: [search, ...out[i].searches], updatedAt: now };
  return [c, ...out.filter((_, j) => j !== i)];
}

const cleanName = (name: string) => name.trim().replace(/\s+/g, ' ').slice(0, 80);

/** A bracket of continuous years as whole years, both ends shown: [1789, 1800) is 1789–1799. */
export function bracketYears(r: [number, number]): [number, number] {
  const a = Math.round(r[0]);
  return [a, Math.max(a, Math.round(r[1]) - 1)];
}

type Mode = 'push' | 'replaceFocus' | 'replaceFilter';

/**
 * Moves the current search to `view`.
 * - An identical view already on the path: cut back to it (exact restore).
 * - Crossing into a topic already on the path: the loop rule cuts back to it.
 * - Opening another entry in the same topic replaces the entry step.
 * - A filter change on a filter step replaces it; otherwise it adds a step.
 */
export function navigate(path: PathStep[], view: ViewState, mode: Mode = 'push', via?: LinkId): PathStep[] {
  const same = path.findIndex((p) => sameView(p.view, view));
  if (same >= 0) return path.slice(0, same + 1);

  if (via && view.topic) {
    const first = path.findIndex((p) => p.view.topic === view.topic);
    if (first >= 0) {
      let end = first;
      while (end + 1 < path.length && path[end + 1].view.topic === view.topic && !path[end + 1].via) end++;
      const cut = path.slice(0, end + 1);
      return sameView(cut[cut.length - 1].view, view) ? cut : [...cut, { view }];
    }
    return [...path, { view, via }];
  }

  const last = path[path.length - 1];
  if (last && last.view.topic === view.topic && !last.view.explore && !view.explore) {
    if (mode === 'replaceFocus' && last.view.focus && filterIsEmpty(last.view.filter)) {
      return [...path.slice(0, -1), { ...last, view }];
    }
    if (mode === 'replaceFilter' && !last.view.focus && !filterIsEmpty(last.view.filter)) {
      return [...path.slice(0, -1), { ...last, view }];
    }
  }
  return [...path, { view }];
}

function moveTo(s: AppState, now: number, f: (view: ViewState, path: PathStep[]) => PathStep[] | null): AppState {
  const c = currentSearch(s);
  if (!c) return s;
  const view = c.path[c.path.length - 1].view;
  const path = f(view, c.path);
  if (!path || path === c.path) return s;
  return withSearch({ ...s, page: 'search' }, { ...c, path, updatedAt: now });
}

export function reducer(s: AppState, e: Event): AppState {
  switch (e.type) {
    case 'searchStarted': {
      const search: Search = { id: e.id, query: e.query, title: e.title, path: [{ view: e.view }], also: e.also, updatedAt: e.now };
      const next = withSearch({ ...s, currentId: e.id, page: 'search' }, search);
      return e.collection ? { ...next, collections: placeSearch(next.collections, e.id, e.collection, e.now) } : next;
    }
    case 'open':
      return moveTo(s, e.now, (v, path) => navigate(path, { v: 2, topic: v.topic, focus: e.entry, filter: v.explore ? {} : v.filter }, 'replaceFocus'));
    case 'follow':
      return moveTo(s, e.now, (v, path) =>
        e.out
          ? navigate(path, { v: 2, topic: e.topic, focus: e.entry, filter: {} }, 'push', e.link)
          : navigate(path, { v: 2, topic: v.topic, focus: e.entry, filter: v.explore ? {} : v.filter }, 'replaceFocus'));
    case 'pickMeaning':
      return moveTo(s, e.now, (_v, path) => navigate(path, { v: 2, topic: e.topic, filter: {} }));
    case 'closeEntry':
      return moveTo(s, e.now, (v, path) => {
        // Closing a comparison goes back to where it was started from.
        if (v.compare) return path.length > 1 ? path.slice(0, -1) : null;
        if (v.focus) return navigate(path, { ...v, focus: undefined });
        if (v.explore) {
          const back = [...path].reverse().find((p) => !p.view.explore && p.view.topic === v.topic);
          return back ? navigate(path, back.view) : null;
        }
        if (v.filter.types?.length) return navigate(path, { ...v, filter: { ...v.filter, types: undefined } }, 'replaceFilter');
        if (v.filter.time) return navigate(path, { ...v, filter: { ...v.filter, time: undefined } }, 'replaceFilter');
        return null;
      });
    case 'setTypes':
      return moveTo(s, e.now, (v, path) => navigate(path, { ...v, focus: undefined, filter: { ...v.filter, types: e.types.length ? e.types : undefined } }, 'replaceFilter'));
    case 'brush':
      return moveTo(s, e.now, (v, path) => navigate(path, { ...v, focus: undefined, filter: { ...v.filter, time: e.range ?? undefined } }, 'replaceFilter'));
    case 'bracket':
      // The years the timeline shows. On a topic they are its time filter, so the map and panel follow
      // (moving it replaces the step). On an open entry, a neighbourhood or a pair they only frame the timeline.
      return moveTo(s, e.now, (v, path) => {
        if (v.focus || v.explore || v.compare || v.meanings) {
          const last = path[path.length - 1];
          // Reset goes back to every year, so it drops a time filter carried in from the topic as well.
          const view = e.range ? { ...v, timelineRange: e.range } : { ...v, timelineRange: undefined, filter: { ...v.filter, time: undefined } };
          return [...path.slice(0, -1), { ...last, view }];
        }
        return navigate(path, { ...v, timelineRange: undefined, filter: { ...v.filter, time: e.range ? bracketYears(e.range) : undefined } }, 'replaceFilter');
      });
    case 'clickMap':
      return moveTo(s, e.now, (v, path) => {
        const view: ViewState = { v: 2, topic: v.topic, filter: { near: e.near }, explore: true };
        const last = path[path.length - 1];
        // Moving the point replaces the previous map click instead of piling up steps.
        if (last.view.explore && last.view.filter.near && !last.view.filter.time) return [...path.slice(0, -1), { view }];
        return navigate(path, view);
      });
    case 'showAll':
      return moveTo(s, e.now, (v, path) => navigate(path, { v: 2, topic: v.topic, filter: e.filter, explore: true }));
    case 'clearFilter':
      return moveTo(s, e.now, (v, path) => navigate(path, { v: 2, topic: v.topic, filter: {} }));
    case 'goTo':
      return moveTo(s, e.now, (_v, path) => (e.index >= 0 && e.index < path.length ? path.slice(0, e.index + 1) : null));
    case 'restore':
      return moveTo(s, e.now, (_v, path) => navigate(path, e.view));
    case 'zoomTimeline': {
      const c = currentSearch(s);
      if (!c) return s;
      const last = c.path[c.path.length - 1];
      const view = { ...last.view, timelineRange: e.range ?? undefined };
      return withSearch(s, { ...c, path: [...c.path.slice(0, -1), { ...last, view }] });
    }
    case 'compare':
      return moveTo(s, e.now, (v, path) => navigate(path, { v: 2, topic: v.topic, focus: v.focus, filter: {}, compare: e.pair }));
    case 'setAlign': {
      const c = currentSearch(s);
      if (!c) return s;
      const last = c.path[c.path.length - 1];
      if (!last.view.compare) return s;
      return withSearch(s, { ...c, path: [...c.path.slice(0, -1), { ...last, view: { ...last.view, align: e.align } }] });
    }
    case 'newSearch':
      return { ...s, currentId: null, page: 'search' };
    case 'openRecent': {
      const c = s.searches.find((x) => x.id === e.id);
      return c ? withSearch({ ...s, currentId: e.id, page: 'search' }, { ...c, updatedAt: e.now }) : s;
    }
    case 'closeSearch': {
      // Closing the open search lands on a new, empty one (as in Claude's sidebar).
      const searches = s.searches.filter((x) => x.id !== e.id);
      const collections = placeSearch(s.collections, e.id, null, 0);
      return s.currentId === e.id ? { ...s, searches, collections, currentId: null } : { ...s, searches, collections };
    }
    case 'openLibrary':
      return { ...s, page: 'library' };
    case 'createCollection': {
      const name = cleanName(e.name);
      if (!name || s.collections.some((c) => c.id === e.id)) return s;
      const c: Collection = { id: e.id, name, searches: [], createdAt: e.now, updatedAt: e.now };
      let collections = [c, ...s.collections];
      if (e.search && s.searches.some((x) => x.id === e.search)) collections = placeSearch(collections, e.search, e.id, e.now);
      return e.open ? { ...s, collections, page: 'collection', collectionId: e.id } : { ...s, collections };
    }
    case 'renameCollection': {
      const name = cleanName(e.name);
      if (!name) return s;
      return { ...s, collections: s.collections.map((c) => (c.id === e.id ? { ...c, name, updatedAt: e.now } : c)) };
    }
    case 'deleteCollection': {
      // Only the grouping goes: its searches stay in Recents.
      const collections = s.collections.filter((c) => c.id !== e.id);
      const leaving = s.page === 'collection' && s.collectionId === e.id;
      return { ...s, collections, ...(leaving ? { page: 'search' as const, collectionId: null, currentId: null } : {}) };
    }
    case 'moveToCollection':
      if (!s.searches.some((x) => x.id === e.search)) return s;
      return { ...s, collections: placeSearch(s.collections, e.search, e.collection, e.now) };
    case 'openCollection':
      return s.collections.some((c) => c.id === e.id) ? { ...s, page: 'collection', collectionId: e.id } : s;
    case 'openCollections':
      return { ...s, page: 'collections' };
    case 'reorderPinned': {
      // The pinned order is pinnedAt: renumber the pinned ones in the order given, the rest keep their place after them.
      const pinned = s.collections.filter((c) => c.pinnedAt).sort((a, b) => a.pinnedAt! - b.pinnedAt!).map((c) => c.id);
      const order = [...e.ids.filter((id) => pinned.includes(id)), ...pinned.filter((id) => !e.ids.includes(id))];
      return { ...s, collections: s.collections.map((c) => (c.pinnedAt ? { ...c, pinnedAt: order.indexOf(c.id) + 1 } : c)) };
    }
    case 'pinCollection':
      // Pinning is how the sidebar reads, not a change to the collection: its updatedAt stays.
      return {
        ...s,
        collections: s.collections.map((c) => {
          if (c.id !== e.id) return c;
          if (e.pinned) return c.pinnedAt ? c : { ...c, pinnedAt: e.now };
          return { ...c, pinnedAt: undefined };
        }),
      };
    case 'styleCollection': {
      // Only the icons and colours offered; anything else (an old or hand-edited record) is ignored.
      const icon = isCollectionIcon(e.icon) ? e.icon : undefined;
      const color = isCollectionColor(e.color) ? e.color : undefined;
      if (!icon && !color) return s;
      return { ...s, collections: s.collections.map((c) => (c.id === e.id ? { ...c, ...(icon ? { icon } : {}), ...(color ? { color } : {}), updatedAt: e.now } : c)) };
    }
    case 'sortCollection': {
      const by = (['opened', 'added', 'date'] as const).includes(e.sort.by) ? e.sort.by : 'opened';
      const dir = e.sort.dir === 'asc' ? 'asc' : 'desc';
      // Only how the page reads: the collection's own updatedAt stays as it was.
      return { ...s, collections: s.collections.map((c) => (c.id === e.id ? { ...c, sort: { by, dir } } : c)) };
    }
    case 'toggleCollectionPanel':
      return { ...s, prefs: { ...s.prefs, collectionPanelOpen: !(s.prefs.collectionPanelOpen ?? true) } };
    case 'save':
      return s.saved.some((x) => x.id === e.entry.id) ? s : { ...s, saved: [{ ...e.entry, addedAt: e.now }, ...s.saved] };
    case 'unsave':
      return { ...s, saved: s.saved.filter((x) => x.id !== e.id) };
    case 'setSource': {
      const on = new Set(s.enabledSources);
      if (e.on) on.add(e.id);
      else on.delete(e.id);
      return { ...s, enabledSources: [...on] };
    }
    case 'openSettings':
      return { ...s, overlay: 'settings' };
    case 'openLegend':
      return { ...s, overlay: 'legend' };
    case 'closeOverlay':
      return { ...s, overlay: null };
    case 'setPanelWidth':
      return { ...s, prefs: { ...s.prefs, panelWidth: Math.round(Math.min(PANEL_MAX, Math.max(PANEL_MIN, e.px))) } };
    case 'toggleSidebar':
      return { ...s, prefs: { ...s.prefs, sidebarOpen: !s.prefs.sidebarOpen } };
    case 'togglePanelWide':
      return { ...s, prefs: { ...s.prefs, panelWidth: s.prefs.panelWidth > PANEL_NARROW ? PANEL_NARROW : PANEL_WIDE } };
    case 'toggleLineage':
      // The graph needs the room: opening it puts the panel back to narrow.
      return s.prefs.lineageOpen
        ? { ...s, prefs: { ...s.prefs, lineageOpen: false } }
        : { ...s, prefs: { ...s.prefs, lineageOpen: true, panelWidth: Math.min(s.prefs.panelWidth, PANEL_NARROW) } };
    case 'setDeepTab':
      // Picking a tab from the collapsed timeline opens it too, at narrow panel width like the lineage.
      return { ...s, prefs: { ...s.prefs, deepTab: e.tab, ...(e.open ? { lineageOpen: true, panelWidth: Math.min(s.prefs.panelWidth, PANEL_NARROW) } : {}) } };
    case 'setLineageHeight':
      return { ...s, prefs: { ...s.prefs, lineageHeight: Math.round(Math.min(LINEAGE_MAX_H, Math.max(LINEAGE_MIN_H, e.px))) } };
    case 'swapLayout':
      // Swapping back to what the data would pick drops the override.
      return { ...s, layout: e.main === e.auto ? null : { topic: e.topic, main: e.main } };
    case 'setTheme':
      return { ...s, prefs: { ...s.prefs, theme: e.theme } };
    case 'setPalette':
      return { ...s, prefs: { ...s.prefs, palette: e.palette } };
    case 'setSections':
      return { ...s, prefs: { ...s.prefs, sections: e.sections } };
    case 'setSidebarWidth':
      return { ...s, prefs: { ...s.prefs, sidebarWidth: Math.round(Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, e.px))) } };
    case 'hydrate':
      return { ...s, ...e.state, prefs: { ...s.prefs, ...(e.state.prefs ?? {}) } };
  }
}

export { emptyView };
