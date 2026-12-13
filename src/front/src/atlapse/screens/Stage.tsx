'use client';
// The main area: the map (always mounted, one instance for the session), the
// Cards that replace it when there is nothing to map, and the timeline, which
// expands into the lineage. When an entry reads first, the reading takes the
// main area and the same map instance follows a slot in the panel.
import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { intents, useApp, useLineage, useTopicAll, useView, type MainChoice } from '../hooks';
import { useScenes } from '../hooks/scenes';
import { MapHost } from '../map/MapHost';
import { TimelineHost } from '../timeline/TimelineHost';
import { formatRange } from '../domain/time';
import { TYPE_ONE } from '../domain/types';
import { DragHandle, EntryImage, EntryShape, Icon, entryMeta } from '../ui/primitives';
import { Start } from './Start';
import { Lineage } from './Lineage';
import { HoverTile } from './HoverTile';
import { PanelBody, useScrollReset } from './Panel';

/** Pins the map over the panel's slot while the reading has the main area. */
function useFollow(slot: HTMLElement | null): CSSProperties | undefined {
  const [rect, setRect] = useState<DOMRect | null>(null);
  useLayoutEffect(() => {
    if (!slot) { setRect(null); return; }
    const measure = () => setRect(slot.getBoundingClientRect());
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(slot);
    window.addEventListener('resize', measure);
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
  }, [slot]);
  if (!slot || !rect) return undefined;
  return { position: 'fixed', left: rect.left, top: rect.top, width: rect.width, height: rect.height, flex: 'none', zIndex: 5 };
}

function Reading({ v, choice }: { v: NonNullable<ReturnType<typeof useView>>; choice: MainChoice }) {
  const scroller = useScrollReset(v);
  return (
    <div className="at-reading" ref={scroller} data-testid="reading-main">
      <div className="at-reading-col">
        <PanelBody v={v} />
      </div>
    </div>
  );
}

export function Stage({ mapboxToken, choice, mapSlot }: { mapboxToken: string; choice: MainChoice; mapSlot: HTMLElement | null }) {
  const v = useView();
  const page = useApp((s) => s.page);
  const lineageOpen = useApp((s) => s.prefs.lineageOpen);
  const { map, timeline, cards } = useScenes();
  const { lineage, available, status: lineageStatus, drawable } = useLineage(page === 'search' ? v?.topic : undefined);
  const [tip, setTip] = useState<{ id: string; x: number; y: number } | null>(null);
  const [tlTip, setTlTip] = useState<{ id: string; x: number; y: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const isStart = page === 'search' && !v;
  // A topic still being gathered (on live data the first visit can take a while).
  const topicAll = useTopicAll(page === 'search' ? v?.topic : undefined);
  const gathering = page === 'search' && !!v?.topic && topicAll.isPending;
  const reading = !!v && page === 'search' && choice.main === 'reading';
  const follow = useFollow(reading ? mapSlot : null);
  const showTimeline = !!(timeline && page === 'search' && v);
  // The lineage is read as soon as the topic is (before any click), and opens only once it is ready.
  const lineageReady = available && lineageStatus === 'success' && drawable;
  const lineagePending = available && lineageStatus === 'pending';
  const showLineage = showTimeline && lineageReady && lineageOpen;

  const onClick = useCallback(({ id }: { id: string }) => void intents.openAnywhere(id), []);
  const onClickEmpty = useCallback(({ lonLat }: { lonLat: [number, number] }) => {
    if (v && !v.meanings) intents.clickMap(lonLat);
  }, [v]);
  const onHover = useCallback(({ id, x, y }: { id: string | null; x: number; y: number }) => setTip(id ? { id, x, y } : null), []);

  const tipMark = tip ? [...map.marks, ...map.light].find((m) => m.id === tip.id) : null;

  return (
    <>
      {reading && v && <Reading v={v} choice={choice} />}
      <div className="at-stage" ref={stageRef} style={page === 'library' ? { visibility: 'hidden' } : reading && !follow ? { visibility: 'hidden', position: 'absolute', inset: 0 } : follow}>
        <MapHost token={mapboxToken} scene={map} onClick={onClick} onClickEmpty={onClickEmpty} onHover={onHover} />
        {cards && (
          <div className="at-cards" data-testid="cards">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: 'var(--at-muted)' }}>
              {Icon.grid}Few of these entries have a place on Earth, so they show as cards instead of the map. The timeline stays.
            </div>
            <div className="at-grid">
              {cards.map((e) => (
                <button key={e.id} className="at-tile" onClick={() => intents.open(e.id)}>
                  {e.thumb ? <EntryImage src={e.thumb} type={e.type === 'person' ? 'work' : e.type} alt="" width={168} height={96} mode="fit" fallback={<EntryShape e={{ ...e, thumb: undefined }} />} /> : <EntryShape e={e} />}
                  <span style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.3 }}>{e.title}</span>
                  <span className="at-row-meta">{[TYPE_ONE[e.type], entryMeta(e)].join(' · ')}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {gathering && (
          <>
            <div className="at-loadbar" aria-hidden="true" />
            <div className="at-caption" role="status">Gathering entries from Wikipedia and Wikidata…</div>
          </>
        )}
        {isStart && <Start />}
      </div>
      {showLineage && v && timeline && <Lineage v={v} lineage={lineage} status={lineageStatus} range={timeline.range} />}
      {showTimeline && v && timeline && (
        <div className="at-timeline">
          {lineageReady && !showLineage && (
            // Dragging the collapsed timeline's top edge up opens the lineage at that height.
            <DragHandle className="at-lineage-drag" axis="y" label="Drag up to show lineage" onStart={() => {}} onMove={(_, dy) => {
              if (dy < -40) { if (!lineageOpen) intents.toggleLineage(); intents.setLineageHeight(-dy); }
            }} />
          )}
          {(lineageReady || lineagePending) && !showLineage && (
            // Waiting: a faint, disabled tab. Ready: it wakes with one soft clay pulse.
            <button
              key={lineageReady ? `ready-${v.topic}` : 'pending'}
              className={`at-tab at-tab-up ${lineageReady ? 'ready' : 'pending'}`}
              onClick={() => { if (lineageReady && !lineageOpen) intents.toggleLineage(); }}
              disabled={!lineageReady}
              aria-label={lineageReady ? 'Show lineage' : 'Reading the lineage'}
              title={lineageReady ? 'Show lineage' : 'Reading the lineage…'}
            >{Icon.up}</button>
          )}
          {v.timelineRange && (
            // Zoomed: the axis runs on past both ends, and its right end carries the way back out.
            <>
              <span className="at-tl-more left" aria-hidden="true" />
              <button className="at-tl-reset" onClick={() => intents.zoomTimeline(null)} aria-label={`Zoomed to ${formatRange(v.timelineRange)}. Show all years`} title={`${formatRange(v.timelineRange)} · show all years`}>
                {Icon.zoomOut}
              </button>
            </>
          )}
          <TimelineHost
            scene={timeline}
            onBrush={({ range }) => intents.brush(range)}
            onClick={({ id }) => void intents.openAnywhere(id)}
            onRegionClick={({ range }) => intents.zoomTimeline(range)}
            onHover={({ id, x, y }) => setTlTip(id && x !== undefined && y !== undefined ? { id, x, y } : null)}
          />
        </div>
      )}
      {tipMark && tip && stageRef.current && (() => {
        const r = stageRef.current!.getBoundingClientRect();
        return <HoverTile id={tip.id} x={r.left + tip.x} y={r.top + tip.y} topic={v?.topic} />;
      })()}
      {tlTip && !tip && <HoverTile id={tlTip.id} x={tlTip.x} y={tlTip.y} topic={v?.topic} gap={8} />}
    </>
  );
}
