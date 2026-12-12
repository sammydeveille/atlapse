// The store: one reducer in a small vanilla store, so the map and timeline
// engines can read it without React. Persistence is local storage for now and
// moves to /me/... once accounts exist (only persist.ts changes).
import { createStore } from 'zustand/vanilla';
import { reducer, type Event } from './reducer';
import { initialState, type AppState } from './types';

export type Store = AppState & { dispatch: (e: Event) => void };

export const store = createStore<Store>()((set) => ({
  ...initialState(),
  dispatch: (e) => set((s) => reducer(s, e)),
}));

export const dispatch = (e: Event) => store.getState().dispatch(e);
