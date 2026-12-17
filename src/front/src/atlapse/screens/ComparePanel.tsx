'use client';
// The reading panel for a comparison (compare-design.md §3): the pair, the
// verdict that answers "do these overlap, and where?", the calendar or aligned
// switch, then the overlap ladder, time first. Sourced rungs and computed rungs
// are labelled as such, and every row carries its sources.
import { useState } from 'react';
import { intents, useCompare, useComparePartners, useSources, type ViewState } from '../hooks';
import { RUNGS, type CompareSide } from '../domain/compare';
import { formatYear } from '../domain/time';
import { SourceMark, Skeleton, TypeShape } from '../ui/primitives';

function SideHead({ side, which, onOpen }: { side: CompareSide; which: 'a' | 'b'; onOpen?: () => void }) {
  const body = (
    <>
      <span className={`at-cmp-key ${which}`} aria-hidden="true" />
      <TypeShape type={side.type} title={side.title} year={Math.floor(side.span[0])} size={36} />
      <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <span className="at-serif" style={{ fontSize: 20, lineHeight: 1.15 }}>{side.title}</span>
        <span className="at-row-meta">{side.kind} · {formatYear(Math.floor(side.span[0]))}–{side.span[1] >= 2025 ? 'today' : formatYear(Math.floor(side.span[1]))}</span>
      </span>
    </>
  );
  return onOpen
    ? <button className="at-row at-cmp-side" onClick={onOpen} title={`Open ${side.title}`}>{body}</button>
    : <div className="at-row at-cmp-side" style={{ cursor: 'default' }}>{body}</div>;
}

export function ComparePanel({ v }: { v: ViewState }) {
  const { compare: c, align, status } = useCompare(v);
  const sources = useSources();
  if (!c) return status === 'pending' ? <Skeleton lines={6} /> : <p className="at-muted">Can’t compare these two in the demo data. Real data compares any two entries.</p>;

  const rungs = RUNGS.map((r) => ({ ...r, items: c.items.filter((x) => x.rung === r.id) }))
    .filter((r) => r.items.length && (r.id !== 'echo' || align === 'aligned'));
  const echoes = c.items.filter((x) => x.rung === 'echo').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} data-testid="compare-panel">
      <div className="at-cmp-pair">
        <SideHead side={c.a} which="a" onOpen={c.a.topic ? () => void intents.openAnywhere(c.a.id) : undefined} />
        <span className="at-cmp-swap" aria-hidden="true">⇄</span>
        <SideHead side={c.b} which="b" onOpen={c.b.topic ? () => void intents.openAnywhere(c.b.id) : undefined} />
      </div>

      <p className="at-serif at-cmp-verdict">{c.verdict}</p>

      {c.alignLabel && (
        <div className="at-cmp-align" role="group" aria-label="Time axis">
          <button aria-pressed={align === 'calendar'} onClick={() => intents.setAlign('calendar')}>Calendar</button>
          <button aria-pressed={align === 'aligned'} onClick={() => intents.setAlign('aligned')}>{c.alignLabel}</button>
        </div>
      )}
      {align === 'aligned' && c.mode === 'spread' && (
        <p className="at-row-meta" style={{ margin: '-8px 0 0' }}>Each counted from its first record. Aligned, not the same time.</p>
      )}

      {rungs.map((r) => (
        <section key={r.id} className="at-section" aria-label={r.label} style={{ gap: 2 }}>
          <div className="at-section-head">
            <h3 className="at-h3" style={{ margin: 0 }}>{r.label}</h3>
            <span className="at-row-meta">{r.kind} · {r.items.length}</span>
          </div>
          {r.items.map((x) => {
            const body = (
              <>
                <TypeShape type={x.type} title={x.title} year={Math.floor(x.t)} size={32} />
                <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1 }}>
                  <span style={{ fontSize: 14 }}>{x.title} <SourceMark ids={x.src} sources={sources} /></span>
                  <span className="at-row-meta">{[x.when, x.where].filter(Boolean).join(' · ')}</span>
                  {x.note && <span className="at-row-meta" style={{ fontStyle: 'italic' }}>{x.note}</span>}
                </span>
              </>
            );
            return x.entry
              ? <button key={x.title} className="at-row" onClick={() => void intents.openAnywhere(x.entry!)}>{body}</button>
              : <div key={x.title} className="at-row" style={{ cursor: 'default' }}>{body}</div>;
          })}
        </section>
      ))}

      {align === 'calendar' && echoes > 0 && (
        <button className="at-link" style={{ alignSelf: 'flex-start', fontSize: 13 }} onClick={() => intents.setAlign('aligned')}>
          {echoes} echoes show in the {c.alignLabel?.toLowerCase()} view
        </button>
      )}

      <section className="at-section" style={{ paddingTop: 12, gap: 6 }}>
        <span className="at-row-meta">From Wikipedia and Wikidata. “Same place” and “same time” rows are computed from where and when each was, never a claim that they met.</span>
        {/* The stub's pairs are written by hand; the API's pairs are Wikidata ids. */}
        {!/^Q\d+~Q\d+$/.test(c.id) && <span className="at-cmp-mock">Mockup data, written by hand for this design. Not ingested.</span>}
      </section>
    </div>
  );
}

/**
 * Compare, beside Save on an entry: partners ranked by overlap, best first.
 * Any pair can also be typed in the search field ("covid vs plague").
 */
export function CompareButton({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const partners = useComparePartners(open ? id : undefined);
  return (
    <span style={{ position: 'relative' }}>
      <button className="at-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} data-testid="compare-btn">
        <span aria-hidden="true" style={{ fontSize: 15, lineHeight: 1 }}>⇄</span>Compare
      </button>
      {open && (
        <div className="at-pop at-menu at-cmp-menu" role="menu">
          <div className="at-menu-label">Compare {title} with…</div>
          {partners.map((p) => (
            <button key={p.compare} role="menuitem" className="at-side-item" onClick={() => { setOpen(false); intents.compareWith(p.compare); }}>
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.title}</span>
              <span className="at-row-meta">{p.note}</span>
            </button>
          ))}
          {!partners.length && <div className="at-row-meta" style={{ padding: '4px 10px' }}>Nothing to compare with yet.</div>}
          <div className="at-row-meta" style={{ padding: '6px 10px 4px' }}>Or type two things in a new search, like “covid vs plague”.</div>
        </div>
      )}
    </span>
  );
}
