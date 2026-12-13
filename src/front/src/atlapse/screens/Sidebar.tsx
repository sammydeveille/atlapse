'use client';
// New search, Collections, Recents (by last use, plain titles), Library, Legend, Settings.
// Collections and Recents follow the Tags/Tabs setting: stacked, or one tab each
// so the sidebar never grows past one list.
import { intents, useApp } from '../hooks';
import { useRef, useState } from 'react';
import { DragHandle, Icon } from '../ui/primitives';
import { CollectionButton, SidebarCollections } from './Collections';

type SideTab = 'recents' | 'collections';

function Recents() {
  const searches = useApp((s) => s.searches);
  const currentId = useApp((s) => s.currentId);
  const page = useApp((s) => s.page);
  const overlay = useApp((s) => s.overlay);
  return (
    <div className="at-side-list">
      {searches.length === 0 && <span className="at-muted" style={{ padding: '4px 10px', fontSize: 13 }}>Your searches appear here.</span>}
      {searches.map((s) => (
        <div key={s.id} className="at-side-row">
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

export function Sidebar() {
  const page = useApp((s) => s.page);
  const overlay = useApp((s) => s.overlay);
  const width = useApp((s) => s.prefs.sidebarWidth) ?? 232;
  const tabbed = (useApp((s) => s.prefs.sections) ?? 'tags') === 'tabs';
  const hasCollections = useApp((s) => s.collections.length > 0);
  const [tab, setTab] = useState<SideTab>('recents');
  const [naming, setNaming] = useState(false);
  const w0 = useRef(width);
  const newCollection = () => { if (tabbed) setTab('collections'); setNaming(true); };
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
      {tabbed ? (
        <>
          <div className="at-side-tabs">
            <div className="at-tabs" role="tablist" aria-label="Searches" style={{ flex: 1, borderBottom: 'none' }}>
              <button role="tab" aria-selected={tab === 'recents'} onClick={() => setTab('recents')}>Recents</button>
              <button role="tab" aria-selected={tab === 'collections'} onClick={() => setTab('collections')}>Collections</button>
            </div>
            {tab === 'collections' && hasCollections && addBtn}
          </div>
          {tab === 'recents' ? <Recents /> : <SidebarCollections naming={naming} setNaming={setNaming} />}
        </>
      ) : (
        <>
          <div className="at-side-label at-side-label-row"><span>Collections</span>{hasCollections && addBtn}</div>
          <SidebarCollections naming={naming} setNaming={setNaming} />
          <div className="at-side-label">Recents</div>
          <Recents />
        </>
      )}
      <div style={{ flex: 1 }} />
      <button className="at-side-item" aria-current={page === 'library' && !overlay} onClick={intents.openLibrary}>{Icon.bookmark}Library</button>
      <button className="at-side-item" aria-current={overlay === 'legend'} onClick={() => (overlay === 'legend' ? intents.closeOverlay() : intents.openLegend())}>{Icon.legend}Legend</button>
      <button className="at-side-item" aria-current={overlay === 'settings'} onClick={() => (overlay === 'settings' ? intents.closeOverlay() : intents.openSettings())}>{Icon.gear}Settings</button>
    </nav>
  );
}
