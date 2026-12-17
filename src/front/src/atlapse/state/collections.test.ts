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
