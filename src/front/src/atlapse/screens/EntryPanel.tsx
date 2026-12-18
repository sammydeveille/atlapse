'use client';
// S3: image or shape, facts with their sources, text with links, then
// Connections, Here at other times and Around that time as one row of tabs,
// so only one list takes the height at a time. Sources and Save close it.
import { useEffect, useState, type ReactNode } from 'react';
import { intents, useApp, useConnections, useEntry, usePrefetch, useSources, useStrips } from '../hooks';
import { useHinge } from '../hooks/scenes';
import type { ViewState } from '../hooks';
import { sourcesLine } from '../domain/sources';
import { formatRange, formatTime, timeAnchor } from '../domain/time';
import { TYPE_ONE } from '../domain/types';
import { TYPE_COLOR } from '../tokens';
import { Prose } from '../ui/Prose';
import { ReadMore } from '../ui/ReadMore';
import { useHeldHeight } from '../ui/useHeldHeight';
import { EntryImage, EntryShape, Icon, Row, Skeleton, SourceMark, SourcesDiffer, entryMeta } from '../ui/primitives';
import { CompareButton } from './ComparePanel';

const SHOWN_GROUPS = 3;
/** Rows shown in a connection group before "Show N more". */
const SHOWN_ROWS = 5;

export function EntryPanel({ v }: { v: ViewState }) {
  const { data: e, isError } = useEntry(v.focus, v.topic);
  const sources = useSources();
  const strips = useStrips(v.focus, !!e);
  const { groups: conn, status: connState } = useConnections(v.focus, v.topic, !!e);
  const hinge = useHinge();
  const saved = useApp((s) => s.saved.some((x) => x.id === v.focus));
  const prefetch = usePrefetch();
  const [allConn, setAllConn] = useState(false);
  const [connTab, setConnTab] = useState<string | null>(null);
  useEffect(() => setConnTab(null), [v.focus]);
  // Switching a tab or a chip keeps the reader's place instead of jumping the panel.
  const held = useHeldHeight<HTMLDivElement>(v.focus);
  const [openGroups, setOpenGroups] = useState<string[]>([]);
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [creditOpen, setCreditOpen] = useState(false);
  useEffect(() => setCreditOpen(false), [v.focus]);

  if (isError) return <p className="at-muted" style={{ paddingRight: 36 }}>This entry isn’t available from the sources you have switched on. Turn them back on in Settings.</p>;
  if (!e) return <Skeleton lines={6} />;

  const landed = !!hinge && v.focus === v.topic;
  const isPerson = e.type === 'person';
  // Biggest groups first (Created 50, Mentioned 39…), so the first three are the ones with the most.
  const bySize = [...conn].sort((a, b) => b.rows.length - a.rows.length);
  // A chip per group: All stacks the biggest groups, a picked group shows on its own.
  const picked = bySize.find((g) => g.label === connTab) ?? null;
  const tabbed = !!picked;
  const groups = picked ? [picked] : allConn ? bySize : bySize.slice(0, SHOWN_GROUPS);
  const connCount = conn.reduce((n, g) => n + g.rows.length, 0);
  const recordIds = [...new Set(e.records.map((r) => r.source))];
  const commons = e.records.find((r) => r.source === 'commons');

  return (
    <>
      {landed && hinge && (
        <div className="at-card at-hinge-card">
          <span className="at-hinge-ring" />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--at-accent-text)' }}>{hinge.title}</span>
            <span style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--at-ink2)' }}>{hinge.text}<SourceMark ids={hinge.sources} sources={sources} /></span>
          </div>
        </div>
      )}

      {e.media?.url && (
        <figure className="at-figure" style={{ margin: '0 36px 0 0' }}>
          <span className="at-figure-pic">
          {/* The picture keeps its own shape (no letterbox), so the ⓘ sits on the picture's corner, not on an empty slot. */}
          <EntryImage src={e.media.url} type={isPerson ? 'person' : 'work'} alt={e.media.alt} width={0} height={0} fallback={null} style={{ display: 'block', width: 'auto', height: 'auto', maxWidth: '100%', maxHeight: 280, aspectRatio: 'auto', objectFit: 'contain', borderRadius: 12, boxShadow: 'none' }} />
          {/* The credit (author, licence, file page) sits behind a small ⓘ: quiet, but one hover, focus or tap away, as CC BY and BY-SA need. */}
          <figcaption className={creditOpen ? 'at-credit open' : 'at-credit'}>
            <button className="at-credit-i" aria-label="Image credit" aria-expanded={creditOpen} onClick={() => setCreditOpen(!creditOpen)}>i</button>
            <span className="at-credit-pop" role="note">
              {e.media.credit} · {e.media.licence}
              {commons && <> · <a href={commons.url} target="_blank" rel="noreferrer">file page</a></>}
            </span>
          </figcaption>
          </span>
        </figure>
      )}

      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', paddingRight: 36 }}>
        {!e.media?.url && (
          <div role="img" aria-label={`${TYPE_ONE[e.type]} shape`}
            style={{ flexShrink: 0, width: isPerson ? 88 : 112, height: 88, borderRadius: isPerson ? 999 : 12, background: 'var(--at-slot)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '0.5px solid rgba(var(--at-line-rgb),0.15)' }}>
            <EntryShape e={e} size={isPerson ? 52 : 44} />
          </div>
        )}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span className="at-typeline" style={{ fontSize: 13, color: TYPE_COLOR[e.type], fontWeight: 500 }}>{TYPE_ONE[e.type]} · {e.kind}</span>
          <h2 className="at-h2" style={{ fontSize: 30 }}>{e.title}</h2>
        </div>
      </div>

      {e.facts.length > 0 && (
        <dl className="at-facts">
          {e.facts.map((f) => (
            <div key={f.label} className="at-fact">
              <dt>{f.label}</dt>
              <dd>
                {f.value}
                {f.alternatives ? <SourcesDiffer label={f.label} alternatives={f.alternatives} sources={sources} /> : <SourceMark ids={f.sources} sources={sources} />}
              </dd>
            </div>
          ))}
        </dl>
      )}

      <ReadMore resetKey={`${v.topic}|${v.focus}`}>

        <Prose segs={e.text} topic={v.topic} onFollow={(link, to, out) => void intents.follow(link, to, out)} />

      </ReadMore>

      <AroundTabs held={held} e={e} strips={strips} connState={connState} connCount={new Set(conn.flatMap((g) => g.rows.map((r) => r.target.id))).size} connections={conn.length > 0 && (
        <>
          {bySize.length > 1 && (
            <div className="at-chips at-chips-sm" role="group" aria-label="Connection groups">
              <button className="at-chip" aria-pressed={!picked} onClick={() => { held.hold(); setConnTab(null); }}>All</button>
              {bySize.map((g) => (
                <button key={g.label} className="at-chip" aria-pressed={g === picked} onClick={() => { held.hold(); setConnTab(g === picked ? null : g.label); }}>
                  {g.label}<span className="n">{new Set(g.rows.map((r) => r.target.id)).size}</span>
                </button>
              ))}
            </div>
          )}
          {groups.map((g) => {
            // Newest first, undated last; a long group shows its first rows and opens on demand.
            const rows = [...new Map(g.rows.map((r) => [r.target.id, r])).values()].sort((p, q) => (q.target.time ? timeAnchor(q.target.time) : -Infinity) - (p.target.time ? timeAnchor(p.target.time) : -Infinity));
            const open = openGroups.includes(g.label);
            const shown = open ? rows : rows.slice(0, SHOWN_ROWS);
            return (
            <div key={g.label} style={{ display: 'flex', flexDirection: 'column' }}>
              {!tabbed && <span className="at-row-meta" style={{ padding: '6px 0 2px' }}>{g.label}{rows.length > SHOWN_ROWS ? ` · ${rows.length}` : ''}</span>}
              {shown.map((r) => (
                <Row
                  key={r.link + r.target.id} e={r.target} compact
                  meta={formatTime(r.target.time)}
                  onClick={() => void intents.follow(r.link, r.target.id, r.out)}
                  onHover={() => prefetch.start(r.target.id)} onLeave={prefetch.cancel}
                  right={<SourceMark ids={r.sources} sources={sources} />}
                />
              ))}
              {rows.length > SHOWN_ROWS && (
                <button className="at-readmore" style={{ alignSelf: 'flex-start' }} aria-expanded={open} onClick={() => setOpenGroups((o) => (open ? o.filter((x) => x !== g.label) : [...o, g.label]))}>
                  {open ? 'Show fewer' : `Show ${rows.length - SHOWN_ROWS} more`}
                </button>
              )}
            </div>
            );
          })}
          {!tabbed && conn.length > SHOWN_GROUPS && (
            <button className="at-link" style={{ alignSelf: 'flex-start', padding: '8px 0 0', fontSize: 13, color: 'var(--at-ink2)' }} onClick={() => setAllConn(!allConn)}>
              {allConn ? 'Fewer connections' : `All connections (${connCount})`}
            </button>
          )}
        </>
      )} />

      <section className="at-section" style={{ gap: 10, paddingTop: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <button className="at-ghost at-icon-btn" aria-expanded={sourcesOpen} onClick={() => setSourcesOpen(!sourcesOpen)} aria-label={`Sources: ${sourcesLine(recordIds, sources).replace(/^From /, '')}`} title="Sources" style={{ marginLeft: -6, color: 'var(--at-ink2)' }}>
            {Icon.list}
          </button>
          <span style={{ display: 'flex', gap: 8 }}>
            <CompareButton id={e.id} title={e.title} />
            <button className="at-btn" aria-pressed={saved} onClick={() => void intents.toggleSave(e.id)}>{Icon.bookmark}{saved ? 'Saved' : 'Save'}</button>
          </span>
        </div>
        {sourcesOpen && (
          <div className="at-card" style={{ display: 'flex', flexDirection: 'column' }}>
            {e.records.map((r) => {
              const s = sources.find((x) => x.id === r.source);
              return (
                <div key={r.source} style={{ display: 'grid', gridTemplateColumns: '48px minmax(0,1fr)', gap: 10, padding: '12px 14px', borderBottom: '0.5px solid rgba(var(--at-line-rgb),0.1)' }}>
                  <span className="at-srcmark" style={{ justifySelf: 'start', margin: 0 }}>{s?.short}</span>
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <a href={r.url} target="_blank" rel="noreferrer" style={{ fontSize: 14, fontWeight: 500, color: 'var(--at-ink)' }}>{s?.label}</a>
                    <span className="at-row-meta">{r.detail} · fetched {r.fetchedAt}</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

type Strips = ReturnType<typeof useStrips>;
type AroundKind = 'conn' | 'near' | 'same';

/**
 * Connections, Here at other times and Around that time, one tab each: only
 * the picked list takes the panel's height. A tab shows once there is
 * something to show, or while it is still loading.
 */
function AroundTabs({ held, e, strips, connState, connCount, connections }: {
  held: ReturnType<typeof useHeldHeight<HTMLDivElement>>;
  e: { id: string; place?: { name: string }; time?: unknown }; strips: Strips; connState: 'pending' | 'error' | 'success'; connCount: number; connections: ReactNode;
}) {
  const kinds: AroundKind[] = [...(connState !== 'success' || connCount > 0 ? ['conn' as const] : []), ...(e.place ? ['near' as const] : []), ...(e.time ? ['same' as const] : [])];
  const [tab, setTab] = useState<AroundKind | null>(null);
  useEffect(() => setTab(null), [e.id]);
  if (!kinds.length) return null;
  const shown = tab && kinds.includes(tab) ? tab : kinds[0];
  const count = (k: AroundKind) => (k === 'conn' ? connCount : (k === 'near' ? strips.near : strips.sameTime)?.total ?? 0);
  return (
    <section className="at-section" aria-label={AROUND_LABEL[shown]} style={{ gap: 4, paddingTop: 10 }}>
      <div className="at-seg" role="tablist" aria-label="Around this entry" style={{ gridTemplateColumns: `repeat(${kinds.length}, minmax(0, 1fr))` }}>
        {kinds.map((k) => (
          <button key={k} role="tab" className="at-seg-btn" aria-selected={shown === k} onClick={() => { held.hold(); setTab(k); }}>
            <span className="at-ellipsis">{AROUND_LABEL[k]}</span>
            {count(k) > 0 && <span className="n">{count(k).toLocaleString()}</span>}
          </button>
        ))}
      </div>
      <div role="tabpanel" ref={held.ref} style={{ display: 'flex', flexDirection: 'column', gap: 4, ...held.style }}>
        {shown === 'conn'
          ? (connState === 'success' ? connections : connState === 'error' ? <Failed /> : <Skeleton lines={3} />)
          : <AroundStrip kind={shown} e={e} strips={strips} />}
      </div>
    </section>
  );
}

const Failed = () => <span className="at-muted" style={{ fontSize: 13 }}>Couldn’t load this just now. Wikipedia may be busy; try again in a moment.</span>;

const AROUND_LABEL = { conn: 'Connections', near: 'Same place', same: 'Around that time' } as const;

function AroundStrip({ kind, e, strips }: { kind: 'near' | 'same'; e: { id: string; place?: { name: string } }; strips: Strips }) {
  const prefetch = usePrefetch();
  const near = kind === 'near';
  const strip = near ? strips.near : strips.sameTime;
  const failed = near ? strips.nearState === 'error' : strips.sameState === 'error';
  const showAll = strip && strip.total > 0 && <button className="at-link" style={{ fontSize: 13, color: 'var(--at-ink2)', whiteSpace: 'nowrap' }} onClick={() => void intents.showAll(near ? 'near' : 'sameTime', e.id)}>Show all{strip.total > strip.items.length ? ` ${strip.total}` : ''}</button>;
  const sub = near && strips.near ? `Within ${strips.near.km} km of ${e.place!.name} · any date · by date` : !near && strips.sameTime?.window ? `${formatRange(strips.sameTime.window)} · anywhere · most important first` : '';
  const body = !strip ? (failed ? <Failed /> : <Skeleton lines={3} />) : (
    <>
      {strip.items.length === 0 && <span className="at-muted" style={{ fontSize: 13 }}>{near ? 'Nothing else known here yet.' : 'Nothing else known from then yet.'}</span>}
      {strip.items.map((x) => (
        <Row key={x.id} e={x} compact
          meta={near ? [formatTime(x.time), 'distanceKm' in x && x.distanceKm !== undefined ? `${x.distanceKm} km` : ''].filter(Boolean).join(' · ') : [formatTime(x.time), x.place?.name].filter(Boolean).join(' · ')}
          onClick={() => void intents.openAnywhere(x.id)} onHover={() => prefetch.start(x.id)} onLeave={prefetch.cancel} />
      ))}
    </>
  );
  return (
    <>
      {strip && <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, padding: '6px 0 2px' }}><span className="at-sub">{sub}</span>{showAll}</div>}
      {body}
    </>
  );
}
