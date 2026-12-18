// URL codec: the current search's ViewState, so any view is shareable.
// /s/<id>?t=<seed>&f=<entry>&ty=work&from=1886&to=1888
// Old prototype keys (q, focus, from, to) are accepted on read.
import { ENTRY_TYPES, type EntryType } from '../data/contract';
import type { ViewState } from './types';

export function encodeView(v: ViewState): string {
  const p = new URLSearchParams();
  if (v.term) p.set('q', v.term);
  if (v.meanings) p.set('m', v.meanings);
  if (v.topic) p.set('t', v.topic);
  if (v.focus) p.set('f', v.focus);
  if (v.filter.types?.length) p.set('ty', v.filter.types.join(','));
  if (v.filter.time) {
    p.set('from', String(v.filter.time[0]));
    p.set('to', String(v.filter.time[1]));
  }
  if (v.filter.near) {
    p.set('near', [v.filter.near.lon.toFixed(3), v.filter.near.lat.toFixed(3), v.filter.near.km].join(','));
    if (v.filter.near.name) p.set('nn', v.filter.near.name);
  }
  if (v.explore) p.set('x', '1');
  if (v.compare) p.set('cmp', v.compare);
  if (v.align) p.set('al', v.align);
  return p.toString();
}

export function decodeView(search: string): ViewState {
  const p = new URLSearchParams(search);
  const num = (k: string) => {
    const s = p.get(k);
    const n = s === null ? NaN : Number(s);
    return Number.isFinite(n) ? n : undefined;
  };
  const types = (p.get('ty') ?? '').split(',').filter((t): t is EntryType => (ENTRY_TYPES as string[]).includes(t));
  const from = num('from'), to = num('to');
  const near = (p.get('near') ?? '').split(',').map(Number);
  const v: ViewState = { v: 2, filter: {} };
  const term = p.get('q');
  if (term) v.term = term;
  const m = p.get('m');
  if (m) v.meanings = m;
  const t = p.get('t');
  if (t) v.topic = t;
  const f = p.get('f') ?? p.get('focus');
  if (f) v.focus = f;
  if (types.length) v.filter.types = types;
  if (from !== undefined && to !== undefined) v.filter.time = [from, to];
  if (near.length === 3 && near.every(Number.isFinite)) {
    v.filter.near = { lon: near[0], lat: near[1], km: near[2] };
    const nn = p.get('nn');
    if (nn) v.filter.near.name = nn;
  }
  if (p.get('x') === '1') v.explore = true;
  const cmp = p.get('cmp');
  if (cmp) v.compare = cmp;
  const al = p.get('al');
  if (al === 'calendar' || al === 'aligned') v.align = al;
  return v;
}

export function urlFor(page: 'start' | 'library' | 'collections' | 'collection' | 'search', id?: string, v?: ViewState): string {
  if (page === 'start') return '/';
  if (page === 'library') return '/library';
  if (page === 'collections') return '/collections';
  if (page === 'collection') return `/c/${encodeURIComponent(id ?? '')}`;
  const qs = v ? encodeView(v) : '';
  return `/s/${id}${qs ? '?' + qs : ''}`;
}

export function searchIdFromPath(pathname: string): string | null {
  const m = pathname.match(/^\/s\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

export function collectionIdFromPath(pathname: string): string | null {
  const m = pathname.match(/^\/c\/([^/?#]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}
