'use client';
// Header: the path. Sidebar button and + only when the sidebar is hidden.
// The folder at the right shows the search's collection and moves it.
// More than five segments fold into "…" with a menu of the hidden ones.
import { useState } from 'react';
import { intents, useApp, useCollectionOf, usePath, useSearch, useView, type PathSegment } from '../hooks';
import { CollectionButton } from './Collections';
import { CollectionTile } from '../ui/collectionIcons';
import { CompareTermButton, CompareTermPills, useTermDrop } from './CompareTerms';
import { parsePairId } from '../data/contract';
import { Icon } from '../ui/primitives';

const FOLD_OVER = 5;

function Sep({ s }: { s: PathSegment['sep'] }) {
  if (s === 'cross') return <span className="at-path-cross" aria-label="crossed to a new topic">↗</span>;
  if (s === 'chevron') return <span className="at-path-sep" aria-hidden="true">›</span>;
  if (s === 'dot') return <span className="at-path-sep" aria-hidden="true">·</span>;
  return null;
}

export function Header() {
  const sidebarOpen = useApp((s) => s.prefs.sidebarOpen);
  const segs = usePath();
  const search = useSearch();
  const coll = useCollectionOf(search?.id);
  const v = useView();
  const [menu, setMenu] = useState(false);
  const folded = segs.length > FOLD_OVER;
  const shown = folded ? [segs[0], ...segs.slice(segs.length - (FOLD_OVER - 1))] : segs;
  const hidden = folded ? segs.slice(1, segs.length - (FOLD_OVER - 1)) : [];
  const also = search?.also && search.path.length === 1 && v?.topic ? search.also : null;
  // Two terms open: the current segment becomes two pills. One open: a Compare button.
  const pair = v?.compare ? parsePairId(v.compare) : null;
  const base = pair ? undefined : v && !v.explore && !v.meanings ? v.focus ?? v.topic : undefined;
  const drop = useTermDrop(pair ? pair[0] : base, pair);
  const segsShown = pair ? shown.filter((s) => !s.current) : shown;

  return (
    <>
      <header className={`at-header${drop.over ? ' at-cterm-drop' : ''}`} {...drop.props}>
        {!sidebarOpen && (
          <>
            <button className="at-ghost at-icon-btn" onClick={intents.toggleSidebar} aria-label="Show sidebar">{Icon.sidebar}</button>
            <button className="at-ghost at-icon-btn" onClick={intents.newSearch} aria-label="New search" style={{ marginRight: 8 }}>{Icon.plus}</button>
          </>
        )}
        <nav aria-label="Path" className="at-path">
          {segsShown.map((s, i) => (
            <span key={s.index} style={{ display: 'contents' }}>
              {folded && i === 1 && (
                <span style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <span className="at-path-sep" aria-hidden="true">›</span>
                  <button className="at-path-seg" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>…</button>
                  {menu && (
                    <div className="at-pop" role="menu" style={{ top: 38, left: 0, padding: 6, gap: 2, minWidth: 220 }}>
                      {hidden.map((h) => (
                        <button key={h.index} role="menuitem" className="at-side-item" onClick={() => { setMenu(false); intents.goTo(h.index); }}>{h.label}</button>
                      ))}
                    </div>
                  )}
                </span>
              )}
              <Sep s={i === 0 ? 'none' : s.sep} />
              <button className="at-path-seg" aria-current={s.current ? 'page' : undefined} onClick={() => intents.goTo(s.index)} title={s.label}>{s.label}</button>
            </span>
          ))}
          {pair && (
            <>
              {segsShown.length > 0 && <span className="at-path-sep" aria-hidden="true">›</span>}
              <CompareTermPills pair={pair as [string, string]} />
            </>
          )}
        </nav>
        {drop.over && <span className="at-cterm-drophint" aria-hidden="true">Drop to compare</span>}
        {base && !drop.over && <CompareTermButton base={base} />}
        {search && (
          <CollectionButton search={search.id} place="below" className="at-ghost at-head-coll" label={coll ? `In ${coll.name}. Move or open it` : 'Add this search to a collection'}>
            {coll ? <CollectionTile icon={coll.icon} color={coll.color} size={22} /> : Icon.folder}{coll && <span className="at-ellipsis">{coll.name}</span>}
          </CollectionButton>
        )}
      </header>
      {also && (
        <div className="at-also">
          <span className="at-also-label">Also</span>
          {also.map((m, i) => (
            <span key={m.title}>
              {m.topic ? (
                <button className="at-link" style={{ fontSize: 13 }} onClick={() => void intents.pickMeaning(m)}>{m.title}</button>
              ) : (
                <span title="Not in the demo data yet" style={{ textDecoration: 'underline dotted', textUnderlineOffset: 3 }}>{m.title}</span>
              )}
              {i < also.length - 1 && <span className="at-also-sep" aria-hidden="true">·</span>}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
