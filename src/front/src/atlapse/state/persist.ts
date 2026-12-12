// Local persistence of Recents, Saved, enabled sources and preferences.
// Swapped for /me/... once accounts exist.
import { store, dispatch } from './store';
import type { AppState } from './types';

const KEY = 'atlapse:v2';
const MAX_SEARCHES = 30;

type Persisted = Pick<AppState, 'searches' | 'saved' | 'enabledSources' | 'prefs'>;

export function startPersistence(): () => void {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Persisted>;
      dispatch({ type: 'hydrate', state: { searches: p.searches ?? [], saved: p.saved ?? [], ...(p.enabledSources ? { enabledSources: p.enabledSources } : {}), ...(p.prefs ? { prefs: p.prefs } : {}) } as Partial<AppState> });
    }
  } catch {
    // A broken or old record is ignored: nothing in it is irreplaceable yet.
  }
  let last = '';
  return store.subscribe((s) => {
    const p: Persisted = { searches: s.searches.slice(0, MAX_SEARCHES), saved: s.saved, enabledSources: s.enabledSources, prefs: s.prefs };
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
