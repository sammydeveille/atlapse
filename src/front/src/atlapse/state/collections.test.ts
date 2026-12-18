import { describe, expect, it } from 'vitest';
import { reducer } from './reducer';
import { initialState, type AppState } from './types';

const withCollection = (): AppState =>
  reducer(initialState(), { type: 'createCollection', id: 'c1', name: 'Post-Impressionism', now: 1 });

describe('collection icon and colour', () => {
  it('starts as the plain folder', () => {
    const c = withCollection().collections[0];
    expect(c.icon).toBeUndefined();
    expect(c.color).toBeUndefined();
  });

  it('sets the icon and the colour, each on its own', () => {
    let s = reducer(withCollection(), { type: 'styleCollection', id: 'c1', color: 'teal', now: 2 });
    s = reducer(s, { type: 'styleCollection', id: 'c1', icon: 'palette', now: 3 });
    expect(s.collections[0]).toMatchObject({ icon: 'palette', color: 'teal', updatedAt: 3 });
  });

  it('ignores an icon or colour it does not offer', () => {
    const s0 = withCollection();
    const s = reducer(s0, { type: 'styleCollection', id: 'c1', color: 'neon' as never, now: 2 });
    expect(s).toBe(s0);
  });
});

describe('collection overview panel', () => {
  it('is open by default and toggles', () => {
    const s = initialState();
    expect(s.prefs.collectionPanelOpen).toBe(true);
    const closed = reducer(s, { type: 'toggleCollectionPanel' });
    expect(closed.prefs.collectionPanelOpen).toBe(false);
    expect(reducer(closed, { type: 'toggleCollectionPanel' }).prefs.collectionPanelOpen).toBe(true);
  });

  it('keeps an older saved record (no setting yet) open', () => {
    const s = reducer(initialState(), { type: 'hydrate', state: { prefs: { theme: 'dark' } as AppState['prefs'] } });
    expect(s.prefs.collectionPanelOpen).toBe(true);
  });
});

describe('collection sort', () => {
  it('keeps the sort with the collection, without counting it as a change', () => {
    const s0 = withCollection();
    const s = reducer(s0, { type: 'sortCollection', id: 'c1', sort: { by: 'date', dir: 'asc' } });
    expect(s.collections[0].sort).toEqual({ by: 'date', dir: 'asc' });
    expect(s.collections[0].updatedAt).toBe(s0.collections[0].updatedAt);
  });
});

describe('pinning a collection to the sidebar', () => {
  it('starts unpinned, pins with the time it was pinned, and unpins', () => {
    const s0 = withCollection();
    expect(s0.collections[0].pinnedAt).toBeUndefined();
    const pinned = reducer(s0, { type: 'pinCollection', id: 'c1', pinned: true, now: 7 });
    expect(pinned.collections[0].pinnedAt).toBe(7);
    expect(pinned.collections[0].updatedAt).toBe(s0.collections[0].updatedAt);
    // Pinning again keeps its place in the pinned order.
    expect(reducer(pinned, { type: 'pinCollection', id: 'c1', pinned: true, now: 9 }).collections[0].pinnedAt).toBe(7);
    expect(reducer(pinned, { type: 'pinCollection', id: 'c1', pinned: false, now: 8 }).collections[0].pinnedAt).toBeUndefined();
  });

  it('opens the page with every collection', () => {
    expect(reducer(withCollection(), { type: 'openCollections' }).page).toBe('collections');
  });
});

describe('ordering pinned collections', () => {
  it('renumbers the pinned ones in the dragged order and leaves the rest unpinned', () => {
    let s = initialState();
    for (const [id, now] of [['a', 1], ['b', 2], ['c', 3], ['d', 4]] as const) s = reducer(s, { type: 'createCollection', id, name: id, now });
    for (const [id, now] of [['a', 10], ['b', 11], ['c', 12]] as const) s = reducer(s, { type: 'pinCollection', id, pinned: true, now });
    s = reducer(s, { type: 'reorderPinned', ids: ['c', 'a', 'b'] });
    const order = s.collections.filter((c) => c.pinnedAt).sort((x, y) => x.pinnedAt! - y.pinnedAt!).map((c) => c.id);
    expect(order).toEqual(['c', 'a', 'b']);
    expect(s.collections.find((c) => c.id === 'd')!.pinnedAt).toBeUndefined();
    // A collection pinned later goes to the end.
    s = reducer(s, { type: 'pinCollection', id: 'd', pinned: true, now: 20 });
    expect(s.collections.filter((c) => c.pinnedAt).sort((x, y) => x.pinnedAt! - y.pinnedAt!).map((c) => c.id)).toEqual(['c', 'a', 'b', 'd']);
  });
});
