'use client';
// Comparing two search terms from the header (board CT01).
// One search open: a quiet "⇄ Compare" button. It opens a slot that offers your
// other searches, the partners worth comparing, and anything typed.
// Two terms open: two pills. Click a pill to replace that side, ⇄ to swap,
// ✕ to drop a side and go back to the other one alone. A recent dragged from
// the sidebar onto the header is compared with what is open.
import { useEffect, useRef, useState, type DragEvent } from 'react';
import { parsePairId, pairId } from '../data/contract';
import { intents, useApp, useCompare, useComparePartners, useEntryLite, usePath, useSuggest, useView, type Search } from '../hooks';

/** The drag type a Recents row carries: the entry its search is on. */
export const TERM_DRAG = 'application/x-atlapse-term';

/** The entry a search is on: its open entry, else its topic. */
export function termOf(s: Pick<Search, 'path'>): string | undefined {
  const last = s.path[s.path.length - 1]?.view;
  return last?.focus ?? last?.topic ?? s.path[0]?.view.topic;
}

type Pick1 = { id: string; title: string; meta?: string };

/** The slot: an input, then your searches and the partners worth comparing, or what the typing finds. */
function Slot({ keep, onPick, onClose, align }: { keep: string; onPick: (id: string) => void; onClose: () => void; align: 'left' | 'right' }) {
  const [term, setTerm] = useState('');
  const searches = useApp((s) => s.searches);
  const currentId = useApp((s) => s.currentId);
  const partners = useComparePartners(keep);
  const typed = useSuggest(term.trim());
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) onClose(); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('mousedown', away);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); window.removeEventListener('keydown', esc); };
  }, [onClose]);

  const yours: Pick1[] = searches
    .filter((s) => s.id !== currentId)
    .map((s) => ({ id: termOf(s) ?? '', title: s.title }))
    .filter((s) => s.id && s.id !== keep)
    .slice(0, 5);
  const worth: Pick1[] = partners
    .map((p) => ({ id: parsePairId(p.compare)?.find((x) => x !== keep) ?? '', title: p.title, meta: p.note }))
    .filter((p) => p.id && !yours.some((y) => y.id === p.id))
    .slice(0, 5);
  const found: Pick1[] = term.trim() ? typed.filter((s) => s.id !== keep).slice(0, 7).map((s) => ({ id: s.id, title: s.title, meta: s.meta })) : [];

  const list = (label: string, items: Pick1[]) => items.length > 0 && (
    <div className="at-cterm-group" role="group" aria-label={label}>
      <span className="at-cterm-label">{label}</span>
      {items.map((x) => (
        <button key={x.id + x.title} className="at-cterm-opt" role="option" aria-selected={false} onClick={() => onPick(x.id)}>
          <span className="at-ellipsis">{x.title}</span>
          {x.meta && <span className="at-cterm-meta at-ellipsis">{x.meta}</span>}
        </button>
      ))}
    </div>
  );

  return (
    <div ref={box} className="at-pop at-cterm-pop" style={align === 'right' ? { right: 0 } : { left: 0 }} role="dialog" aria-label="Compare with">
      <input
        autoFocus
        className="at-cterm-input"
        placeholder="Compare with…"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && found[0]) onPick(found[0].id); }}
      />
      <div role="listbox" aria-label="Choices" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {term.trim()
          ? (found.length ? list('Matches', found) : <span className="at-cterm-meta" style={{ padding: '2px 8px' }}>No match yet.</span>)
          : (
            <>
              {list('Your searches', yours)}
              {list('Worth comparing', worth)}
              {!yours.length && !worth.length && <span className="at-cterm-meta" style={{ padding: '2px 8px' }}>Type a name to compare with.</span>}
            </>
          )}
      </div>
    </div>
  );
}

/** The ⇄ Compare button, when one search is open. ⌘⇧C opens it too. */
export function CompareTermButton({ base }: { base: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'c') { e.preventDefault(); setOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <span className="at-cterm-anchor">
      <button className="at-ghost at-cterm-btn" aria-label="Compare" aria-haspopup="dialog" aria-expanded={open} aria-keyshortcuts="Meta+Shift+C" title="Compare with another search (⌘⇧C)" onClick={() => setOpen(!open)}>
        <span aria-hidden="true">⇄</span><span className="at-cterm-btn-label">Compare</span>
      </button>
      {open && <Slot keep={base} align="left" onClose={() => setOpen(false)} onPick={(id) => { setOpen(false); intents.compareWith(pairId(base, id)); }} />}
    </span>
  );
}

/** The two terms of the open comparison, as pills. */
export function CompareTermPills({ pair }: { pair: [string, string] }) {
  const v = useView();
  const { compare } = useCompare(v);
  const [slot, setSlot] = useState<'a' | 'b' | null>(null);
  const segs = usePath();
  const [a, b] = pair;
  // Swapping or replacing a side changes this step, it doesn't add one to the path.
  const here = segs.find((x) => x.current)?.index ?? 0;
  const repair = (p: string) => { if (here > 0) intents.goTo(here - 1); intents.compareWith(p); };
  // The pair's own titles, else each entry's (a pair the data can't compare still names its sides).
  const liteA = useEntryLite(compare ? null : a, undefined);
  const liteB = useEntryLite(compare ? null : b, undefined);
  const title = (w: 'a' | 'b') => (w === 'a' ? compare?.a.title ?? liteA?.title : compare?.b.title ?? liteB?.title) ?? '…';
  const pill = (w: 'a' | 'b') => {
    const keep = w === 'a' ? b : a;
    return (
      <span className="at-cterm-anchor">
        <span className={`at-cterm-pill ${w}`}>
          <button className="at-cterm-pill-main" aria-haspopup="dialog" aria-expanded={slot === w} title={`Replace ${title(w)}`} onClick={() => setSlot(slot === w ? null : w)}>
            <span className={`at-cterm-dot ${w}`} aria-hidden="true" />
            <span className="at-ellipsis">{title(w)}</span>
          </button>
          <button className="at-cterm-x" aria-label={`Drop ${title(w)}`} title={`Drop ${title(w)}, keep ${title(w === 'a' ? 'b' : 'a')}`} onClick={() => void intents.openAnywhere(keep)}>×</button>
        </span>
        {slot === w && (
          <Slot keep={keep} align="left" onClose={() => setSlot(null)} onPick={(id) => {
            setSlot(null);
            repair(w === 'a' ? pairId(id, b) : pairId(a, id));
          }} />
        )}
      </span>
    );
  };
  return (
    <span className="at-cterm-pills" role="group" aria-label="Compared">
      {pill('a')}
      <button className="at-ghost at-cterm-swap" aria-label="Swap the two sides" title="Swap" onClick={() => repair(pairId(b, a))}>⇄</button>
      {pill('b')}
    </span>
  );
}

/** Drop handlers for the header: a recent dropped on it is compared with what is open. */
export function useTermDrop(base: string | undefined, pair: [string, string] | null) {
  const [over, setOver] = useState(false);
  const carries = (e: DragEvent) => Array.from(e.dataTransfer.types).includes(TERM_DRAG);
  return {
    over,
    props: {
      onDragOver: (e: DragEvent) => { if (!base || !carries(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'link'; setOver(true); },
      onDragLeave: (e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false); },
      onDrop: (e: DragEvent) => {
        setOver(false);
        const id = e.dataTransfer.getData(TERM_DRAG);
        if (!base || !id) return;
        e.preventDefault();
        // Comparing already: the drop replaces the second side.
        const a = pair ? pair[0] : base;
        if (id !== a) intents.compareWith(pairId(a, id));
      },
    },
  };
}
