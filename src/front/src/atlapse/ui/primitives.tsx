'use client';
// The visual language, once: shape = type, quiet source marks, "sources differ".
import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type SyntheticEvent } from 'react';
import type { Alternative, EntryLite, EntryType, Source, SourceId } from '../data/contract';
import { sourceMark, sourcesList } from '../domain/sources';
import { formatTime } from '../domain/time';
import { initials } from '../domain/types';
import { TYPE_COLOR } from '../tokens';

export function TypeShape({ type, title, year, size = 36 }: { type: EntryType; title?: string; year?: number; size?: number }) {
  const c = TYPE_COLOR[type];
  const slot: CSSProperties = { flexShrink: 0, width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' };
  let style: CSSProperties;
  let text = '';
  if (type === 'person') {
    style = { width: size - 4, height: size - 4, borderRadius: 999, background: c, color: 'var(--at-on-type)', fontSize: Math.round(size * 0.33), fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', letterSpacing: '0.02em' };
    text = title ? initials(title) : '';
  } else if (type === 'event') {
    text = year !== undefined && year > 0 ? String(Math.round(year)) : '';
    style = { width: size - 4, height: size - 4, borderRadius: 8, border: `1.5px solid ${c}`, background: 'var(--at-card)', color: c, fontSize: text.length > 4 ? 9 : size < 34 ? 9.5 : 10.5, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', letterSpacing: '-0.02em' };
  } else if (type === 'work') {
    style = { width: size - 10, height: size - 10, border: '3px solid var(--at-halo)', outline: `1.5px solid ${c}`, background: c, borderRadius: 3 };
  } else if (type === 'place') {
    style = { width: size - 14, height: size - 14, background: c, borderRadius: '50% 50% 50% 0', transform: 'rotate(-45deg)' };
  } else {
    style = { width: size - 12, height: size - 12, borderRadius: 999, border: `2.5px dashed ${c}` };
  }
  return (
    <span style={slot} aria-hidden="true">
      <span style={style}>{text}</span>
    </span>
  );
}

/**
 * An image from Wikimedia Commons, cut to the entry's shape (round for a
 * person, a rounded square otherwise) with a ring in the type's colour, so
 * the shape language still reads. Falls back to the plain shape if the image
 * is missing or fails to load.
 */
/**
 * An entry's picture in a slot of a given size. Pictures come in every shape,
 * so the slot adapts once the picture's own proportions are known:
 * - `cover` (small slots): fills the slot; a portrait is cropped from near the top, where faces are.
 * - `adapt`: the slot keeps its height and takes the picture's proportions (within limits), so nothing is cut.
 * - `fit`: the whole picture inside the slot, over a blurred copy of itself when the shapes differ a lot.
 */
export function EntryImage({ src, type, alt, width, height, fallback, style, mode: asked = 'cover' }: { src?: string; type: EntryType; alt: string; width: number; height: number; fallback: ReactNode; style?: CSSProperties; mode?: 'cover' | 'adapt' | 'fit' }) {
  // People stay in their round frame, cropped to the face.
  const mode = type === 'person' && asked === 'adapt' ? 'cover' : asked;
  const [failed, setFailed] = useState(false);
  const [ratio, setRatio] = useState<number | null>(null); // width / height of the picture itself
  useEffect(() => { setFailed(false); setRatio(null); }, [src]);
  if (!src || failed) return <>{fallback}</>;
  const onLoad = (ev: SyntheticEvent<HTMLImageElement>) => {
    const i = ev.currentTarget;
    if (i.naturalWidth && i.naturalHeight) setRatio(i.naturalWidth / i.naturalHeight);
  };
  const portrait = ratio !== null && ratio < 0.9;
  const w = mode === 'adapt' && ratio !== null ? Math.round(height * Math.min(1.6, Math.max(0.62, ratio))) : width;
  const radius = type === 'person' && mode === 'cover' && width === height ? 999 : Math.min(12, Math.round(height / 5));
  const frame: CSSProperties = { flexShrink: 0, width: w, height, borderRadius: radius, boxShadow: `0 0 0 1.5px ${TYPE_COLOR[type]}`, background: 'var(--at-slot)', transition: 'width 160ms ease-out' };
  const img = (extra: CSSProperties, outer = true) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setFailed(true)} onLoad={onLoad}
      style={{ ...frame, objectFit: 'cover', objectPosition: portrait ? '50% 22%' : '50% 50%', ...extra, ...(outer ? style : {}) }} />
  );
  const mismatch = ratio !== null && Math.max(ratio / (width / height), (width / height) / ratio) > 1.35;
  if (mode !== 'fit' || !mismatch) return img({});
  return (
    <span style={{ ...frame, position: 'relative', overflow: 'hidden', display: 'block', ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" aria-hidden referrerPolicy="no-referrer" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(14px) saturate(0.9)', transform: 'scale(1.25)', opacity: 0.55 }} />
      {img({ position: 'relative', width: '100%', height: '100%', objectFit: 'contain', boxShadow: 'none', borderRadius: 0, background: 'transparent' }, false)}
    </span>
  );
}

export function EntryShape({ e, size = 36 }: { e: Pick<EntryLite, 'type' | 'title' | 'time' | 'thumb'>; size?: number }) {
  const shape = <TypeShape type={e.type} title={e.title} year={e.time?.y} size={size} />;
  const s = size - 4;
  return <span style={{ flexShrink: 0, width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><EntryImage src={e.thumb} type={e.type} alt="" width={s} height={s} fallback={shape} /></span>;
}

export function SourceMark({ ids, sources }: { ids: SourceId[]; sources: Source[] }) {
  const m = sourceMark(ids, sources);
  if (!m) return null;
  return (
    <span className="at-srcmark" title={m.title} aria-label={`Source: ${m.title}`}>
      {m.text}
    </span>
  );
}

/** The preferred value plus "sources differ", which opens each value with its source. */
export function SourcesDiffer({ label, alternatives, sources }: { label: string; alternatives: Alternative[]; sources: Source[] }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [open]);
  return (
    <span ref={box}>
      <button className="at-differ" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 3v8M12 11l-6 9M12 11l6 9" /></svg>
        sources differ
      </button>
      {open && (
        <div className="at-pop" role="dialog" aria-label={`Sources differ on ${label}`} style={{ left: 82, right: -8, top: 26 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--at-ink2)' }}>Sources give {alternatives.length} values for {label.toLowerCase()}</span>
          {alternatives.map((a) => (
            <div key={a.value} style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingBottom: 8, borderBottom: '0.5px solid rgba(var(--at-line-rgb),0.15)' }}>
              <span style={{ fontSize: 14, fontWeight: 500 }}>{a.value}</span>
              <span className="at-row-meta">{sourcesList(a.sources, sources)}</span>
            </div>
          ))}
          <span className="at-row-meta" style={{ lineHeight: 1.4 }}>Shown first: the value from the most reliable source.</span>
        </div>
      )}
    </span>
  );
}

export function entryMeta(e: EntryLite & { distanceKm?: number }, opts: { distance?: boolean } = {}): string {
  return [formatTime(e.time), e.place?.name, opts.distance && e.distanceKm !== undefined ? `${e.distanceKm} km` : null].filter(Boolean).join(' · ') || e.summary || e.kind;
}

export function Row({ e, onClick, onHover, onLeave, compact, right, meta }: {
  e: EntryLite; onClick?: () => void; onHover?: () => void; onLeave?: () => void; compact?: boolean; right?: ReactNode; meta?: string;
}) {
  return (
    <button className="at-row" onClick={onClick} onMouseEnter={onHover} onMouseLeave={onLeave} onFocus={onHover} style={compact ? { minHeight: 40, gap: 10 } : undefined}>
      <EntryShape e={e} size={compact ? 30 : 36} />
      {compact ? (
        <>
          <span className="at-ellipsis" style={{ flex: 1, minWidth: 0, fontSize: 14 }}>{e.title}</span>
          <span className="at-row-meta" style={{ whiteSpace: 'nowrap' }}>{meta ?? entryMeta(e)}</span>
        </>
      ) : (
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
          <span className="at-row-title">{e.title}</span>
          <span className="at-row-meta">{meta ?? entryMeta(e)}</span>
        </span>
      )}
      {right}
    </button>
  );
}

export const Icon = {
  folder: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2.5h7.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" /></svg>,
  pin: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4h6M10 4v5.5L7 13v2h10v-2l-3-3.5V4M12 15v5" /></svg>,
  pinOff: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 4h6M10 4v5.5L7 13v2h10v-2l-3-3.5V4M12 15v5M4 4l16 16" /></svg>,
  filter: <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16M7 12h10M10 18h4" /></svg>,
  folderPlus: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H9l2 2.5h7.5A2.5 2.5 0 0 1 21 10v7.5a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" /><path d="M12 11v6M9 14h6" /></svg>,
  check: <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
  legend: <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="7" r="2" /><path d="M11 7h9M11 12h9M11 17h9" /><rect x="4" y="10.5" width="4" height="3" rx="1" /><path d="M4 17h4" strokeDasharray="1.5 1.5" /></svg>,
  zoomOut: <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5" /></svg>,
  up: <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 15l6-6 6 6" /></svg>,
  down: <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>,
  widen: <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6" /></svg>,
  narrow: <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>,
  swap: <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" /></svg>,
  close: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>,
  plus: <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>,
  sidebar: <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></svg>,
  bookmark: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4h12v16l-6-4-6 4z" /></svg>,
  gear: <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></svg>,
  search: <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>,
  arrow: <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>,
  list: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16M4 12h16M4 19h10" /></svg>,
  grid: <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></svg>,
};

export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} aria-busy="true" aria-label="Loading">
      {Array.from({ length: lines }, (_, i) => <div key={i} className="at-skeleton" style={{ width: `${90 - i * 12}%` }} />)}
    </div>
  );
}

/**
 * A drag handle: calls `onMove` with the pointer's travel since the press
 * (x, y) and adds a class to <body> while dragging so the cursor and text
 * selection behave. Arrow keys nudge by 16 px for keyboard users.
 */
export function DragHandle({ className, axis, label, onStart, onMove }: {
  className: string; axis: 'x' | 'y'; label: string; onStart: () => void; onMove: (dx: number, dy: number) => void;
}) {
  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    onStart();
    const x0 = e.clientX, y0 = e.clientY;
    document.body.classList.add(axis === 'x' ? 'at-dragging-x' : 'at-dragging-y');
    const move = (ev: PointerEvent) => onMove(ev.clientX - x0, ev.clientY - y0);
    const up = () => {
      document.body.classList.remove('at-dragging-x', 'at-dragging-y');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const key = (e: React.KeyboardEvent) => {
    const d = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
    if (!d) return;
    e.preventDefault();
    onStart();
    onMove(d[0], d[1]);
  };
  return <div className={className} role="separator" aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'} aria-label={label} tabIndex={0} onPointerDown={down} onKeyDown={key} />;
}
