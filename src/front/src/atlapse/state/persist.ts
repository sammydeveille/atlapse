// Local persistence of Recents, Collections, Saved, enabled sources and preferences.
// Swapped for /me/... once accounts exist.
import { store, dispatch } from './store';
import type { AppState } from './types';

const KEY = 'atlapse:v2';
const MAX_SEARCHES = 30;

type Persisted = Pick<AppState, 'searches' | 'saved' | 'collections' | 'enabledSources' | 'prefs'>;

export function startPersistence(): () => void {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Persisted>;
      dispatch({ type: 'hydrate', state: { searches: p.searches ?? [], saved: p.saved ?? [], collections: p.collections ?? [], ...(p.enabledSources ? { enabledSources: p.enabledSources } : {}), ...(p.prefs ? { prefs: p.prefs } : {}) } as Partial<AppState> });
    }
  } catch {
    // A broken or old record is ignored: nothing in it is irreplaceable yet.
  }
  let last = '';
  return store.subscribe((s) => {
    // Recents keep the last MAX_SEARCHES, but a search in a collection is kept however old it is.
    const grouped = new Set(s.collections.flatMap((c) => c.searches));
    const searches = s.searches.filter((x, i) => i < MAX_SEARCHES || grouped.has(x.id));
    const p: Persisted = { searches, saved: s.saved, collections: s.collections, enabledSources: s.enabledSources, prefs: s.prefs };
    const json = JSON.stringify(p);
    if (json === last) return;
    last = json;
    try {
      window.localStorage.setItem(KEY, json);
    } catch {
      // Storage full or blocked: the app keeps working without persistence.
    }
  });
}
