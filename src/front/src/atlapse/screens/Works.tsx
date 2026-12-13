'use client';
// The Works view, beside the lineage in the expanded timeline: a person's
// works on the timeline's own scale, stacked by year from a baseline like a
// histogram of what they made. Pictures where Commons has one, a small
// typeset tile where it doesn't (books, many albums). Hover shows the card,
// click opens the work. A full column ends in "+N", which zooms into it.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { EntryLite, Works as WorksData } from '../data/contract';
import { intents, type ViewState } from '../hooks';
import { formatYear, ticks } from '../domain/time';
import { lineageX } from '../domain/lineage';
import { allWorksSpan, layoutWorks, worksSpan } from '../domain/works';
import { TYPE_COLOR } from '../tokens';
import { HoverTile } from './HoverTile';

export function WorksGraph({ v, works, range, size }: { v: ViewState; works: WorksData; range: [number, number]; size: { w: number; h: number } }) {
  const [tip, setTip] = useState<{ id: string; x: number; y: number } | null>(null);
  const byId = useMemo(() => new Map(works.items.map((w) => [w.id, w])), [works]);
  const dated = useMemo(() => works.items.filter((w): w is EntryLite & { time: NonNullable<EntryLite['time']> } => !!w.time), [works]);

  // Zoom the timeline to this person's working years, once per person.
  const zoomed = useRef<string | null>(null);
  const who = v.focus ?? v.topic;
  useEffect(() => {
    if (!who || zoomed.current === who) return;
    zoomed.current = who;
    const span = worksSpan(dated, range);
    if (span) intents.zoomTimeline(span);
  }, [who, dated, range]);

  const layout = useMemo(() => (size.w && size.h ? layoutWorks(dated, range, size.w, size.h) : null), [dated, range, size]);
  if (!layout) return null;
  const X = lineageX(range, size.w);
  const big = layout.tile >= 70;
  const grid = ticks(range, Math.max(3, Math.floor(size.w / 90)));
  const hover = (id: string) => (ev: React.PointerEvent<HTMLElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    setTip({ id, x: r.left + r.width / 2, y: r.top });
  };
  const leave = () => setTip(null);
  // Back out to all of this person's works, not to every year of the topic.
  const back = () => intents.zoomTimeline(allWorksSpan(dated));

  return (
    <div style={{ position: 'relative', height: size.h }} data-testid="works">
      <svg className="at-lineage-svg" width={size.w} height={size.h} aria-hidden="true">
        {grid.map((t) => (
          <g key={t}>
            <line x1={X(t)} x2={X(t)} y1={18} y2={layout.baseline} className="at-lineage-grid" />
            <text x={X(t) + 4} y={14} className="at-lineage-tick">{formatYear(t)}</text>
          </g>
        ))}
        <line x1={0} x2={size.w} y1={layout.baseline + 0.5} y2={layout.baseline + 0.5} className="at-works-base" />
      </svg>
      {layout.tiles.map((p) => {
        const w = byId.get(p.id)!;
        return (
          <button
            key={p.id}
            className={`at-work ${w.thumb ? 'pic' : 'type'} ${big ? 'big' : ''} ${v.focus === p.id ? 'open' : ''}`}
            style={{ left: p.x, top: p.y, width: layout.tile, height: layout.tile, ['--work-c' as string]: TYPE_COLOR[w.type] }}
            onClick={() => void intents.openAnywhere(p.id)}
            onPointerEnter={hover(p.id)} onPointerLeave={leave} onFocus={(ev) => { const r = ev.currentTarget.getBoundingClientRect(); setTip({ id: p.id, x: r.left + r.width / 2, y: r.top }); }} onBlur={leave}
            aria-label={`${w.title}${w.time ? `, ${formatYear(w.time.y)}` : ''}`}
            aria-current={v.focus === p.id ? 'true' : undefined}
          >
            {w.thumb
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={w.thumb} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={(ev) => { ev.currentTarget.style.display = 'none'; }} />
              // Small tiles without a picture show a monogram (the hover card has the title): truncated titles read as noise.
              : big ? <span className="at-work-t">{w.title}</span> : <span className="at-work-m" aria-hidden="true">{monogram(w.title)}</span>}
          </button>
        );
      })}
      {layout.more.map((m) => (
        <button key={`${m.x}`} className="at-work more" style={{ left: m.x, top: m.y, width: layout.tile, height: layout.tile }}
          onClick={() => intents.zoomTimeline(m.zoom)} aria-label={`${m.n} more works around ${formatYear(Math.round((m.zoom[0] + m.zoom[1]) / 2))}. Zoom in`} title="Zoom in to see them">
          +{m.n}
        </button>
      ))}
      {layout.before > 0 && <button className="at-works-edge left" onClick={back} title="Show all their works">‹ {layout.before} earlier</button>}
      {layout.after > 0 && <button className="at-works-edge right" onClick={back} title="Show all their works">{layout.after} later ›</button>}
      {tip && <HoverTile id={tip.id} x={tip.x} y={tip.y} topic={v.topic} gap={6} />}
    </div>
  );
}

/** The first letter of a title, skipping a leading article. */
function monogram(title: string): string {
  const t = title.replace(/^(the|a|an|le|la|les|der|die|das|il|el)\s+/i, '').replace(/^[^\p{L}\p{N}]+/u, '');
  return (t[0] ?? title[0] ?? '·').toUpperCase();
}
