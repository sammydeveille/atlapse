import { describe, expect, it } from 'vitest';
import { COMPARES } from '../../fixtures/compares';
import { pairFor } from '../data/stub';
import { reducer } from './reducer';
import { initialState } from './types';
import { crossings, orderRows, prefersAligned } from '../domain/compare';

describe('compare', () => {
  it('opens aligned only when the calendar overlap is tiny', () => {
    expect(prefersAligned([1926, 1991], [1926, 1967])).toBe(false);
    expect(prefersAligned([2019.9, 2023.3], [1346.5, 1353])).toBe(true);
    for (const c of COMPARES) if (c.mode !== 'figures') expect(c.startAligned).toBe(prefersAligned(c.a.span, c.b.span));
  });

  it('puts places both reached between the places only one reached', () => {
    const rows = orderRows(COMPARES[0], 'calendar').map((r) => r.group);
    expect(rows).toEqual([...rows].sort((x, y) => ['a', 'both', 'b'].indexOf(x) - ['a', 'both', 'b'].indexOf(y)));
    expect(rows).toContain('both');
  });

  it('finds where two series cross', () => {
    expect(crossings(COMPARES[3].series!)).toEqual([2003, 2012, 2019]);
  });

  it('reads a typed pair in either order, and nothing else', () => {
    expect(pairFor('covid vs plague')).toBe('covid~plague');
    expect(pairFor('Engels and Marx')).toBe('marx~engels');
    expect(pairFor('Boeing / Airbus')).toBe('boeing~airbus');
    expect(pairFor('Miles Davis and Coltrane')).toBe('miles~coltrane');
    expect(pairFor('Marx and Coltrane')).toBeNull();
    expect(pairFor('Vincent van Gogh')).toBeNull();
  });

  it('is a path step, and closing it goes back to where it started', () => {
    let s = reducer(initialState(), { type: 'searchStarted', id: 's', query: 'Jazz', title: 'Jazz', view: { v: 2, topic: 'jazz', focus: 'miles', filter: {} }, now: 1 });
    s = reducer(s, { type: 'compare', pair: 'miles~coltrane', now: 2 });
    expect(s.searches[0].path).toHaveLength(2);
    expect(s.searches[0].path[1].view).toMatchObject({ topic: 'jazz', focus: 'miles', compare: 'miles~coltrane' });
    s = reducer(s, { type: 'setAlign', align: 'aligned' });
    expect(s.searches[0].path).toHaveLength(2);
    expect(s.searches[0].path[1].view.align).toBe('aligned');
    s = reducer(s, { type: 'closeEntry', now: 3 });
    expect(s.searches[0].path).toHaveLength(1);
    expect(s.searches[0].path[0].view.compare).toBeUndefined();
  });
});
