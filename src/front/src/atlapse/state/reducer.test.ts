import { describe, expect, it } from 'vitest';
import { currentSearch, currentView, reducer, type Event } from './reducer';
import { initialState, type AppState, type ViewState } from './types';
import { collectionIdFromPath, decodeView, encodeView, urlFor } from './url';

const run = (events: Event[], s: AppState = initialState()) => events.reduce(reducer, s);
const start = (topic = 'vincent'): Event => ({ type: 'searchStarted', id: 's1', query: 'van gogh', title: 'Vincent van Gogh', view: { v: 2, topic, filter: {} }, now: 1 });
const labels = (s: AppState) => currentSearch(s)!.path.map((p) => [p.view.topic, p.view.focus ?? '', p.view.filter.types?.join(',') ?? '', p.view.filter.time?.join('-') ?? ''].join('|'));

describe('reducer', () => {
  it('starts a search on its topic', () => {
    const s = run([start()]);
    expect(currentView(s)?.topic).toBe('vincent');
    expect(s.searches).toHaveLength(1);
  });

  it('opening another entry in the same topic replaces the entry step', () => {
    const s = run([start(), { type: 'open', entry: 'starry', now: 2 }, { type: 'open', entry: 'sunfl', now: 3 }]);
    expect(labels(s)).toEqual(['vincent|||', 'vincent|sunfl||']);
  });

  it('following a link that leaves the topic records via', () => {
    const s = run([start(), { type: 'open', entry: 'starry', now: 2 }, { type: 'follow', link: 'p:starry>hokusai', topic: 'hokusai', entry: 'hokusai', out: true, now: 3 }]);
    const path = currentSearch(s)!.path;
    expect(path).toHaveLength(3);
    expect(path[2].via).toBe('p:starry>hokusai');
    expect(path[2].view.topic).toBe('hokusai');
  });

  it('loop rule: crossing back into a topic on the path cuts the path back to it', () => {
    const s = run([
      start(),
      { type: 'open', entry: 'starry', now: 2 },
      { type: 'follow', link: 'p:starry>hokusai', topic: 'hokusai', entry: 'hokusai', out: true, now: 3 },
      { type: 'follow', link: 'p:hokusai>japon', topic: 'vincent', entry: 'japon', out: true, now: 4 },
    ]);
    expect(labels(s)).toEqual(['vincent|||', 'vincent|starry||', 'vincent|japon||']);
    expect(currentSearch(s)!.path.every((p) => !p.via)).toBe(true);
  });

  it('goTo restores the exact view', () => {
    const s1 = run([start(), { type: 'setTypes', types: ['work'], now: 2 }, { type: 'open', entry: 'starry', now: 3 }]);
    const before = currentSearch(s1)!.path[1].view;
    const s2 = reducer(s1, { type: 'goTo', index: 1, now: 4 });
    expect(currentView(s2)).toEqual(before);
    expect(currentSearch(s2)!.path).toHaveLength(2);
  });

  it('browser Back equals goTo(previous)', () => {
    const s1 = run([start(), { type: 'open', entry: 'starry', now: 2 }]);
    const back = reducer(s1, { type: 'goTo', index: 0, now: 3 });
    expect(currentView(back)).toEqual(currentSearch(s1)!.path[0].view);
  });

  it('Settings never clears the view', () => {
    const s1 = run([start(), { type: 'open', entry: 'starry', now: 2 }]);
    const s2 = run([{ type: 'openSettings' }, { type: 'setSource', id: 'moma', on: false }, { type: 'closeOverlay' }], s1);
    expect(currentView(s2)).toEqual(currentView(s1));
  });

  it('panel width survives every event except setPanelWidth', () => {
    const s1 = run([start(), { type: 'setPanelWidth', px: 500 }]);
    const s2 = run([{ type: 'open', entry: 'starry', now: 2 }, { type: 'newSearch' }, { type: 'openSettings' }, { type: 'toggleSidebar' }], s1);
    expect(s2.prefs.panelWidth).toBe(500);
    expect(reducer(s2, { type: 'setPanelWidth', px: 9999 }).prefs.panelWidth).toBe(760);
  });

  it('the timeline bracket is the time filter: one step, moved in place, Reset goes back', () => {
    const s1 = run([start(), { type: 'bracket', range: [1885.6, 1889.2], now: 2 }]);
    expect(labels(s1)).toEqual(['vincent|||', 'vincent|||1886-1888']);
    const s2 = run([{ type: 'bracket', range: [1887.4, 1891], now: 3 }, { type: 'bracket', range: [1888, 1892], now: 4 }], s1);
    expect(labels(s2)).toEqual(['vincent|||', 'vincent|||1888-1891']);
    const s3 = reducer(s2, { type: 'bracket', range: null, now: 5 });
    expect(labels(s3)).toEqual(['vincent|||']);
  });

  it('on an open entry the bracket only frames the timeline', () => {
    const s1 = run([start(), { type: 'open', entry: 'starry', now: 2 }, { type: 'bracket', range: [1880, 1890], now: 3 }]);
    expect(currentView(s1)?.focus).toBe('starry');
    expect(currentView(s1)?.filter.time).toBeUndefined();
    expect(currentView(s1)?.timelineRange).toEqual([1880, 1890]);
  });

  it('Reset on an entry opened inside a bracket goes back to every year in one go', () => {
    const s1 = run([start(), { type: 'bracket', range: [1886, 1889], now: 2 }, { type: 'open', entry: 'starry', now: 3 }, { type: 'bracket', range: [1887, 1888], now: 4 }]);
    expect(currentView(s1)?.filter.time).toEqual([1886, 1888]);
    const s2 = reducer(s1, { type: 'bracket', range: null, now: 5 });
    expect(currentView(s2)?.focus).toBe('starry');
    expect(currentView(s2)?.timelineRange).toBeUndefined();
    expect(currentView(s2)?.filter.time).toBeUndefined();
  });

  it('a filter change adds a path step, and a second one replaces it', () => {
    const s1 = run([start(), { type: 'setTypes', types: ['work'], now: 2 }]);
    expect(labels(s1)).toEqual(['vincent|||', 'vincent||work|']);
    const s2 = reducer(s1, { type: 'brush', range: [1886, 1888], now: 3 });
    expect(labels(s2)).toEqual(['vincent|||', 'vincent||work|1886-1888']);
  });

  it('× closes the entry, then clears the type chip, then the time range', () => {
    let s = run([start(), { type: 'brush', range: [1886, 1888], now: 2 }, { type: 'setTypes', types: ['work'], now: 3 }, { type: 'open', entry: 'starry', now: 4 }]);
    s = reducer(s, { type: 'closeEntry', now: 5 });
    expect(currentView(s)?.focus).toBeUndefined();
    expect(currentView(s)?.filter.types).toEqual(['work']);
    s = reducer(s, { type: 'closeEntry', now: 6 });
    expect(currentView(s)?.filter.types).toBeUndefined();
    expect(currentView(s)?.filter.time).toEqual([1886, 1888]);
    s = reducer(s, { type: 'closeEntry', now: 7 });
    expect(currentView(s)?.filter.time).toBeUndefined();
  });

  it('Show all turns the strip into the scope as a new step, and × returns', () => {
    let s = run([start(), { type: 'open', entry: 'starry', now: 2 }, { type: 'showAll', filter: { near: { lon: 4.83, lat: 43.79, km: 50, name: 'Saint-Rémy' } }, now: 3 }]);
    expect(currentView(s)?.explore).toBe(true);
    expect(currentSearch(s)!.path).toHaveLength(3);
    s = reducer(s, { type: 'closeEntry', now: 4 });
    expect(currentView(s)?.focus).toBe('starry');
  });

  it('moving the map click point replaces the previous click', () => {
    const s = run([start('age_rev'), { type: 'clickMap', near: { lon: -72, lat: 19, km: 50 }, now: 2 }, { type: 'clickMap', near: { lon: 2, lat: 48, km: 50 }, now: 3 }]);
    expect(currentSearch(s)!.path).toHaveLength(2);
    expect(currentView(s)?.filter.near?.lon).toBe(2);
  });

  it('Recents are ordered by last use', () => {
    const second: Event = { type: 'searchStarted', id: 's2', query: 'rev', title: 'Age of Revolutions', view: { v: 2, topic: 'age_rev', filter: {} }, now: 5 };
    const s = run([start(), second, { type: 'openRecent', id: 's1', now: 9 }]);
    expect(s.searches.map((x) => x.id)).toEqual(['s1', 's2']);
    expect(s.currentId).toBe('s1');
  });

  it('closing a search removes it; closing the open one leaves a new empty search', () => {
    const second: Event = { type: 'searchStarted', id: 's2', query: 'rev', title: 'Age of Revolutions', view: { v: 2, topic: 'age_rev', filter: {} }, now: 5 };
    const other = run([start(), second, { type: 'closeSearch', id: 's1' }]);
    expect(other.searches.map((x) => x.id)).toEqual(['s2']);
    expect(other.currentId).toBe('s2');
    const open = run([start(), second, { type: 'closeSearch', id: 's2' }]);
    expect(open.currentId).toBeNull();
  });
});

describe('url codec', () => {
  it('round-trips a view', () => {
    const v: ViewState = { v: 2, topic: 'vincent', focus: 'starry', filter: { types: ['work'], time: [1886, 1888] } };
    expect(decodeView(encodeView(v))).toEqual(v);
  });
  it('accepts old prototype keys', () => {
    const v = decodeView('focus=starry&from=1880&to=1890&t=vincent');
    expect(v.focus).toBe('starry');
    expect(v.filter.time).toEqual([1880, 1890]);
  });
  it('the panel toggles between its narrow and wide widths', () => {
    const wide = run([{ type: 'togglePanelWide' }]);
    expect(wide.prefs.panelWidth).toBe(640);
    expect(run([{ type: 'togglePanelWide' }], wide).prefs.panelWidth).toBe(420);
    // A width left over from an older drag goes back to narrow first.
    const odd = { ...initialState(), prefs: { ...initialState().prefs, panelWidth: 500 } };
    expect(run([{ type: 'togglePanelWide' }], odd).prefs.panelWidth).toBe(420);
  });

  it('resizing keeps the minimums: panel width and lineage height', () => {
    expect(run([{ type: 'setPanelWidth', px: 100 }]).prefs.panelWidth).toBe(360);
    expect(run([{ type: 'setPanelWidth', px: 2000 }]).prefs.panelWidth).toBe(760);
    expect(run([{ type: 'setLineageHeight', px: 50 }]).prefs.lineageHeight).toBe(220);
    expect(run([{ type: 'setLineageHeight', px: 480.4 }]).prefs.lineageHeight).toBe(480);
    expect(run([{ type: 'setLineageHeight', px: 5000 }]).prefs.lineageHeight).toBe(760);
  });

  it('opening the lineage puts a wide panel back to narrow, closing it leaves the width', () => {
    const s = run([{ type: 'togglePanelWide' }, { type: 'toggleLineage' }]);
    expect(s.prefs.lineageOpen).toBe(true);
    expect(s.prefs.panelWidth).toBe(420);
    const closed = run([{ type: 'togglePanelWide' }, { type: 'toggleLineage' }], s);
    expect(closed.prefs.lineageOpen).toBe(false);
    expect(closed.prefs.panelWidth).toBe(640);
  });

  it('swapping overrides the automatic layout for the topic, and swapping back drops it', () => {
    const s = run([start(), { type: 'swapLayout', topic: 'vincent', main: 'reading', auto: 'map' }]);
    expect(s.layout).toEqual({ topic: 'vincent', main: 'reading' });
    expect(run([{ type: 'swapLayout', topic: 'vincent', main: 'map', auto: 'map' }], s).layout).toBeNull();
  });
});

describe('palette', () => {
  it('defaults to Folio, can be changed, and survives a hydrate from older saved prefs', () => {
    expect(initialState().prefs.palette).toBe('folio');
    const s = reducer(initialState(), { type: 'setPalette', palette: 'rubric' });
    expect(s.prefs.palette).toBe('rubric');
    const { palette: _drop, ...old } = initialState().prefs;
    const h = reducer(initialState(), { type: 'hydrate', state: { prefs: old as AppState['prefs'] } });
    expect(h.prefs.palette).toBe('folio');
  });
});

describe('sidebar width and type filter style', () => {
  it('clamps the sidebar between its narrow and full width, and saves the filter style', () => {
    expect(initialState().prefs.sidebarWidth).toBe(232);
    expect(reducer(initialState(), { type: 'setSidebarWidth', px: 50 }).prefs.sidebarWidth).toBe(168);
    expect(reducer(initialState(), { type: 'setSidebarWidth', px: 900 }).prefs.sidebarWidth).toBe(232);
    expect(initialState().prefs.sections).toBe('tags');
    expect(reducer(initialState(), { type: 'setSections', sections: 'tabs' }).prefs.sections).toBe('tabs');
  });

  describe('collections', () => {
    const make = (id = 'c1', search?: string): Event => ({ type: 'createCollection', id, name: '  Van Gogh   research ', search, now: 5 });

    it('creates a collection with a clean name, and can open it', () => {
      const s = run([{ ...make(), open: true } as Event]);
      expect(s.collections).toEqual([{ id: 'c1', name: 'Van Gogh research', searches: [], createdAt: 5, updatedAt: 5 }]);
      expect(s.page).toBe('collection');
      expect(s.collectionId).toBe('c1');
    });

    it('ignores an empty name', () => {
      expect(run([{ type: 'createCollection', id: 'c1', name: '   ', now: 1 }]).collections).toHaveLength(0);
    });

    it('a search is in at most one collection, and moving it takes it out of the other', () => {
      const s = run([start(), make('c1', 's1'), make('c2'), { type: 'moveToCollection', search: 's1', collection: 'c2', now: 7 }]);
      expect(s.collections.find((c) => c.id === 'c1')!.searches).toEqual([]);
      expect(s.collections.find((c) => c.id === 'c2')!.searches).toEqual(['s1']);
      expect(s.collections[0].id).toBe('c2');
      const out = run([{ type: 'moveToCollection', search: 's1', collection: null, now: 8 }], s);
      expect(out.collections.every((c) => c.searches.length === 0)).toBe(true);
      expect(out.searches).toHaveLength(1);
    });

    it('a search started from a collection joins it', () => {
      const s = run([make(), { ...start(), collection: 'c1' } as Event]);
      expect(s.collections[0].searches).toEqual(['s1']);
      expect(s.page).toBe('search');
    });

    it('closing a search takes it out of its collection', () => {
      const s = run([start(), make('c1', 's1'), { type: 'closeSearch', id: 's1' }]);
      expect(s.collections[0].searches).toEqual([]);
    });

    it('deleting a collection keeps its searches in Recents and leaves its page', () => {
      const s = run([start(), { ...make('c1', 's1'), open: true } as Event, { type: 'deleteCollection', id: 'c1' }]);
      expect(s.collections).toHaveLength(0);
      expect(s.searches.map((x) => x.id)).toEqual(['s1']);
      expect(s.page).toBe('search');
      expect(s.collectionId).toBeNull();
    });

    it('renames, and opening an unknown collection does nothing', () => {
      const s = run([make(), { type: 'renameCollection', id: 'c1', name: 'Japonisme', now: 9 }]);
      expect(s.collections[0].name).toBe('Japonisme');
      expect(run([{ type: 'openCollection', id: 'nope' }], s).page).toBe('search');
    });

    it('collection URLs round-trip', () => {
      expect(collectionIdFromPath(urlFor('collection', 'ab12'))).toBe('ab12');
    });
  });
});

