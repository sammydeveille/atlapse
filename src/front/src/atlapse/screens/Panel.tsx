'use client';
// The reading panel: topic summary, entry, a neighbourhood (map click or
// "Show all"), or the meanings of an ambiguous term. Two widths, narrow and
// wide. Its edge carries a row of round controls: expand, then swap and close,
// which slide out on hover or focus. When an entry reads first, the panel holds
// the map and the reading moves to the main area.
import { useEffect, useRef } from 'react';
import { intents, useApp, useView, type MainChoice, type ViewState } from '../hooks';
import { DragHandle, Icon } from '../ui/primitives';
import { TopicPanel } from './TopicPanel';
import { EntryPanel } from './EntryPanel';
import { ExplorePanel } from './ExplorePanel';
import { MeaningsPanel } from './MeaningsPanel';
import { ComparePanel } from './ComparePanel';

/** What the panel reads, wherever it is shown. */
export function PanelBody({ v }: { v: ViewState }) {
  return v.compare ? <ComparePanel v={v} /> : v.meanings ? <MeaningsPanel term={v.meanings} /> : v.explore ? <ExplorePanel v={v} /> : v.focus ? <EntryPanel v={v} /> : <TopicPanel v={v} />;
}

/** Back to the top whenever what is read changes. A type chip only narrows the list in place, so it keeps the scroll. */
export function useScrollReset(v: ViewState | null) {
  const scroller = useRef<HTMLDivElement>(null);
  const key = v ? `${v.topic}|${v.focus}|${v.explore}|${JSON.stringify({ ...v.filter, types: undefined })}|${v.meanings}|${v.compare}` : '';
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [key]);
  return scroller;
}

export function Panel({ choice, onMapSlot }: { choice: MainChoice; onMapSlot: (el: HTMLDivElement | null) => void }) {
  const v = useView();
  const width = useApp((s) => s.prefs.panelWidth);
  const scroller = useScrollReset(v);
  const w0 = useRef(width);

  if (!v) return null;
  const wide = width > 420; // anything past the narrow width toggles back to narrow
  const canClose = !!(v.compare || v.focus || v.explore || v.filter.types?.length || v.filter.time || v.meanings);
  const reading = choice.main === 'reading';
  return (
    <aside aria-label={reading ? 'Map panel' : 'Reading panel'} className="at-panel" style={{ width }} data-main={choice.main}>
      <DragHandle className="at-panel-drag" axis="x" label="Resize panel" onStart={() => { w0.current = width; }} onMove={(dx) => intents.setPanelWidth(w0.current - dx)} />
      <div className="at-edge" role="group" aria-label="Panel controls">
        <button className="at-cb" onClick={intents.togglePanelWide} aria-label={wide ? 'Narrow panel' : 'Widen panel'} data-tip={wide ? 'Narrow' : 'Wider'}>
          {wide ? Icon.narrow : Icon.widen}
        </button>
        {choice.swappable && (
          <button
            className="at-cb at-edge-more"
            aria-pressed={reading}
            onClick={() => v.topic && intents.swapLayout(v.topic, reading ? 'map' : 'reading', choice.auto)}
            aria-label={reading ? 'Map in the middle' : 'Reading in the middle'}
            data-tip={reading ? 'Map in the middle' : 'Reading in the middle'}
          >
            {Icon.swap}
          </button>
        )}
        <button className="at-cb at-edge-more" onClick={() => (v.meanings ? intents.newSearch() : intents.closeEntry())} aria-label="Close" data-tip="Close" disabled={!canClose}>
          {Icon.close}
        </button>
      </div>
      {reading ? (
        <div className="at-panel-map" ref={onMapSlot} data-testid="panel-map" />
      ) : (
        <div className="at-panel-scroll" ref={scroller}>
          <div className="at-panel-body">
            <PanelBody v={v} />
          </div>
        </div>
      )}
    </aside>
  );
}
