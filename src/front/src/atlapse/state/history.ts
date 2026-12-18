// Keeps the browser URL and history in step with the store, without a router,
// so the core stays framework-agnostic. Browser Back is goTo(previous step).
import { currentSearch, currentView } from './reducer';
import { store, dispatch } from './store';
import { collectionIdFromPath, decodeView, searchIdFromPath, urlFor } from './url';
import { openFromUrl } from './actions';

type HState = { sid: string | null; len: number; page: string; cid?: string };

function target(): { url: string; st: HState } {
  const s = store.getState();
  if (s.page === 'library') return { url: urlFor('library'), st: { sid: s.currentId, len: 0, page: 'library' } };
  if (s.page === 'collections') return { url: urlFor('collections'), st: { sid: s.currentId, len: 0, page: 'collections' } };
  if (s.page === 'collection' && s.collectionId) return { url: urlFor('collection', s.collectionId), st: { sid: s.currentId, len: 0, page: 'collection', cid: s.collectionId } };
  const c = currentSearch(s);
  const v = currentView(s);
  if (!c || !v) return { url: urlFor('start'), st: { sid: null, len: 0, page: 'start' } };
  return { url: urlFor('search', c.id, v), st: { sid: c.id, len: c.path.length, page: 'search' } };
}

export function startHistory(): () => void {
  let applying = false;

  // First load: open whatever the URL names.
  const path = window.location.pathname;
  const cid = collectionIdFromPath(path);
  if (path === '/library') dispatch({ type: 'openLibrary' });
  else if (path === '/collections') dispatch({ type: 'openCollections' });
  else if (cid) dispatch({ type: 'openCollection', id: cid });
  else {
    const sid = searchIdFromPath(path);
    if (sid) void openFromUrl(sid, decodeView(window.location.search));
  }
  window.history.replaceState(target().st, '', window.location.pathname + window.location.search);

  const onPop = (ev: PopStateEvent) => {
    applying = true;
    try {
      const st = ev.state as HState | null;
      const now = Date.now();
      if (!st || st.page === 'start') dispatch({ type: 'newSearch' });
      else if (st.page === 'library') dispatch({ type: 'openLibrary' });
      else if (st.page === 'collections') dispatch({ type: 'openCollections' });
      else if (st.page === 'collection' && st.cid) dispatch({ type: 'openCollection', id: st.cid });
      else if (st.sid) {
        const s = store.getState();
        const exists = s.searches.find((x) => x.id === st.sid);
        if (exists) {
          if (s.currentId !== st.sid || s.page !== 'search') dispatch({ type: 'openRecent', id: st.sid, now });
          const c = currentSearch(store.getState());
          if (c && st.len <= c.path.length) dispatch({ type: 'goTo', index: st.len - 1, now });
          else dispatch({ type: 'restore', view: decodeView(window.location.search), now });
        } else void openFromUrl(st.sid, decodeView(window.location.search));
      }
    } finally {
      applying = false;
    }
  };
  window.addEventListener('popstate', onPop);

  const unsub = store.subscribe(() => {
    if (applying) return;
    const { url, st } = target();
    const here = window.location.pathname + window.location.search;
    if (url === here) return;
    const prev = window.history.state as HState | null;
    // Zooming the timeline only changes the last step: replace, don't push.
    if (prev && prev.sid === st.sid && prev.len === st.len && prev.page === st.page && prev.cid === st.cid) window.history.replaceState(st, '', url);
    else window.history.pushState(st, '', url);
  });

  return () => {
    window.removeEventListener('popstate', onPop);
    unsub();
  };
}
