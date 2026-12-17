'use client';
// New search, then Collections and Recents as stacked sections that each fold
// away, like Claude's Projects and Recents. Settings and Legend live in the
// account menu at the bottom so the sidebar keeps its height for the lists.
import { intents, useApp } from '../hooks';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { DragHandle, Icon } from '../ui/primitives';
import { CollectionButton, SidebarCollections } from './Collections';
import { TERM_DRAG, termOf } from './CompareTerms';

/** Who the account row names until AtLapse has sign-in. */
const ACCOUNT_NAME = 'Sammy';

function Recents() {
  const searches = useApp((s) => s.searches);
  const currentId = useApp((s) => s.currentId);
  const page = useApp((s) => s.page);
  const overlay = useApp((s) => s.overlay);
  return (
    <div className="at-side-list">
      {searches.length === 0 && <span className="at-muted" style={{ padding: '4px 10px', fontSize: 13 }}>Your searches appear here.</span>}
      {searches.map((s) => (
        <div
          key={s.id}
          className="at-side-row"
          draggable={!!termOf(s)}
          onDragStart={(e) => { const t = termOf(s); if (!t) return; e.dataTransfer.setData(TERM_DRAG, t); e.dataTransfer.setData('text/plain', s.title); e.dataTransfer.effectAllowed = 'link'; }}
        >
          <button className="at-side-item" aria-current={page === 'search' && s.id === currentId && !overlay} onClick={() => intents.openRecent(s.id)} title={s.title}>
            <span className="at-ellipsis">{s.title}</span>
          </button>
          <CollectionButton search={s.id} place="right" className="at-ghost at-icon-btn at-side-act at-side-move" label={`Move ${s.title} to a collection`}>{Icon.folder}</CollectionButton>
          <button className="at-ghost at-icon-btn at-side-act at-side-close" onClick={() => intents.closeSearch(s.id)} aria-label={`Close ${s.title}`} title="Close">{Icon.close}</button>
        </div>
      ))}
    </div>
  );
}

/** A section heading that folds its list away, with an optional action on the right. */
function SideSection({ label, open, onToggle, action, children }: { label: string; open: boolean; onToggle: () => void; action?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="at-side-label at-side-label-row at-side-head">
        <button className="at-side-fold" aria-expanded={open} onClick={onToggle}>
          <span>{label}</span>{open ? Icon.down : Icon.narrow}
        </button>
        {open && action}
      </div>
      {open && children}
    </>
  );
}

const LOGOUT_ICON = <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" /></svg>;

/** The menu above the account row: Settings, Legend and Log out, like Claude's account popover. */
function AccountMenu({ anchor, onClose }: { anchor: DOMRect; onClose: () => void }) {
  const overlay = useApp((s) => s.overlay);
  const ref = useRef<HTMLDivElement>(null);
  const pos: CSSProperties = { left: anchor.left, bottom: window.innerHeight - anchor.top + 6, width: anchor.width };
  useEffect(() => {
    const away = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node) && !(e.target as Element).closest?.('.at-account')) onClose(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [onClose]);
  const pick = (go: () => void) => () => { onClose(); go(); };
  return (
    <div ref={ref} className="at-pop at-menu at-account-menu" role="menu" aria-label="Account" style={{ position: 'fixed', ...pos }}>
      <button role="menuitem" className="at-side-item" aria-current={overlay === 'settings'} onClick={pick(() => (overlay === 'settings' ? intents.closeOverlay() : intents.openSettings()))}>{Icon.gear}Settings</button>
      <button role="menuitem" className="at-side-item" aria-current={overlay === 'legend'} onClick={pick(() => (overlay === 'legend' ? intents.closeOverlay() : intents.openLegend()))}>{Icon.legend}Legend</button>
      <div role="separator" style={{ height: 1, margin: "4px 8px", background: "var(--at-line)" }} />
      {/* Ends the stand-in session (app/signout) and returns to the public landing page. */}
      <button role="menuitem" className="at-side-item" onClick={pick(() => window.location.assign('/signout'))}>{LOGOUT_ICON}Log out</button>
    </div>
  );
}

export function Sidebar() {
  const width = useApp((s) => s.prefs.sidebarWidth) ?? 232;
  const hasCollections = useApp((s) => s.collections.length > 0);
  const [collectionsOpen, setCollectionsOpen] = useState(true);
  const [recentsOpen, setRecentsOpen] = useState(true);
  const [naming, setNaming] = useState(false);
  const [menu, setMenu] = useState<DOMRect | null>(null);
  const w0 = useRef(width);
  const newCollection = () => { setCollectionsOpen(true); setNaming(true); };
  const addBtn = <button className="at-ghost at-side-add" onClick={newCollection} aria-label="New collection" title="New collection">{Icon.plus}</button>;
  return (
    <nav aria-label="Sidebar" className="at-sidebar" style={{ width }}>
      <DragHandle className="at-sidebar-drag" axis="x" label="Resize sidebar" onStart={() => { w0.current = width; }} onMove={(dx) => intents.setSidebarWidth(w0.current + dx)} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 40, padding: '0 6px 0 10px' }}>
        <button className="at-brand" onClick={() => { intents.closeOverlay(); intents.newSearch(); }} aria-label="AtLapse, back to the start" title="Back to the start">AtLapse</button>
        <button className="at-ghost at-icon-btn" onClick={intents.toggleSidebar} aria-label="Hide sidebar">{Icon.sidebar}</button>
      </div>
      <button className="at-side-item" onClick={intents.newSearch} style={{ fontWeight: 500 }} aria-keyshortcuts="Meta+K">
        {Icon.plus}New search
      </button>
      <SideSection label="Collections" open={collectionsOpen} onToggle={() => setCollectionsOpen((o) => !o)} action={hasCollections && addBtn}>
        <SidebarCollections naming={naming} setNaming={setNaming} />
      </SideSection>
      <SideSection label="Recents" open={recentsOpen} onToggle={() => setRecentsOpen((o) => !o)}>
        <Recents />
      </SideSection>
      <div style={{ flex: 1 }} />
      <button className="at-side-item at-account" aria-haspopup="menu" aria-expanded={!!menu}
        onClick={(e) => setMenu(menu ? null : e.currentTarget.getBoundingClientRect())}>
        <span className="at-avatar" aria-hidden="true">{ACCOUNT_NAME.charAt(0)}</span>
        <span className="at-ellipsis" style={{ flex: 1 }}>{ACCOUNT_NAME}</span>
        <span className="at-account-caret">{menu ? Icon.down : Icon.up}</span>
      </button>
      {menu && <AccountMenu anchor={menu} onClose={() => setMenu(null)} />}
    </nav>
  );
}
