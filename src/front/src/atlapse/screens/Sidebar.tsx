'use client';
// New search, Recents (by last use, plain titles), Library, Legend, Settings. Nothing else.
import { intents, useApp } from '../hooks';
import { useRef } from 'react';
import { DragHandle, Icon } from '../ui/primitives';

export function Sidebar() {
  const searches = useApp((s) => s.searches);
  const currentId = useApp((s) => s.currentId);
  const page = useApp((s) => s.page);
  const overlay = useApp((s) => s.overlay);
  const width = useApp((s) => s.prefs.sidebarWidth) ?? 232;
  const w0 = useRef(width);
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
      <div className="at-side-label">Recents</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto', minHeight: 0 }}>
        {searches.length === 0 && <span className="at-muted" style={{ padding: '4px 10px', fontSize: 13 }}>Your searches appear here.</span>}
        {searches.map((s) => (
          <div key={s.id} className="at-side-row">
            <button className="at-side-item" aria-current={page === 'search' && s.id === currentId && !overlay} onClick={() => intents.openRecent(s.id)} title={s.title}>
              <span className="at-ellipsis">{s.title}</span>
            </button>
            <button className="at-ghost at-icon-btn at-side-close" onClick={() => intents.closeSearch(s.id)} aria-label={`Close ${s.title}`} title="Close">{Icon.close}</button>
          </div>
        ))}
      </div>
      <div style={{ flex: 1 }} />
      <button className="at-side-item" aria-current={page === 'library' && !overlay} onClick={intents.openLibrary}>{Icon.bookmark}Library</button>
      <button className="at-side-item" aria-current={overlay === 'legend'} onClick={() => (overlay === 'legend' ? intents.closeOverlay() : intents.openLegend())}>{Icon.legend}Legend</button>
      <button className="at-side-item" aria-current={overlay === 'settings'} onClick={() => (overlay === 'settings' ? intents.closeOverlay() : intents.openSettings())}>{Icon.gear}Settings</button>
    </nav>
  );
}
