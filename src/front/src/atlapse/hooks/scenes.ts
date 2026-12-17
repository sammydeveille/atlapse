'use client';
// Derives the map and timeline scenes, and the two data-fit decisions, from
// the view and its data. Nothing here is stored.
import { useEffect, useMemo, useState } from 'react';
import type { EntryLite, Hinge } from '../data/contract';
import { showsCards, showsTimeline } from '../domain/datafit';
import { bboxOf } from '../domain/geo';
import { timeAnchor } from '../domain/time';
import type { MapMark, MapScene } from '../map/scene';
import type { TimelineMark, TimelineScene } from '../timeline/TimelineEngine';
import type { PaletteName, ThemeName } from '../tokens';
import { useApp, useCompare, useEntry, useExplore, useSearch, useStrips, useTopic, useTopicAll, useView } from './index';
import { data } from '../data/source';

const mark = (e: EntryLite, label = false): MapMark | null =>
  e.place ? { id: e.id, type: e.type, title: e.title, lon: e.place.lon, lat: e.place.lat, importance: e.importance, label } : null;
const tmark = (e: EntryLite, faded = false): TimelineMark | null =>
  e.time ? { id: e.id, type: e.type, t: timeAnchor(e.time), title: e.title, faded } : null;
const notNull = <T,>(x: T | null): x is T => x !== null;

function padRange(a: number, b: number): [number, number] {
  const span = Math.max(4, b - a);
  return [a - span * 0.06, b + span * 0.06];
}

/** The time filter's whole years as the stretch of timeline they cover: 1789–1799 runs to the end of 1799. */
const yearsShown = (t: [number, number]): [number, number] => [t[0], t[1] + 1];
const union = (a: [number, number], b: [number, number]): [number, number] => [Math.min(a[0], b[0]), Math.max(a[1], b[1])];

export function useResolvedTheme(): ThemeName {
  const pref = useApp((s) => s.prefs.theme);
  const [systemDark, setSystemDark] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSystemDark(mq.matches);
    const on = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return pref === 'system' ? (systemDark ? 'dark' : 'light') : pref;
}

export function usePalette(): PaletteName {
  return useApp((s) => s.prefs.palette) ?? 'folio';
}

/** The hinge for the current step when it is a crossing that landed on the target. */
export function useHinge(): Hinge | null {
  const search = useSearch();
  const sources = useApp((s) => s.enabledSources);
  const step = search?.path[search.path.length - 1];
  const via = step?.via;
  const [h, setH] = useState<Hinge | null>(null);
  useEffect(() => {
    let live = true;
    if (!via) setH(null);
    else void data().hinge(via, { sources }).then((x) => live && setH(x));
    return () => { live = false; };
  }, [via, sources]);
  return h;
}

export function useScenes() {
  const v = useView();
  const theme = useResolvedTheme();
  const palette = usePalette();
  const page = useApp((s) => s.page);
  const topic = useTopic(v).data;
  const all = useTopicAll(v?.topic).data;
  const entry = useEntry(v?.focus, v?.topic).data;
  const strips = useStrips(v?.focus && !v.explore ? v.focus : undefined, !!entry);
  const explore = useExplore(v).data;
  const hinge = useHinge();
  const { compare } = useCompare(v);

  return useMemo(() => {
    const base = { theme, palette, interactive: true, light: [] as MapMark[], emphasis: {} as MapScene['emphasis'] };
    let map: MapScene;
    let timeline: TimelineScene | null = null;
    let cards: EntryLite[] | null = null;
    const dark = theme === 'dark';

    if (!v || page === 'library') {
      map = { ...base, marks: [], camera: { kind: 'idleSpin' }, cameraKey: 'start', interactive: false };
      return { map, timeline, cards };
    }
    if (v.compare) {
      // Two things side by side: A's places solid, B's light, the strongest hinge ringed in clay.
      // The timeline is drawn by the Threads drawer instead (compare-design.md §3).
      if (!compare) {
        map = { ...base, marks: [], camera: { kind: 'idleSpin' }, cameraKey: 'cmp-loading', interactive: false };
        return { map, timeline, cards };
      }
      // Labels only where they won't pile up: the hinge's place, and places far from it.
      const h = compare.hinges.find((x) => x.lonLat);
      const far = (r: { lon: number; lat: number }) => !h?.lonLat || Math.hypot(r.lon - h.lonLat[0], (r.lat - h.lonLat[1]) * 1.4) > 18;
      const markOf = (side: 'a' | 'b') => compare.rows.filter((r) => r[side].length).map((r): MapMark => ({
        id: `cmp:${side}:${r.place}`, type: compare.mode === 'figures' ? 'place' : compare[side].type, title: r.place,
        lon: r.lon, lat: r.lat, importance: r.a.length && r.b.length ? 0.9 : 0.5,
        label: (side === 'a' || !r.a.length) && (r.place === h?.place || far(r)),
      }));
      const pts = compare.rows.map((r) => ({ lon: r.lon, lat: r.lat }));
      map = {
        ...base,
        marks: markOf('a'),
        light: markOf('b'),
        emphasis: h?.lonLat ? { hinge: { lonLat: h.lonLat, label: h.label } } : {},
        camera: { kind: 'fit', bbox: bboxOf(pts)!, maxZoom: 5 },
        cameraKey: `cmp:${compare.id}`,
      };
      return { map, timeline, cards };
    }
    if (v.meanings) {
      map = { ...base, marks: [], camera: { kind: 'center', lonLat: [30, 15], zoom: 1 }, cameraKey: `m:${v.meanings}`, interactive: false };
      return { map, timeline, cards };
    }

    if (v.explore && explore) {
      const marks = explore.items.map((e, i) => mark(e, i < 6)).filter(notNull);
      const near = v.filter.near;
      const camera: MapScene['camera'] = near
        ? { kind: 'center', lonLat: [near.lon, near.lat], zoom: 7.6 }
        : explore.bbox ? { kind: 'fit', bbox: explore.bbox, maxZoom: 5 } : { kind: 'center', lonLat: [10, 30], zoom: 1.2 };
      map = { ...base, marks, emphasis: { circle: near, open: undefined }, camera, cameraKey: `x:${JSON.stringify(v.filter)}` };
      const tm = explore.items.map((e) => tmark(e)).filter(notNull);
      if (tm.length) {
        const ts = tm.map((m) => m.t);
        const range = v.timelineRange ?? (v.filter.time && !near ? padRange(v.filter.time[0], v.filter.time[1]) : padRange(Math.min(...ts), Math.max(...ts)));
        const home = padRange(Math.min(...ts), Math.max(...ts));
        timeline = { range, full: union(range, home), home, filtered: !!v.filter.time, marks: tm, light: [], dark };
      }
      return { map, timeline, cards };
    }

    if (!topic || !all) {
      map = { ...base, marks: [], camera: { kind: 'idleSpin' }, cameraKey: 'loading', interactive: false };
      return { map, timeline, cards };
    }

    const filteredIds = new Set(topic.members.map((m) => m.id));
    const nothingToMap = showsCards(all.stats.placedShare);
    const dated = showsTimeline(all.stats.datedShare);

    if (v.focus && entry) {
      const others = all.members.map((e) => mark(e)).filter(notNull);
      const self = mark(entry, true);
      const light = (strips.sameTime?.items ?? []).map((e) => mark(e, true)).filter(notNull);
      const landed = !!hinge && v.focus === v.topic;
      let camera: MapScene['camera'];
      if (landed && hinge) {
        const pts = [...all.members.filter((m) => m.place).map((m) => m.place!), { lon: hinge.lonLat[0], lat: hinge.lonLat[1] }];
        camera = { kind: 'fit', bbox: bboxOf(pts)!, maxZoom: 5 };
      } else if (self) camera = { kind: 'center', lonLat: [self.lon, self.lat], zoom: 4.2 };
      else camera = all.stats.bbox ? { kind: 'fit', bbox: all.stats.bbox } : { kind: 'center', lonLat: [10, 30], zoom: 1.2 };
      map = {
        ...base,
        marks: self ? [...others.filter((m) => m.id !== self.id), self] : others,
        light: landed ? [] : light,
        emphasis: { open: entry.id, fadeOthers: true, ...(landed && hinge ? { hinge: { lonLat: hinge.lonLat, label: hinge.label } } : {}) },
        camera,
        cameraKey: `e:${v.topic}:${entry.id}:${landed}`,
        crossing: landed,
      };
      if (dated || entry.time) {
        const here = (strips.near?.items ?? []).map((e) => tmark(e)).filter(notNull);
        const members = all.members.map((e) => tmark(e, e.id !== entry.id)).filter(notNull);
        const pts = [...here.map((m) => m.t), ...(entry.time ? [entry.time.y, entry.time.y2 ?? entry.time.y] : [])];
        const membersT = members.map((m) => m.t);
        let whole: [number, number];
        if (landed && hinge) whole = padRange(Math.min(...membersT, hinge.year), Math.max(...membersT, hinge.year));
        else if (pts.length) whole = padRange(Math.min(...pts, ...membersT), Math.max(...pts, ...membersT));
        else whole = padRange(Math.min(...membersT), Math.max(...membersT));
        // An entry opened inside a bracket keeps it.
        const range = v.timelineRange ?? (v.filter.time ? yearsShown(v.filter.time) : whole);
        timeline = {
          range,
          full: union(range, whole),
          home: whole,
          filtered: !!v.filter.time,
          marks: members,
          light: landed ? [] : here,
          ring: entry.time && !landed ? timeAnchor(entry.time) : undefined,
          span: landed && entry.time?.y2 !== undefined ? [entry.time.y, entry.time.y2] : undefined,
          hinge: landed && hinge ? { year: hinge.year + 0.5, label: hinge.label } : undefined,
          dark,
        };
      }
      if (nothingToMap) cards = all.members;
      return { map, timeline, cards };
    }

    // Topic summary (S2), with any type chip or time bracket applied.
    const marks = all.members.filter((m) => filteredIds.has(m.id)).map((e, i) => mark(e, i < 6)).filter(notNull);
    const bbox = topic.stats.bbox ?? all.stats.bbox;
    map = {
      ...base,
      marks,
      camera: bbox ? { kind: 'fit', bbox, maxZoom: 6 } : { kind: 'center', lonLat: [10, 30], zoom: 1.2 },
      cameraKey: `t:${v.topic}:${(v.filter.types ?? []).join(',')}:${v.filter.time?.join('-') ?? ''}`,
    };
    if (dated) {
      const tm = all.members.map((e) => tmark(e, !filteredIds.has(e.id))).filter(notNull);
      const ts = tm.map((m) => m.t);
      const whole = padRange(Math.min(...ts), Math.max(...ts));
      // The bracket is the time filter: the timeline shows exactly its years.
      const range = v.filter.time ? yearsShown(v.filter.time) : v.timelineRange ?? whole;
      timeline = { range, full: union(range, whole), home: whole, filtered: !!v.filter.time, marks: tm, light: [], dark };
    }
    if (nothingToMap) cards = topic.members;
    return { map, timeline, cards };
  }, [v, page, theme, palette, topic, all, entry, strips.near, strips.sameTime, explore, hinge, compare]);
}
