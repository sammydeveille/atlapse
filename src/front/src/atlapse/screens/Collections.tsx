'use client';
// Collections: named groups of searches, like projects. The sidebar lists them,
// a menu moves a search in or out, and each has a page with its searches and a
// search field that starts new searches inside it.
import { useQueries } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { intents, useApp, useCollectionOf, useEnabledSources, useOpenCollection, type Collection, type Search, type SearchId } from '../hooks';
import { libraryQuery } from '../hooks/library';
import { EntryImage, Icon, TypeShape } from '../ui/primitives';

/** A one-line name field: Enter keeps it, Escape cancels, leaving it keeps a non-empty name. */
export function NameField({ initial = '', placeholder, label, onDone, style }: {
  initial?: string; placeholder: string; label: string; onDone: (name: string | null) => void; style?: CSSProperties;
}) {
  const [v, setV] = useState(initial);
  const done = useRef(false);
  const finish = (name: string | null) => {
    if (done.current) return;
    done.current = true;
    onDone(name && name.trim() ? name.trim() : null);
  };
  return (
    <input className="at-name-field" autoFocus value={v} placeholder={placeholder} aria-label={label} maxLength={80} style={style}
      onChange={(e) => setV(e.target.value)}
      onFocus={(e) => e.target.select()}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); finish(v); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(null); }
      }}
      onBlur={() => finish(v)} />
  );
}

/**
 * Moves one search into a collection, out of it, or into a new one. Drawn
 * fixed next to the button that opened it, so the sidebar's scroll never clips it.
 */
export function CollectionMenu({ search, anchor, place, onClose }: { search: SearchId; anchor: DOMRect; place: 'right' | 'below'; onClose: () => void }) {
  const collections = useApp((s) => s.collections);
  const current = useCollectionOf(search);
  const [naming, setNaming] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<CSSProperties>(place === 'right' ? { left: anchor.right + 6, top: anchor.top - 6 } : { right: window.innerWidth - anchor.right, top: anchor.bottom + 6 });

  // Keep the menu on screen when it opens near the bottom.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || place !== 'right') return;
    const over = el.getBoundingClientRect().bottom - (window.innerHeight - 12);
    if (over > 0) setPos((p) => ({ ...p, top: Math.max(12, (p.top as number) - over) }));
  }, [place, naming, collections.length]);

  useEffect(() => {
    const away = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) onClose(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [onClose]);

  return (
    <div ref={ref} className="at-pop at-menu" role="menu" aria-label="Collection" style={{ position: 'fixed', ...pos }}>
      {current && (
        <button role="menuitem" className="at-side-item" onClick={() => { onClose(); intents.openCollection(current.id); }}>
          {Icon.folder}<span className="at-ellipsis">Open {current.name}</span>
        </button>
      )}
      {collections.length > 0 && <div className="at-menu-label">{current ? 'Move to' : 'Add to collection'}</div>}
      <div className="at-menu-list">
        {collections.map((c) => (
          <button key={c.id} role="menuitemradio" aria-checked={current?.id === c.id} className="at-side-item"
            onClick={() => { intents.moveToCollection(search, current?.id === c.id ? null : c.id); onClose(); }}>
            {Icon.folder}<span className="at-ellipsis" style={{ flex: 1 }}>{c.name}</span>{current?.id === c.id && Icon.check}
          </button>
        ))}
      </div>
      {naming ? (
        <NameField placeholder="Name the collection" label="New collection name" onDone={(name) => {
          if (name) intents.createCollection(name, { search });
          onClose();
        }} />
      ) : (
        <button role="menuitem" className="at-side-item" onClick={() => setNaming(true)}>{Icon.folderPlus}New collection</button>
      )}
      {current && (
        <button role="menuitem" className="at-side-item at-muted" onClick={() => { intents.moveToCollection(search, null); onClose(); }}>
          {Icon.close}<span className="at-ellipsis">Remove from {current.name}</span>
        </button>
      )}
    </div>
  );
}

/** The button that opens CollectionMenu, for a sidebar row or the header. */
export function CollectionButton({ search, place, className, children, label }: {
  search: SearchId; place: 'right' | 'below'; className: string; children: React.ReactNode; label: string;
}) {
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  return (
    <>
      <button className={className} aria-haspopup="menu" aria-expanded={!!anchor} aria-label={label} title={label}
        onClick={(e) => setAnchor(anchor ? null : e.currentTarget.getBoundingClientRect())}>
        {children}
      </button>
      {anchor && <CollectionMenu search={search} anchor={anchor} place={place} onClose={() => setAnchor(null)} />}
    </>
  );
}

/** The sidebar's list of collections, with a row to make a new one. */
export function SidebarCollections({ naming, setNaming }: { naming: boolean; setNaming: (on: boolean) => void }) {
  const collections = useApp((s) => s.collections);
  const page = useApp((s) => s.page);
  const openId = useApp((s) => s.collectionId);
  const overlay = useApp((s) => s.overlay);
  return (
    <div className="at-side-list at-side-colls">
      {naming && (
        <NameField placeholder="Name the collection" label="New collection name" style={{ margin: '2px 0' }}
          onDone={(name) => { setNaming(false); if (name) intents.createCollection(name, { open: true }); }} />
      )}
      {!naming && collections.length === 0 && (
        <button className="at-side-item at-muted" onClick={() => setNaming(true)} title="Group searches together, like a project">{Icon.folderPlus}New collection</button>
      )}
      {collections.map((c: Collection) => (
        <button key={c.id} className="at-side-item" aria-current={page === 'collection' && openId === c.id && !overlay} onClick={() => intents.openCollection(c.id)} title={c.name}>
          {Icon.folder}<span className="at-ellipsis" style={{ flex: 1 }}>{c.name}</span>
          {c.searches.length > 0 && <span className="at-side-n">{c.searches.length}</span>}
        </button>
      ))}
    </div>
  );
}

const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
};

/** What a search is about: the entry or topic it first opened (none for a list of meanings). */
const subjectOf = (x: Search) => x.path[0]?.view.focus ?? x.path[0]?.view.topic;

/** A collection's page: its name, a search field that searches inside it, and its searches. */
export function CollectionPage() {
  const open = useOpenCollection();
  const [renaming, setRenaming] = useState(false);
  const [term, setTerm] = useState('');
  const [busy, setBusy] = useState(false);
  const [miss, setMiss] = useState<string | null>(null);
  const sources = useEnabledSources();
  const subjects = (open?.searches ?? []).map(subjectOf);
  // The picture each search's topic shows in its header, read from the same cache as the panel.
  const lites = useQueries({ queries: subjects.map((id) => ({ ...libraryQuery(id ?? '', sources), enabled: !!id })) });
  if (!open) return (
    <div className="at-library"><p className="at-muted" style={{ padding: 40 }}>This collection no longer exists.</p></div>
  );
  const { collection: c, searches } = open;
  const submit = async () => {
    const q = term.trim();
    if (!q || busy) return;
    setBusy(true);
    setMiss(null);
    try {
      const r = await intents.search(q, c.id);
      if (r.kind === 'none') setMiss(q);
    } finally { setBusy(false); }
  };
  return (
    <div className="at-library">
      <header className="at-header" style={{ gap: 12, padding: '0 20px 0 28px' }}>
        <span className="at-muted" style={{ display: 'flex' }}>{Icon.folder}</span>
        {renaming ? (
          <NameField initial={c.name} placeholder="Name the collection" label="Collection name" style={{ width: 320, fontSize: 15, fontWeight: 600 }}
            onDone={(name) => { setRenaming(false); if (name) intents.renameCollection(c.id, name); }} />
        ) : (
          <button className="at-coll-title" onClick={() => setRenaming(true)} title="Rename">{c.name}</button>
        )}
        <span className="at-muted" style={{ fontSize: 13 }}>{searches.length} {searches.length === 1 ? 'search' : 'searches'} · private to you</span>
        <span style={{ flex: 1 }} />
        <button className="at-ghost at-coll-action" onClick={() => intents.deleteCollection(c.id)} title="Delete the collection. Its searches stay in Recents.">Delete collection</button>
      </header>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '24px 40px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <form className={`at-searchbox${busy ? ' busy' : ''}`} style={{ height: 44, maxWidth: 560, padding: '0 8px 0 16px', flexShrink: 0 }} onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <span className="at-muted">{Icon.search}</span>
          <input value={term} onChange={(e) => { setTerm(e.target.value); setMiss(null); }} placeholder={`Search, and keep it in ${c.name}`} aria-label={`New search in ${c.name}`} style={{ fontSize: 14 }} />
          <button type="submit" className="at-ghost at-icon-btn" aria-label="Search" disabled={!term.trim() || busy}>{Icon.arrow}</button>
        </form>
        {miss && <span className="at-muted" style={{ fontSize: 13, marginTop: -8 }}>No results for “{miss}”.</span>}
        {searches.length === 0 ? (
          <p className="at-muted" style={{ fontSize: 14, lineHeight: 1.5, maxWidth: 560, margin: 0 }}>
            No searches here yet. Start one above, or use the folder button on any search in Recents to move it here.
          </p>
        ) : (
          <div className="at-coll-grid">
            {searches.map((x, i) => {
              const e = lites[i]?.data ?? null;
              const shape = e ? <TypeShape type={e.type} title={e.title} year={e.time?.y} size={40} /> : <span className="at-muted" style={{ display: 'flex' }}>{Icon.search}</span>;
              return (
              <div key={x.id} className="at-coll-item">
                <button className="at-coll-open" onClick={() => intents.openRecent(x.id)} title={x.title}>
                  <span className="at-coll-pic">
                    {e ? <EntryImage src={e.thumb} type={e.type} alt="" width={56} height={56} fallback={shape} /> : shape}
                  </span>
                  <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span className="at-serif at-ellipsis" style={{ fontSize: 18, lineHeight: 1.2 }}>{x.title}</span>
                    <span className="at-row-meta at-ellipsis">{x.query !== x.title ? `“${x.query}” · ` : ''}{x.path.length} {x.path.length === 1 ? 'step' : 'steps'} · {ago(x.updatedAt)}</span>
                  </span>
                </button>
                <button className="at-ghost at-icon-btn at-coll-remove" onClick={() => intents.moveToCollection(x.id, null)} aria-label={`Remove ${x.title} from ${c.name}`} title="Remove from this collection (it stays in Recents)">{Icon.close}</button>
              </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
