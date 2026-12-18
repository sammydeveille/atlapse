'use client';
// Collections: named groups of searches, like projects. A page lists them all
// and the sidebar shows the pinned ones, a menu moves a search in or out, and
// each has a page with its searches and a search field that starts new
// searches inside it.
import { useQueries } from '@tanstack/react-query';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { intents, useApp, useCollectionOf, useEnabledSources, useOpenCollection, type Collection, type Search, type SearchId } from '../hooks';
import { libraryQuery } from '../hooks/library';
import type { EntryLite } from '../data/contract';
import { EntryImage, Icon, TypeShape } from '../ui/primitives';
import { CollectionGlyph, CollectionTile } from '../ui/collectionIcons';
import { COLLECTION_COLORS, COLLECTION_ICONS, orderSearches } from '../domain/collection';
import { formatTime, timeAnchor } from '../domain/time';
import { collectionTimeline, useCollectionOverview } from '../hooks/collection';
import { useResolvedTheme } from '../hooks/scenes';
import { TimelineHost } from '../timeline/TimelineHost';
import { HoverTile } from './HoverTile';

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
          <CollectionTile icon={current.icon} color={current.color} size={20} /><span className="at-ellipsis">Open {current.name}</span>
        </button>
      )}
      {collections.length > 0 && <div className="at-menu-label">{current ? 'Move to' : 'Add to collection'}</div>}
      <div className="at-menu-list">
        {collections.map((c) => (
          <button key={c.id} role="menuitemradio" aria-checked={current?.id === c.id} className="at-side-item"
            onClick={() => { intents.moveToCollection(search, current?.id === c.id ? null : c.id); onClose(); }}>
            <CollectionTile icon={c.icon} color={c.color} size={20} /><span className="at-ellipsis" style={{ flex: 1 }}>{c.name}</span>{current?.id === c.id && Icon.check}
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

const PIN_DRAG = 'application/x-atlapse-pinned';

/** The collections the reader pinned to the sidebar, in their order. Drag one to move it. */
export function PinnedCollections() {
  const collections = useApp((s) => s.collections);
  const page = useApp((s) => s.page);
  const openId = useApp((s) => s.collectionId);
  const overlay = useApp((s) => s.overlay);
  const pinned = useMemo(() => collections.filter((c) => c.pinnedAt).sort((a, b) => a.pinnedAt! - b.pinnedAt!), [collections]);
  const [drag, setDrag] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ id: string; after: boolean } | null>(null);
  const finish = () => { setDrag(null); setDrop(null); };
  const place = () => {
    if (!drag || !drop || drag === drop.id) return finish();
    const ids = pinned.map((c) => c.id).filter((id) => id !== drag);
    ids.splice(ids.indexOf(drop.id) + (drop.after ? 1 : 0), 0, drag);
    intents.reorderPinned(ids);
    finish();
  };
  return (
    <div className="at-side-list at-side-pinned">
      {pinned.map((c: Collection) => (
        <div key={c.id} className={`at-side-row${drag === c.id ? ' dragging' : ''}${drop?.id === c.id && drag !== c.id ? (drop.after ? ' drop-after' : ' drop-before') : ''}`}
          draggable={pinned.length > 1}
          onDragStart={(e) => { e.dataTransfer.setData(PIN_DRAG, c.id); e.dataTransfer.effectAllowed = 'move'; setDrag(c.id); }}
          onDragOver={(e) => {
            if (!drag) return;
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            const r = e.currentTarget.getBoundingClientRect();
            const after = e.clientY > r.top + r.height / 2;
            if (drop?.id !== c.id || drop.after !== after) setDrop({ id: c.id, after });
          }}
          onDrop={(e) => { e.preventDefault(); place(); }}
          onDragEnd={finish}>
          <button className="at-side-item" aria-current={page === 'collection' && openId === c.id && !overlay} onClick={() => { intents.closeOverlay(); intents.openCollection(c.id); }} title={c.name}>
            <CollectionTile icon={c.icon} color={c.color} size={20} /><span className="at-ellipsis" style={{ flex: 1 }}>{c.name}</span>
            {c.searches.length > 0 && <span className="at-side-n">{c.searches.length}</span>}
          </button>
          <button className="at-ghost at-icon-btn at-side-act at-side-close" onClick={() => intents.pinCollection(c.id, false)} aria-label={`Unpin ${c.name}`} title="Unpin from the sidebar">{Icon.pinOff}</button>
        </div>
      ))}
    </div>
  );
}

/** Pins the collection to the sidebar, or unpins it. */
export function PinButton({ collection: c, className = 'at-ghost at-icon-btn' }: { collection: Collection; className?: string }) {
  const on = !!c.pinnedAt;
  return (
    <button className={className} aria-pressed={on} onClick={(e) => { e.stopPropagation(); intents.pinCollection(c.id, !on); }}
      aria-label={on ? `Unpin ${c.name} from the sidebar` : `Pin ${c.name} to the sidebar`} title={on ? 'Unpin from the sidebar' : 'Pin to the sidebar'}>
      {on ? Icon.pinOff : Icon.pin}
    </button>
  );
}

/** Every collection, as cards, with a way to make a new one and to pin any of them to the sidebar. */
export function CollectionsPage() {
  const collections = useApp((s) => s.collections);
  const [naming, setNaming] = useState(false);
  const [find, setFind] = useState('');
  const f = find.trim().toLowerCase();
  const shown = f ? collections.filter((c) => c.name.toLowerCase().includes(f)) : collections;
  return (
    <div className="at-library">
      <header className="at-header" style={{ gap: 12, padding: '0 20px 0 28px' }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>Collections</span>
        <span className="at-muted" style={{ fontSize: 13 }}>{collections.length}</span>
        <span style={{ flex: 1 }} />
        <button className="at-btn" onClick={() => setNaming(true)}>{Icon.plus}New collection</button>
      </header>
      <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '24px 40px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {collections.length > 3 && (
          <label className="at-searchbox" style={{ height: 44, maxWidth: 560, padding: '0 16px', flexShrink: 0 }}>
            <span className="at-muted">{Icon.search}</span>
            <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a collection" aria-label="Find a collection" style={{ fontSize: 14 }} />
          </label>
        )}
        {naming && (
          <NameField placeholder="Name the collection" label="New collection name" style={{ maxWidth: 560, height: 44, fontSize: 15 }}
            onDone={(name) => { setNaming(false); if (name) intents.createCollection(name, { open: true }); }} />
        )}
        {collections.length === 0 && !naming && (
          <p className="at-muted" style={{ fontSize: 14, lineHeight: 1.5, maxWidth: 560, margin: 0 }}>
            Collections group searches together, like projects. Make one with New collection, or use the folder button on any search in Recents.
          </p>
        )}
        {collections.length > 0 && shown.length === 0 && <span className="at-muted" style={{ fontSize: 13 }}>No collection called “{find.trim()}”.</span>}
        <div className="at-coll-grid">
          {shown.map((c) => (
            <div key={c.id} className="at-coll-item">
              <button className="at-coll-open" onClick={() => intents.openCollection(c.id)} title={c.name}>
                <span className="at-coll-pic"><CollectionTile icon={c.icon} color={c.color} size={44} /></span>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <span className="at-serif at-ellipsis" style={{ fontSize: 18, lineHeight: 1.2 }}>{c.name}</span>
                  <span className="at-row-meta at-ellipsis">{c.searches.length} {c.searches.length === 1 ? 'search' : 'searches'} · updated {ago(c.updatedAt)}</span>
                </span>
              </button>
              <PinButton collection={c} className={`at-ghost at-icon-btn at-coll-pin${c.pinnedAt ? ' on' : ''}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * A collection's searches, each with the entry its card shows, in the order the
 * reader picked for it. Shared by its page and its overview, so both read alike.
 */
export function useOrderedSearches(c: Collection | null, searches: Search[]): { x: Search; e: EntryLite | null }[] {
  const sources = useEnabledSources();
  // The picture each search's topic shows in its header, read from the same cache as the panel.
  const lites = useQueries({ queries: searches.map((x) => { const id = subjectOf(x); return { ...libraryQuery(id ?? '', sources), enabled: !!id }; }) });
  if (!c) return [];
  const sort = c.sort ?? DEFAULT_SORT;
  return orderSearches(
    searches.map((x, i) => {
      const e = lites[i]?.data ?? null;
      const rank = c.searches.indexOf(x.id); // 0: the last one added
      return { row: { x, e }, key: { opened: x.updatedAt, added: c.searches.length - rank, date: e?.time ? timeAnchor(e.time) : undefined } };
    }),
    sort.by, sort.dir,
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
  const panelOpen = useApp((s) => s.prefs.collectionPanelOpen ?? true);
  const ordered = useOrderedSearches(open?.collection ?? null, open?.searches ?? []);
  if (!open) return (
    <div className="at-library"><p className="at-muted" style={{ padding: 40 }}>This collection no longer exists.</p></div>
  );
  const { collection: c, searches } = open;
  const sort = c.sort ?? DEFAULT_SORT;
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
        <StyleButton collection={c} />
        {renaming ? (
          <NameField initial={c.name} placeholder="Name the collection" label="Collection name" style={{ width: 320, fontSize: 15, fontWeight: 600 }}
            onDone={(name) => { setRenaming(false); if (name) intents.renameCollection(c.id, name); }} />
        ) : (
          <button className="at-coll-title" onClick={() => setRenaming(true)} title="Rename">{c.name}</button>
        )}
        <span className="at-muted" style={{ fontSize: 13 }}>{searches.length} {searches.length === 1 ? 'search' : 'searches'} · private to you</span>
        <span style={{ flex: 1 }} />
        <PinButton collection={c} />
        {searches.length > 1 && <SortControl collection={c} />}
        {!panelOpen && (
          <button className="at-coll-overview" onClick={intents.toggleCollectionPanel} aria-label="Show the collection overview" title="Show the overview">{Icon.sidebar}Overview</button>
        )}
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
            {ordered.map(({ x, e }) => {
              const shape = e ? <TypeShape type={e.type} title={e.title} year={e.time?.y} size={40} /> : <span className="at-muted" style={{ display: 'flex' }}>{Icon.search}</span>;
              return (
              <div key={x.id} className="at-coll-item">
                <button className="at-coll-open" onClick={() => intents.openRecent(x.id)} title={x.title}>
                  <span className="at-coll-pic">
                    {e ? <EntryImage src={e.thumb} type={e.type} alt="" width={56} height={56} fallback={shape} /> : shape}
                  </span>
                  <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span className="at-serif at-ellipsis" style={{ fontSize: 18, lineHeight: 1.2 }}>{x.title}</span>
                    <span className="at-row-meta at-ellipsis">{x.query !== x.title ? `“${x.query}” · ` : ''}{sort.by === 'date' && e?.time ? `${formatTime(e.time)} · ` : ''}{x.path.length} {x.path.length === 1 ? 'step' : 'steps'} · {ago(x.updatedAt)}</span>
                  </span>
                </button>
                <button className="at-ghost at-icon-btn at-coll-remove" onClick={() => intents.moveToCollection(x.id, null)} aria-label={`Remove ${x.title} from ${c.name}`} title="Remove from this collection (it stays in Recents)">{Icon.close}</button>
              </div>
              );
            })}
          </div>
        )}
      </div>
      <CollectionTimeline searches={searches} />
    </div>
  );
}

/** The tile in a collection's header: opens the picker for its icon and colour. */
export function StyleButton({ collection: c, size = 30 }: { collection: Collection; size?: number }) {
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  return (
    <>
      <button className="at-ctile-btn" aria-haspopup="dialog" aria-expanded={!!anchor} aria-label="Change icon and colour" title="Change icon and colour"
        onClick={(e) => setAnchor(anchor ? null : e.currentTarget.getBoundingClientRect())}>
        <CollectionTile icon={c.icon} color={c.color} size={size} />
      </button>
      {anchor && <StylePicker collection={c} anchor={anchor} onClose={() => setAnchor(null)} />}
    </>
  );
}

/** A colour row and an icon grid, as for a project. Each pick applies at once. */
function StylePicker({ collection: c, anchor, onClose }: { collection: Collection; anchor: DOMRect; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const away = (e: MouseEvent) => {
      const t = e.target as Element;
      // The tile itself toggles the picker: leave that click to it.
      if (ref.current && !ref.current.contains(t) && !t.closest?.('.at-ctile-btn')) onClose();
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [onClose]);
  const icon = c.icon ?? 'folder';
  const [find, setFind] = useState('');
  const f = find.trim().toLowerCase();
  const icons = f ? COLLECTION_ICONS.filter((i) => i.name.toLowerCase().includes(f) || i.id.includes(f)) : COLLECTION_ICONS;
  // Opened from the panel on the right, it keeps inside the window.
  const left = Math.max(8, Math.min(anchor.left - 4, window.innerWidth - 316));
  return (
    <div ref={ref} className="at-pop at-cpick" role="dialog" aria-label={`Icon and colour for ${c.name}`} style={{ position: 'fixed', left, top: anchor.bottom + 8 }}>
      <div className="at-menu-label">Colour</div>
      <div className="at-cpick-colors" role="radiogroup" aria-label="Colour">
        {COLLECTION_COLORS.map((k) => (
          <button key={k.id} role="radio" aria-checked={c.color === k.id} className="at-cpick-color" data-ccolor={k.id} aria-label={k.name} title={k.name}
            onClick={() => intents.styleCollection(c.id, { color: k.id })} />
        ))}
      </div>
      <div className="at-cpick-head">
        <div className="at-menu-label">Icon</div>
        <input className="at-cpick-find" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find an icon" aria-label="Find an icon" />
      </div>
      <div className="at-cpick-icons" role="radiogroup" aria-label="Icon">
        {icons.length === 0 && <span className="at-muted" style={{ gridColumn: '1 / -1', fontSize: 12.5, padding: '8px 2px' }}>No icon called “{find.trim()}”.</span>}
        {icons.map((i) => (
          <button key={i.id} role="radio" aria-checked={icon === i.id} className="at-cpick-icon" data-ccolor={c.color ?? 'none'} aria-label={i.name} title={i.name}
            onClick={() => intents.styleCollection(c.id, { icon: i.id })}>
            <CollectionGlyph icon={i.id} size={17} />
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * The small timeline under a collection's page, when its searches hold dated
 * entries: every one of them, in its type's shape. Zooming stays on this page;
 * a click opens the entry in the search it came from.
 */
function CollectionTimeline({ searches }: { searches: Search[] }) {
  const { summary } = useCollectionOverview(searches);
  const dark = useResolvedTheme() === 'dark';
  const [range, setRange] = useState<[number, number] | null>(null);
  const [tip, setTip] = useState<{ id: string; x: number; y: number } | null>(null);
  const scene = useMemo(() => collectionTimeline(summary, range, dark), [summary, range, dark]);
  if (!scene || !summary) return null;
  const from = (id: string) => summary.dated.find((d) => d.entry.id === id);
  return (
    <div className="at-timeline at-coll-timeline" aria-label={`Every dated entry in ${searches.length === 1 ? 'this search' : `these ${searches.length} searches`}`}>
      <TimelineHost
        scene={scene}
        onBracket={({ range: r }) => setRange(r)}
        onClick={({ id }) => { const d = from(id); if (d) intents.openInSearch(d.search, id); }}
        onHover={({ id, x, y }) => setTip(id && x !== undefined && y !== undefined ? { id, x, y } : null)}
      />
      {tip && <HoverTile id={tip.id} x={tip.x} y={tip.y} topic={from(tip.id)?.topic} gap={8} />}
    </div>
  );
}

type Sort = NonNullable<Collection['sort']>;
const DEFAULT_SORT: Sort = { by: 'opened', dir: 'desc' };
const SORT_BY: { id: Sort['by']; label: string; path: string }[] = [
  { id: 'opened', label: 'Sort by last opened', path: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2' },
  { id: 'added', label: 'Sort by date added to the collection', path: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8v8M8 12h8' },
  { id: 'date', label: 'Sort by entry date', path: 'M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9' },
];
/** What each direction reads as, for the order picked. */
const DIR_WORDS: Record<Sort['by'], Record<Sort['dir'], string>> = {
  opened: { desc: 'Most recently opened first', asc: 'Least recently opened first' },
  added: { desc: 'Newest additions first', asc: 'Oldest additions first' },
  date: { desc: 'Latest dates first', asc: 'Earliest dates first' },
};

/** Sort and order for a collection's searches, at the right of its header. Kept with the collection. */
function SortControl({ collection: c }: { collection: Collection }) {
  const sort = c.sort ?? DEFAULT_SORT;
  const next: Sort['dir'] = sort.dir === 'desc' ? 'asc' : 'desc';
  return (
    <div className="at-csort" role="group" aria-label="Sort searches">
      {SORT_BY.map((o) => (
        <button key={o.id} className="at-csort-by" aria-pressed={sort.by === o.id} aria-label={o.label} data-tip={o.label.replace('Sort by ', 'By ')}
          onClick={() => intents.sortCollection(c.id, { by: o.id, dir: sort.dir })}>
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={o.path} /></svg>
        </button>
      ))}
      <button className="at-csort-dir" data-tip={DIR_WORDS[sort.by][sort.dir]} onClick={() => intents.sortCollection(c.id, { by: sort.by, dir: next })}
        aria-label={`${DIR_WORDS[sort.by][sort.dir]}. Switch to ${DIR_WORDS[sort.by][next].toLowerCase()}`}>
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          {sort.dir === 'desc' ? <path d="M7 4v16M3 16l4 4 4-4M14 6h7M14 11h5M14 16h3" /> : <path d="M7 20V4M3 8l4-4 4 4M14 6h3M14 11h5M14 16h7" />}
        </svg>
      </button>
    </div>
  );
}
