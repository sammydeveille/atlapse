'use client';
// Text with links in one style, whether or not they leave the topic (no ↗:
// too many of them, 13 Dec). Hovering says so, with the target and its sentence.
// Hovering shows the target and the sentence the link sits in.
import { useRef, useState } from 'react';
import { isLinkSeg, type NodeId, type TextSeg } from '../data/contract';
import { useLinkPreview, usePrefetch } from '../hooks';
import { formatTime } from '../domain/time';
import { TYPE_ONE } from '../domain/types';
import { EntryShape } from './primitives';

type Props = { segs: TextSeg[]; topic?: NodeId; onFollow: (link: string, to: NodeId, out: boolean) => void };

export function Prose({ segs, topic, onFollow }: Props) {
  const [hover, setHover] = useState<string | null>(null);
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefetch = usePrefetch();
  const preview = useLinkPreview(hover, topic);

  const enter = (link: string, to: NodeId) => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current);
    setHover(link);
    prefetch.start(to);
  };
  const leave = () => {
    prefetch.cancel();
    leaveTimer.current = setTimeout(() => setHover(null), 120);
  };

  return (
    <div style={{ position: 'relative' }}>
      <p className="at-prose">
        {segs.map((s, i) =>
          isLinkSeg(s) ? (
            <span key={i}>
              <button className="at-link" onClick={() => onFollow(s.link, s.to, s.out)} onMouseEnter={() => enter(s.link, s.to)} onMouseLeave={leave} onFocus={() => enter(s.link, s.to)} onBlur={leave} aria-description={s.out ? 'Opens a new topic' : undefined}>
                {s.text}
              </button>
            </span>
          ) : (
            <span key={i}>{s.text}</span>
          ),
        )}
      </p>
      {hover && preview && (
        <div className="at-pop" role="tooltip" style={{ left: 40, right: 0, top: '100%', marginTop: 8 }} onMouseEnter={() => leaveTimer.current && clearTimeout(leaveTimer.current)} onMouseLeave={leave}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <EntryShape e={preview.target} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{preview.target.title}</span>
              <span className="at-row-meta">{[TYPE_ONE[preview.target.type], formatTime(preview.target.time), preview.target.place?.name].filter(Boolean).join(' · ')}</span>
            </div>
          </div>
          {preview.link.sentence && (
            <span className="at-serif" style={{ fontSize: 15, lineHeight: 1.45, color: 'var(--at-ink2)' }}>“{preview.link.sentence}”</span>
          )}
          {segs.some((s) => isLinkSeg(s) && s.link === hover && s.out) && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTop: '0.5px solid rgba(var(--at-line-rgb),0.15)', fontSize: 12 }}>
              <span style={{ color: 'var(--at-accent-text)', fontWeight: 600 }}>Opens a new topic</span>
              {preview.hinge && <span className="at-muted">Meets this one at {preview.hinge.label.replace(' · ', ', ')}</span>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
