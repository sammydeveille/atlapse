'use client';
// The reading panel: topic summary, entry, a neighbourhood (map click or
// "Show all"), or the meanings of an ambiguous term. One width, draggable edge.
import { useEffect, useRef } from 'react';
import { intents, useApp, useView } from '../hooks';
import { Icon } from '../ui/primitives';
import { TopicPanel } from './TopicPanel';
import { EntryPanel } from './EntryPanel';
import { ExplorePanel } from './ExplorePanel';
import { MeaningsPanel } from './MeaningsPanel';

export function Panel() {
  const v = useView();
  const width = useApp((s) => s.prefs.panelWidth);
  const scroller = useRef<HTMLDivElement>(null);
  const key = v ? `${v.topic}|${v.focus}|${v.explore}|${JSON.stringify(v.filter)}|${v.meanings}` : '';

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [key]);

  const startDrag = (e: React.PointerEvent) => {
    const x0 = e.clientX, w0 = width;
    const move = (ev: PointerEvent) => intents.setPanelWidth(w0 + (x0 - ev.clientX));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  if (!v) return null;
  const canClose = !!(v.focus || v.explore || v.filter.types?.length || v.filter.time || v.meanings);
  return (
    <aside aria-label="Reading panel" className="at-panel" style={{ width }}>
      <div className="at-panel-edge" onPointerDown={startDrag} title="Drag to resize" role="separator" aria-orientation="vertical" />
      <button className="at-ghost at-icon-btn at-panel-close" onClick={() => (v.meanings ? intents.newSearch() : intents.closeEntry())} aria-label="Close" disabled={!canClose} style={{ opacity: canClose ? 1 : 0.35 }}>
        {Icon.close}
      </button>
      <div className="at-panel-scroll" ref={scroller}>
        <div className="at-panel-body">
          {v.meanings ? <MeaningsPanel term={v.meanings} /> : v.explore ? <ExplorePanel v={v} /> : v.focus ? <EntryPanel v={v} /> : <TopicPanel v={v} />}
        </div>
      </div>
    </aside>
  );
}
