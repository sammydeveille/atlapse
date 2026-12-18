// Intents: the only things screens dispatch (frontend-architecture.md §5).
// The async ones fetch what they need through the data port, then hand the
// pure reducer an event.
import type { EntryType, LinkId, Meaning, NodeId, Resolution } from '../data/contract';
import { splitPair } from '../data/contract';
import { data } from '../data/source';
import { formatRange } from '../domain/time';
import type { CollectionColor, CollectionIcon } from '../domain/collection';
import { currentSearch, currentView } from './reducer';
import { store, dispatch } from './store';
import type { CollectionSort, CollectionId, Palette, SearchId, SectionStyle, DeepTab, Theme, ViewState } from './types';

const ctx = () => ({ sources: store.getState().enabledSources });
const newId = () => Math.random().toString(36).slice(2, 10);

async function titleOf(id: NodeId): Promise<string> {
  return (await data().lite(id, ctx()))?.title ?? id;
}

export type SearchOutcome = Resolution;

/** Enter in the search field: resolves the term as in ui-spec.md §4.1. From a collection's page, the search joins it. */
export async function search(query: string, collection?: CollectionId): Promise<SearchOutcome> {
  const now = Date.now();
  // One narrow rule, not a query parser: "A vs B", "A and B" that names two things opens the comparison.
  const pair = splitPair(query) ? await data().comparePair(query, ctx()).catch(() => null) : null;
  const cmp = pair ? await data().compare(pair, ctx()).catch(() => null) : null;
  if (cmp) {
    dispatch({ type: 'searchStarted', id: newId(), query, title: `${cmp.a.title} ⇄ ${cmp.b.title}`, view: { v: 2, term: query, compare: cmp.id, filter: {} }, collection, now });
    return { kind: 'topic', topic: cmp.a.id };
  }
  const r = await data().resolve(query, ctx());
  if (r.kind === 'topic') {
    const title = await titleOf(r.focus ?? r.topic);
    const view: ViewState = { v: 2, term: query, topic: r.topic, ...(r.focus ? { focus: r.focus } : {}), filter: {} };
    dispatch({ type: 'searchStarted', id: newId(), query, title, view, also: r.also, collection, now });
  } else if (r.kind === 'meanings') {
    dispatch({ type: 'searchStarted', id: newId(), query, title: `“${r.term}”`, view: { v: 2, term: query, meanings: r.term, filter: {} }, collection, now });
  }
  return r;
}

/** A suggestion picked from the list opens that entry in its topic. */
export async function openSuggestion(s: { id: NodeId; topic: NodeId; title: string }, query: string, collection?: CollectionId) {
  const view: ViewState = { v: 2, term: query, topic: s.topic, ...(s.topic !== s.id ? { focus: s.id } : {}), filter: {} };
  dispatch({ type: 'searchStarted', id: newId(), query: s.title, title: s.title, view, collection, now: Date.now() });
}

export async function pickMeaning(m: Meaning) {
  if (!m.topic) return;
  const title = await titleOf(m.topic);
  dispatch({ type: 'pickMeaning', topic: m.topic, title, now: Date.now() });
}

export function open(entry: NodeId) {
  dispatch({ type: 'open', entry, now: Date.now() });
}

/** Follows a link: opens the entry inside the topic, or crosses to the target's own topic. */
export async function follow(link: LinkId, to: NodeId, out: boolean) {
  if (!out) return open(to);
  const topic = await data().homeTopic(to);
  dispatch({ type: 'follow', link, topic, entry: to, out: true, now: Date.now() });
}

/** Opens any entry reached outside the current topic (strips, explore lists). */
export async function openAnywhere(entry: NodeId) {
  const v = currentView(store.getState());
  if (v?.topic) {
    const page = await data().topic(v.topic, {}, ctx());
    if (page.members.some((m) => m.id === entry) || v.topic === entry) return open(entry);
  }
  const topic = await data().homeTopic(entry);
  dispatch({ type: 'follow', link: `x:${entry}`, topic, entry, out: true, now: Date.now() });
}

export const closeEntry = () => dispatch({ type: 'closeEntry', now: Date.now() });
export const setTypes = (types: EntryType[]) => dispatch({ type: 'setTypes', types, now: Date.now() });
export const brush = (range: [number, number] | null) =>
  dispatch({ type: 'brush', range: range ? [Math.round(range[0]), Math.round(range[1])] : null, now: Date.now() });
/** The timeline's bracket (continuous years), or null for all years. */
export const bracket = (range: [number, number] | null) => dispatch({ type: 'bracket', range, now: Date.now() });
export const clickMap = (lonLat: [number, number]) =>
  dispatch({ type: 'clickMap', near: { lon: lonLat[0], lat: lonLat[1], km: 50 }, now: Date.now() });

export async function showAll(kind: 'near' | 'sameTime', entry: NodeId) {
  const e = await data().lite(entry, ctx());
  if (!e) return;
  if (kind === 'near' && e.place) {
    const strip = await data().near(entry, ctx());
    dispatch({ type: 'showAll', filter: { near: { lon: e.place.lon, lat: e.place.lat, km: strip.km ?? 50, name: e.place.name } }, now: Date.now() });
  } else if (kind === 'sameTime') {
    const strip = await data().sameTime(entry, ctx());
    if (strip.window) dispatch({ type: 'showAll', filter: { time: strip.window }, now: Date.now() });
  }
}

/** Compare the open entry (or topic) with another thing: a path step. */
export const compareWith = (pair: string) => dispatch({ type: 'compare', pair, now: Date.now() });
export const setAlign = (align: 'calendar' | 'aligned') => dispatch({ type: 'setAlign', align });
export const clearFilter = () => dispatch({ type: 'clearFilter', now: Date.now() });
export const goTo = (index: number) => dispatch({ type: 'goTo', index, now: Date.now() });
export const zoomTimeline = (range: [number, number] | null) => dispatch({ type: 'zoomTimeline', range });
export const newSearch = () => dispatch({ type: 'newSearch' });
export const openRecent = (id: SearchId) => dispatch({ type: 'openRecent', id, now: Date.now() });
export const closeSearch = (id: SearchId) => dispatch({ type: 'closeSearch', id });
export const openLibrary = () => dispatch({ type: 'openLibrary' });

/** Creates a collection, optionally with a search in it, and returns its id. */
export function createCollection(name: string, opts: { search?: SearchId; open?: boolean } = {}): CollectionId {
  const id = newId();
  dispatch({ type: 'createCollection', id, name, ...opts, now: Date.now() });
  return id;
}
export const renameCollection = (id: CollectionId, name: string) => dispatch({ type: 'renameCollection', id, name, now: Date.now() });
export const deleteCollection = (id: CollectionId) => dispatch({ type: 'deleteCollection', id });
/** Moves a search into a collection, or out of all of them with null. */
export const moveToCollection = (search: SearchId, collection: CollectionId | null) => dispatch({ type: 'moveToCollection', search, collection, now: Date.now() });
export const openCollection = (id: CollectionId) => dispatch({ type: 'openCollection', id });
/** The page with every collection, as cards. */
export const openCollections = () => dispatch({ type: 'openCollections' });
/** The pinned collections' new order in the sidebar, after a drag. */
export const reorderPinned = (ids: CollectionId[]) => dispatch({ type: 'reorderPinned', ids });
/** Pins a collection to the sidebar, or unpins it. */
export const pinCollection = (id: CollectionId, pinned: boolean) => dispatch({ type: 'pinCollection', id, pinned, now: Date.now() });
/** Sets a collection's icon, its colour, or both. */
export const styleCollection = (id: CollectionId, style: { icon?: CollectionIcon; color?: CollectionColor }) => dispatch({ type: 'styleCollection', id, ...style, now: Date.now() });
/** How a collection's page orders its searches. */
export const sortCollection = (id: CollectionId, sort: CollectionSort) => dispatch({ type: 'sortCollection', id, sort });
/** Shows or hides the overview panel on collection pages. */
export const toggleCollectionPanel = () => dispatch({ type: 'toggleCollectionPanel' });
/** Opens a search and, in it, one of its entries: from a collection's overview or its timeline. */
export function openInSearch(search: SearchId, entry: NodeId) {
  const now = Date.now();
  dispatch({ type: 'openRecent', id: search, now });
  dispatch({ type: 'open', entry, now });
}
export const setSource = (id: string, on: boolean) => dispatch({ type: 'setSource', id, on });
export const openSettings = () => dispatch({ type: 'openSettings' });
export const openLegend = () => dispatch({ type: 'openLegend' });
export const closeOverlay = () => dispatch({ type: 'closeOverlay' });
export const setPanelWidth = (px: number) => dispatch({ type: 'setPanelWidth', px });
export const toggleSidebar = () => dispatch({ type: 'toggleSidebar' });
export const togglePanelWide = () => dispatch({ type: 'togglePanelWide' });
export const toggleLineage = () => dispatch({ type: 'toggleLineage' });
export const setDeepTab = (tab: DeepTab, open?: boolean) => dispatch({ type: 'setDeepTab', tab, open });
export const setLineageHeight = (px: number) => dispatch({ type: 'setLineageHeight', px });
/** The swap button: shows `main` in the main area for this topic. `auto` is what the data picks. */
export const swapLayout = (topic: NodeId, main: 'map' | 'reading', auto: 'map' | 'reading') => dispatch({ type: 'swapLayout', topic, main, auto });
export const setTheme = (theme: Theme) => dispatch({ type: 'setTheme', theme });
export const setPalette = (palette: Palette) => dispatch({ type: 'setPalette', palette });
export const setSections = (sections: SectionStyle) => dispatch({ type: 'setSections', sections });
export const setSidebarWidth = (px: number) => dispatch({ type: 'setSidebarWidth', px });

export async function toggleSave(entry: NodeId) {
  const s = store.getState();
  if (s.saved.some((x) => x.id === entry)) return dispatch({ type: 'unsave', id: entry });
  const e = await data().lite(entry, ctx());
  const v = currentView(s);
  if (!e) return;
  dispatch({ type: 'save', entry: { id: e.id, title: e.title, type: e.type, topic: v?.topic ?? (await data().homeTopic(entry)) }, now: Date.now() });
}

/** Opens a saved entry in its topic, as a new search. */
export function openSaved(x: { id: NodeId; topic: NodeId; title: string }) {
  const view: ViewState = { v: 2, topic: x.topic, ...(x.topic !== x.id ? { focus: x.id } : {}), filter: {} };
  dispatch({ type: 'searchStarted', id: newId(), query: x.title, title: x.title, view, now: Date.now() });
}

/** A shared or reloaded /s/<id> URL. */
export async function openFromUrl(sid: SearchId, view: ViewState) {
  const s = store.getState();
  const now = Date.now();
  if (s.searches.some((x) => x.id === sid)) {
    dispatch({ type: 'openRecent', id: sid, now });
    const c = currentSearch(store.getState());
    if (c && (view.topic || view.meanings || view.compare)) dispatch({ type: 'restore', view, now });
    return;
  }
  if (!view.topic && !view.meanings && !view.compare) return;
  const cmp = view.compare ? await data().compare(view.compare, ctx()) : null;
  let title = cmp ? cmp.title : view.meanings ? `“${view.meanings}”` : await titleOf(view.topic!);
  if (view.explore && view.filter.time && !view.filter.near) title = `${formatRange(view.filter.time)}, everywhere`;
  dispatch({ type: 'searchStarted', id: sid, query: view.term ?? title, title, view, now });
}
