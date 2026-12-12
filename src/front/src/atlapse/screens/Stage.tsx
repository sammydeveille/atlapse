'use client';
// The main area: the map (always mounted, one instance for the session), the
// Cards that replace it when there is nothing to map, and the timeline.
import { useCallback, useState } from 'react';
import { intents, useApp, useView } from '../hooks';
import { useScenes } from '../hooks/scenes';
import { MapHost } from '../map/MapHost';
import { TimelineHost } from '../timeline/TimelineHost';
import { formatRange } from '../domain/time';
import { TYPE_ONE } from '../domain/types';
import { EntryImage, EntryShape, Icon, entryMeta } from '../ui/primitives';
import { Start } from './Start';

export function Stage({ mapboxToken }: { mapboxToken: string }) {
  const v = useView();
  const page = useApp((s) => s.page);
  const { map, timeline, cards } = useScenes();
  const [tip, setTip] = useState<{ id: string; x: number; y: number } | null>(null);
  const isStart = page === 'search' && !v;

  const onClick = useCallback(({ id }: { id: string }) => void intents.openAnywhere(id), []);
  const onClickEmpty = useCallback(({ lonLat }: { lonLat: [number, number] }) => {
    if (v && !v.meanings) intents.clickMap(lonLat);
  }, [v]);
  const onHover = useCallback(({ id, x, y }: { id: string | null; x: number; y: number }) => setTip(id ? { id, x, y } : null), []);

  const tipMark = tip ? [...map.marks, ...map.light].find((m) => m.id === tip.id) : null;
  const caption = v?.focus && map.light.length ? 'Light pins: Elsewhere, at the same time' : v && !v.focus && !v.meanings && !cards ? 'Click anywhere on the map: what happened here' : '';

  return (
    <>
      <div className="at-stage" style={page === 'library' ? { visibility: 'hidden' } : undefined}>
        <MapHost token={mapboxToken} scene={map} onClick={onClick} onClickEmpty={onClickEmpty} onHover={onHover} />
        {tipMark && tip && (
          <div className="at-map-tip" style={{ left: tip.x, top: tip.y }}>
            <strong style={{ fontWeight: 600 }}>{tipMark.title}</strong>
          </div>
        )}
        {caption && !isStart && <div className="at-caption">{caption}</div>}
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
        {isStart && <Start />}
      </div>
      {timeline && page === 'search' && v && (
        <div className="at-timeline">
          {v.timelineRange && (
            <button className="at-btn at-zoom-chip" style={{ height: 28 }} onClick={() => intents.zoomTimeline(null)}>
              Zoomed to {formatRange(v.timelineRange)} · reset
            </button>
          )}
          <TimelineHost
            scene={timeline}
            onBrush={({ range }) => intents.brush(range)}
            onClick={({ id }) => void intents.openAnywhere(id)}
            onRegionClick={({ range }) => intents.zoomTimeline(range)}
          />
        </div>
      )}
    </>
  );
}
