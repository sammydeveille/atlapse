'use client';
// Long text in the panel: shown up to about two thirds of the panel's height,
// fading out, with "Read more" to open it all. Leaves the related entries
// below in view on arrival.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** The text ends at this share of the panel's height, counted from the panel's top. */
const SHARE = 2 / 3;
const MIN = 140;
/** Not worth folding when only this much would be hidden. */
const SLACK = 56;

export function ReadMore({ children, resetKey }: { children: ReactNode; resetKey: string }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [max, setMax] = useState(0);
  const [over, setOver] = useState(false);
  const [open, setOpen] = useState(false);

  useLayoutEffect(() => setOpen(false), [resetKey]);

  useLayoutEffect(() => {
    const el = box.current, content = inner.current;
    if (!el || !content) return;
    const scroller = el.closest('.at-panel-scroll, .at-reading') as HTMLElement | null;
    const measure = () => {
      const h = scroller?.clientHeight ?? window.innerHeight;
      const top = el.getBoundingClientRect().top - (scroller?.getBoundingClientRect().top ?? 0) + (scroller?.scrollTop ?? 0);
      const m = Math.max(MIN, Math.round(h * SHARE - top));
      setMax(m);
      setOver(content.offsetHeight > m + SLACK);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(content);
    if (scroller) ro.observe(scroller);
    return () => ro.disconnect();
  }, [resetKey]);

  const folded = over && !open;
  return (
    <div>
      <div ref={box} className={folded ? 'at-fold on' : 'at-fold'} style={folded ? { maxHeight: max } : undefined}>
        <div ref={inner}>{children}</div>
      </div>
      {over && (
        <button className="at-readmore" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? 'Show less' : 'Read more'}
          <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: open ? 'rotate(180deg)' : undefined }}><path d="M6 9l6 6 6-6" /></svg>
        </button>
      )}
    </div>
  );
}
