'use client';
// The card that shows what a pin on the map or a mark on the timeline is,
// before it is clicked: picture, type, title, when and where, one line of
// summary. Placed above the point, or below it when there is no room.
import { useEffect, useState } from 'react';
import { useEntryLite } from '../hooks';
import { formatTime } from '../domain/time';
import { TYPE_ONE } from '../domain/types';
import { TYPE_COLOR } from '../tokens';
import { TypeShape } from '../ui/primitives';

const W = 280;
const IMG_H = 148;

export function HoverTile({ id, x, y, topic, gap = 16 }: { id: string; x: number; y: number; topic: string | undefined; gap?: number }) {
  const e = useEntryLite(id, topic);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => { setFailed(false); }, [e?.thumb]);
  // A short pause, so sweeping across pins doesn't flash cards.
  useEffect(() => {
    setShown(false);
    const t = setTimeout(() => setShown(true), 110);
    return () => clearTimeout(t);
  }, [id]);
  if (!e || !shown) return null;

  const img = !!e.thumb && !failed;
  const h = (img ? IMG_H : 64) + 110;
  const below = y - gap - h < 8;
  const left = Math.min(window.innerWidth - W - 8, Math.max(8, x - W / 2));
  // Above the point, anchored by its bottom edge so it never covers the point, whatever its height.
  const pos = below ? { top: y + gap + 12 } : { bottom: window.innerHeight - (y - gap) };
  const color = TYPE_COLOR[e.type];
  const meta = [formatTime(e.time), e.place?.name].filter(Boolean).join(' · ');

  return (
    <div className="at-hovertile" style={{ left, ...pos, width: W }} role="tooltip" data-testid="hover-tile">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={e.thumb} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} style={{ width: W, height: IMG_H, objectFit: 'cover', objectPosition: e.type === 'person' ? '50% 22%' : '50% 50%', display: 'block' }} />
      ) : (
        <div className="at-hovertile-band" style={{ background: `linear-gradient(135deg, color-mix(in srgb, ${color} 15%, transparent), color-mix(in srgb, ${color} 5%, transparent))` }}>
          <TypeShape type={e.type} title={e.title} year={e.time?.y} size={34} />
        </div>
      )}
      <div className="at-hovertile-body">
        <div className="at-hovertile-kicker" style={{ color }}>{TYPE_ONE[e.type]}{e.kind && e.kind.toLowerCase() !== TYPE_ONE[e.type].toLowerCase() ? ` · ${e.kind}` : ''}</div>
        <div className="at-hovertile-title at-serif">{e.title}</div>
        {meta && <div className="at-row-meta">{meta}</div>}
        {e.summary && e.summary.toLowerCase() !== e.kind.toLowerCase() && <div className="at-hovertile-summary">{e.summary}</div>}
      </div>
    </div>
  );
}
