'use client';
// One legend for every view: the map, the timeline, the lineage and the
// panel, in tabs so it doesn't scroll. Opens over the screen like Settings and never clears it.
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { intents } from '../hooks';
import { CLAY, TYPE_COLOR } from '../tokens';
import { Icon } from '../ui/primitives';

const TYPES = [
  { type: 'person', label: 'Person', shape: { width: 12, height: 12, borderRadius: 999, background: TYPE_COLOR.person, border: '1.5px solid var(--at-halo)' } },
  { type: 'event', label: 'Event', shape: { width: 9, height: 9, background: TYPE_COLOR.event, border: '1.5px solid var(--at-halo)', transform: 'rotate(45deg)' } },
  { type: 'work', label: 'Work', shape: { width: 10, height: 10, background: TYPE_COLOR.work, border: '2px solid var(--at-halo)', outline: `1px solid ${TYPE_COLOR.work}` } },
  { type: 'place', label: 'Place', shape: { width: 10, height: 10, background: TYPE_COLOR.place, borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)' } },
  { type: 'idea', label: 'Idea', shape: { width: 11, height: 11, borderRadius: 999, border: `2px dashed ${TYPE_COLOR.idea}`, background: 'var(--at-paper)' } },
] as const;

function Key({ mark, children }: { mark: ReactNode; children: ReactNode }) {
  return (
    <div className="at-key-row">
      <span className="at-key-mark">{mark}</span>
      <span>{children}</span>
    </div>
  );
}

const line = (style: React.CSSProperties) => <span style={{ display: 'inline-block', width: 26, ...style }} />;

const TABS = ['Types', 'Map', 'Timeline', 'Lineage', 'Panel'] as const;
type Tab = (typeof TABS)[number];

function TabBody({ tab }: { tab: Tab }) {
  switch (tab) {
    case 'Types':
      return (
        <>
          <span className="at-sub">The same shape and colour on the map, the timeline and in lists.</span>
          {TYPES.map((t) => <Key key={t.type} mark={<span style={{ display: 'inline-block', boxSizing: 'border-box', ...t.shape }} />}>{t.label}</Key>)}
        </>
      );
    case 'Map':
      return (
        <>
          <Key mark={<span style={{ display: 'inline-block', width: 22, height: 22, borderRadius: 999, border: `3px solid ${CLAY}`, boxSizing: 'border-box' }} />}>The entry you have open</Key>
          <Key mark={<span style={{ display: 'inline-block', width: 11, height: 11, borderRadius: 999, background: TYPE_COLOR.person, opacity: 0.35 }} />}>Light pins: elsewhere, at the same time as the open entry</Key>
          <Key mark={<span className="at-key-count">12</span>}>Several entries close together. Zoom in to separate them</Key>
        </>
      );
    case 'Timeline':
      return (
        <>
          <Key mark={<span className="at-key-count">6</span>}>Marks that would overlap, counted. Click to zoom into those years</Key>
          <Key mark={<span style={{ display: 'inline-block', width: 26, height: 4, borderRadius: 2, background: CLAY }} />}>The span of the entry you have open</Key>
          <Key mark={line({ borderTop: '1.5px dashed var(--at-line)' })}>Zoomed in: the axis runs on past its end. The round ‹› button zooms back out</Key>
          <Key mark={<span className="at-key-tab">{Icon.up}</span>}>Opens the lineage</Key>
        </>
      );
    case 'Lineage':
      return (
        <>
          <Key mark={line({ borderTop: '1.5px solid var(--at-ink2)' })}>Origin or influence between the topic’s ideas, from Wikipedia or Wikidata</Key>
          <Key mark={line({ borderTop: '1.5px dashed var(--at-muted)' })}>The same, with an idea from another topic. Those sit under the dotted line and open there ↗</Key>
          <Key mark={<span className="at-key-pill dark" />}>The idea you have open. Its neighbours stay lit</Key>
          <Key mark={line({ borderTop: `3px solid ${CLAY}`, borderRadius: 2 })}>A person’s path through the ideas they took part in</Key>
        </>
      );
    case 'Panel':
      return (
        <>
          <Key mark={<span className="at-link" style={{ fontSize: 13 }}>link</span>}>Every link looks the same. Hover one to see where it goes. “Opens a new topic” means it leaves this one</Key>
          <Key mark={<span className="at-srcmark" style={{ margin: 0 }}>W · WD</span>}>Where a fact comes from: Wikipedia, Wikidata, Commons, MoMA. Hover for details</Key>
          <Key mark={<span className="at-differ" style={{ margin: 0 }}>2 differ</span>}>Sources disagree. Click to see each value</Key>
          <Key mark={<span className="at-hinge-ring" style={{ marginTop: 0 }} />}>The place and moment where two topics meet</Key>
        </>
      );
  }
}

export function Legend() {
  const [tab, setTab] = useState<Tab>('Types');
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  // Arrow keys move between tabs, as in any tab list.
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = TABS.indexOf(tab);
    const next = e.key === 'ArrowRight' ? (i + 1) % TABS.length : e.key === 'ArrowLeft' ? (i + TABS.length - 1) % TABS.length : e.key === 'Home' ? 0 : e.key === 'End' ? TABS.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    setTab(TABS[next]);
    refs.current[next]?.focus();
  };
  return (
    <aside aria-label="Legend" className="at-settings">
      <button className="at-ghost at-icon-btn at-panel-close" onClick={intents.closeOverlay} aria-label="Close legend">{Icon.close}</button>
      <div className="at-panel-scroll">
        <div className="at-panel-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingRight: 36 }}>
            <h2 className="at-h2" style={{ fontSize: 32 }}>Legend</h2>
            <span className="at-muted" style={{ fontSize: 13 }}>What the marks, lines and colours mean, in every view.</span>
          </div>
          <div className="at-tabs" role="tablist" aria-label="Legend" onKeyDown={onKey}>
            {TABS.map((t, i) => (
              <button key={t} ref={(el) => { refs.current[i] = el; }} role="tab" id={`at-legend-tab-${t}`} aria-selected={tab === t} aria-controls="at-legend-panel" tabIndex={tab === t ? 0 : -1} onClick={() => setTab(t)}>{t}</button>
            ))}
          </div>
          <section className="at-legend-sec" role="tabpanel" id="at-legend-panel" aria-labelledby={`at-legend-tab-${tab}`}>
            <TabBody tab={tab} />
          </section>
        </div>
      </div>
    </aside>
  );
}
