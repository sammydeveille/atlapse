'use client';
// Hooks: the only way screens and ui/ reach state and data. They read the
// store, call the query factories and return plain data plus intents.
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useStore } from 'zustand';
import type { Filter, NodeId } from '../data/contract';
import { q } from '../data/queries';
import { offersLineage, showsCards, showsLineage } from '../domain/datafit';
import { formatRange } from '../domain/time';
import { collectionOf, currentSearch, currentView } from '../state/reducer';
import { store } from '../state/store';
import type { AppState, Collection, MainContent, PathStep, Search, SearchId, ViewState } from '../state/types';

export * as intents from '../state/actions';
export type { Collection, CollectionId, Search, SearchId, ViewState } from '../state/types';

export function useApp<T>(sel: (s: AppState) => T): T {
  return useStore(store, sel);
}

export const useView = (): ViewState | null => useApp(currentView);
export const useSearch = () => useApp(currentSearch);
export const useEnabledSources = () => useApp((s) => s.enabledSources);

/** The collection a search is in, or null. */
export const useCollectionOf = (search: SearchId | undefined): Collection | null => useApp((s) => (search ? collectionOf(s, search) : null));

/** The open collection and its searches, by last use. */
export function useOpenCollection(): { collection: Collection; searches: Search[] } | null {
  const id = useApp((s) => s.collectionId);
  const collections = useApp((s) => s.collections);
  const all = useApp((s) => s.searches);
  return useMemo(() => {
    const c = collections.find((x) => x.id === id);
    if (!c) return null;
    const ids = new Set(c.searches);
    return { collection: c, searches: all.filter((x) => ids.has(x.id)) };
  }, [id, collections, all]);
}

export function useSources() {
  return useQuery(q.sources()).data ?? [];
}

const toFilter = (v: ViewState): Filter => ({
  ...(v.filter.types?.length ? { types: v.filter.types } : {}),
  ...(v.filter.time ? { time: v.filter.time } : {}),
  ...(v.filter.near ? { near: { lon: v.filter.near.lon, lat: v.filter.near.lat, km: v.filter.near.km } } : {}),
});

/** The topic for the current view, with the view's filter applied (unless exploring). */
export function useTopic(v: ViewState | null) {
  const sources = useEnabledSources();
  const f = v && !v.explore ? toFilter(v) : {};
  return useQuery({ ...q.topic(v?.topic ?? '', f, sources), enabled: !!v?.topic, placeholderData: (prev) => (prev?.seed === v?.topic ? prev : undefined), refetchInterval: whilePending });
}

/** A topic built for the first time comes in parts (`pending`): ask again until it is complete. */
const whilePending = (query: { state: { data?: { pending?: boolean } } }) => (query.state.data?.pending ? 1500 : false);

/** The same topic without any filter: what the map and timeline frame. */
export function useTopicAll(seed: NodeId | undefined) {
  const sources = useEnabledSources();
  return useQuery({ ...q.topic(seed ?? '', {}, sources), enabled: !!seed, refetchInterval: whilePending });
}

export function useEntry(id: NodeId | undefined, topic: NodeId | undefined) {
  const sources = useEnabledSources();
  return useQuery({ ...q.entry(id ?? '', topic, sources), enabled: !!id, retry: false });
}

/**
 * The two strips. They are the slow reads (the server may go to Wikidata for
 * dozens of entries), so they wait for the entry itself and retry once only.
 */
export function useStrips(id: NodeId | undefined, ready = true) {
  const sources = useEnabledSources();
  const near = useQuery({ ...q.near(id ?? '', sources), enabled: !!id && ready, retry: 1 });
  const same = useQuery({ ...q.sameTime(id ?? '', sources), enabled: !!id && ready, retry: 1 });
  return { near: near.data, sameTime: same.data, nearState: near.status, sameState: same.status };
}

export function useConnections(id: NodeId | undefined, topic: NodeId | undefined, ready = true) {
  const sources = useEnabledSources();
  const r = useQuery({ ...q.connections(id ?? '', topic, sources), enabled: !!id && ready, retry: 1 });
  return { groups: r.data ?? [], status: r.status };
}

export function useExplore(v: ViewState | null) {
  const sources = useEnabledSources();
  return useQuery({ ...q.explore(v ? toFilter(v) : {}, sources), enabled: !!v?.explore });
}

export function useSuggest(term: string) {
  const sources = useEnabledSources();
  return useQuery({ ...q.suggest(term, sources), placeholderData: (prev) => prev }).data ?? [];
}

export function useLinkPreview(link: string | null, topic: NodeId | undefined) {
  const sources = useEnabledSources();
  return useQuery({ ...q.link(link ?? '', topic, sources), enabled: !!link }).data ?? null;
}

/**
 * Prefetch on intent: hovering for 150 ms fetches the entry. Only the entry:
 * the strips are heavy, and fetching them for every row the pointer crosses
 * crowded out the reads the panel was waiting for.
 */
export function usePrefetch() {
  const qc = useQueryClient();
  const sources = useEnabledSources();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const start = useCallback(
    (id: NodeId, topic?: NodeId) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        void qc.prefetchQuery(q.entry(id, topic, sources));
      }, 150);
    },
    [qc, sources],
  );
  const cancel = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return { start, cancel };
}

export type PathSegment = { index: number; label: string; sep: 'none' | 'chevron' | 'dot' | 'cross'; current: boolean };

const TYPE_WORD: Record<string, string> = { person: 'People', event: 'Events', work: 'Works', place: 'Places', idea: 'Ideas' };

/** The header path, derived from the search's steps (never stored). */
export function usePath(): PathSegment[] {
  const search = useSearch();
  const sources = useEnabledSources();
  const steps = search?.path ?? [];
  const ids = useMemo(() => [...new Set(steps.flatMap((s) => [s.view.topic, s.view.focus]).filter((x): x is string => !!x))], [steps]);
  const titles = useQueries({ queries: ids.map((id) => q.lite(id, sources)) });
  const title = (id?: string) => (id ? titles[ids.indexOf(id)]?.data?.title ?? '…' : '');
  const pairs = useMemo(() => [...new Set(steps.map((s) => s.view.compare).filter((x): x is string => !!x))], [steps]);
  const pairTitles = useQueries({ queries: pairs.map((id) => q.compare(id, sources)) });
  return steps.map((s: PathStep, i): PathSegment => {
    const v = s.view;
    const prev = steps[i - 1]?.view;
    let label: string;
    let sep: PathSegment['sep'] = i === 0 ? 'none' : 'chevron';
    if (v.compare) label = pairTitles[pairs.indexOf(v.compare)]?.data?.title ?? '…';
    else if (v.meanings) label = `“${v.meanings}”`;
    else if (v.explore && v.filter.near) label = v.filter.near.name ? `${v.filter.near.name} · all dates` : 'What happened here';
    else if (v.explore && v.filter.time) label = `${formatRange(v.filter.time)} · everywhere`;
    else if (v.focus && v.focus !== v.topic) label = title(v.focus);
    else if (!v.focus && (v.filter.types?.length || v.filter.time) && prev?.topic === v.topic) {
      label = [v.filter.types?.map((t) => TYPE_WORD[t]).join(', '), v.filter.time && formatRange(v.filter.time)].filter(Boolean).join(' · ');
      sep = 'dot';
    } else label = title(v.topic);
    if (s.via) sep = 'cross';
    return { index: i, label, sep, current: i === steps.length - 1 };
  });
}

/** The topic's lineage (ideas in time and the links between them), and whether it is worth a tab. */
export function useLineage(seed: NodeId | undefined) {
  const sources = useEnabledSources();
  const all = useTopicAll(seed).data;
  const offered = offersLineage(all?.members);
  // Asked only once the topic has enough dated ideas: on live data it reads many articles.
  const r = useQuery({ ...q.lineage(seed ?? '', sources), enabled: !!seed && offered, retry: 1, staleTime: 30 * 60_000 });
  return { lineage: r.data, available: offered, status: r.status, drawable: showsLineage(r.data) || (r.data?.links.length ?? 0) > 0 };
}

/**
 * The Works view beside the lineage: the open person's dated works (or the
 * topic's, when it is a person and nothing is open). Asked as soon as a
 * person is open, so the tab can show only when there is something to draw.
 */
export function useWorks(v: ViewState | null) {
  const sources = useEnabledSources();
  const id = v ? v.focus ?? v.topic ?? null : null;
  const who = useEntryLite(id, v?.topic);
  const person = who?.type === 'person';
  const r = useQuery({ ...q.works(id ?? '', sources), enabled: !!id && person, retry: 1 });
  const items = r.data?.items ?? [];
  // Each work is already a light entry: hovering one needs no second read.
  const client = useQueryClient();
  const data = r.data;
  useEffect(() => { for (const w of data?.items ?? []) client.setQueryData(q.lite(w.id, sources).queryKey, w); }, [data, client, sources]);
  return { works: r.data, who: person ? who : null, status: r.status, pending: person && r.status === 'pending', available: person && r.status === 'success' && items.length >= WORKS_MIN };
}
/** Fewer works than this read better as Connections than as a view of their own. */
const WORKS_MIN = 3;

/** `swappable`: the swap control shows only where reading first can apply. */
export type MainChoice = { main: MainContent; auto: MainContent; overridden: boolean; reason: string; swappable: boolean };

/**
 * What the main area shows: always the map (or cards) by default, with the
 * reading in the panel. The reader's swap puts the reading in the middle for
 * the topic. (Picking it from the data felt counter-intuitive, 13 Dec.)
 */
export function useMainContent(v: ViewState | null): MainChoice {
  const all = useTopicAll(v?.topic).data;
  const override = useApp((s) => s.layout);
  const cards = all ? showsCards(all.stats.placedShare) : false;
  // Only an open entry can swap. Cards topics keep their cards.
  const eligible = !!v?.focus && !v.explore && !v.meanings && !v.compare && !cards;
  const own = eligible && override && override.topic === v?.topic ? override.main : null;
  return { main: own ?? 'map', auto: 'map', overridden: !!own, reason: '', swappable: eligible };
}

/** A short entry for a hover card: from the topic when it is a member, else asked for on its own. */
export function useEntryLite(id: NodeId | null, topic: NodeId | undefined) {
  const sources = useEnabledSources();
  const all = useTopicAll(topic).data;
  const known = id ? all?.members.find((m) => m.id === id) : undefined;
  const r = useQuery({ ...q.lite(id ?? '', sources), enabled: !!id && !known });
  return known ?? (id ? r.data ?? null : null);
}

/** A comparison (compare-design.md): the pair, and the axis it is read on now. */
export function useCompare(v: ViewState | null) {
  const sources = useEnabledSources();
  const r = useQuery({ ...q.compare(v?.compare ?? '', sources), enabled: !!v?.compare });
  const c = r.data ?? null;
  const align: 'calendar' | 'aligned' = c && c.mode !== 'figures' ? v?.align ?? (c.startAligned ? 'aligned' : 'calendar') : 'calendar';
  return { compare: c, align, status: r.status };
}

/** The things worth comparing an entry with. */
export function useComparePartners(id: NodeId | undefined) {
  const sources = useEnabledSources();
  return useQuery({ ...q.comparePartners(id ?? '', sources), enabled: !!id }).data ?? [];
}
