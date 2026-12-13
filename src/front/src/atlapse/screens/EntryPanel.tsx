'use client';
// S3: image or shape, facts with their sources, text with links, the two
// Here at other times, Connections, then Elsewhere at the same time (less
// important), Sources and Save.
import { useState } from 'react';
import { intents, useApp, useConnections, useEntry, usePrefetch, useSources, useStrips } from '../hooks';
import { useHinge } from '../hooks/scenes';
import type { ViewState } from '../hooks';
import { sourcesLine } from '../domain/sources';
import { formatRange, formatTime } from '../domain/time';
import { TYPE_ONE } from '../domain/types';
import { TYPE_COLOR } from '../tokens';
import { Prose } from '../ui/Prose';
import { ReadMore } from '../ui/ReadMore';
import { EntryImage, EntryShape, Icon, Row, Skeleton, SourceMark, SourcesDiffer, entryMeta } from '../ui/primitives';

const SHOWN_GROUPS = 3;

export function EntryPanel({ v }: { v: ViewState }) {
  const { data: e, isError } = useEntry(v.focus, v.topic);
  const sources = useSources();
  const strips = useStrips(v.focus, !!e);
  const { groups: conn, status: connState } = useConnections(v.focus, v.topic, !!e);
  const hinge = useHinge();
  const saved = useApp((s) => s.saved.some((x) => x.id === v.focus));
  const prefetch = usePrefetch();
  const [allConn, setAllConn] = useState(false);
  const [sourcesOpen, setSourcesOpen] = useState(false);

  if (isError) return <p className="at-muted" style={{ paddingRight: 36 }}>This entry isn’t available from the sources you have switched on. Turn them back on in Settings.</p>;
  if (!e) return <Skeleton lines={6} />;

  const landed = !!hinge && v.focus === v.topic;
  const isPerson = e.type === 'person';
  const groups = allConn ? conn : conn.slice(0, SHOWN_GROUPS);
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
        <figure style={{ margin: '0 36px 0 0', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <EntryImage src={e.media.url} type={isPerson ? 'person' : 'work'} alt={e.media.alt} width={0} height={0} fallback={null} style={{ width: '100%', height: 'auto', maxHeight: 280, aspectRatio: 'auto', objectFit: 'contain', borderRadius: 12, boxShadow: 'none' }} />
          <figcaption className="at-muted" style={{ fontSize: 11 }}>
            {e.media.credit} · {e.media.licence}
            {commons && <> · <a href={commons.url} target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>file page</a></>}
          </figcaption>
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
          <span style={{ fontSize: 13, color: TYPE_COLOR[e.type], fontWeight: 500 }}>{TYPE_ONE[e.type]} · {e.kind}</span>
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

      {e.place && !strips.near && <StripPending title="Here, at other times" failed={strips.nearState === 'error'} />}
      {e.place && strips.near && (
        <section className="at-section" aria-label="Here, at other times">
          <div className="at-section-head">
            <h3 className="at-h3">Here, at other times</h3>
            {strips.near.total > 0 && <button className="at-link" style={{ fontSize: 13, color: 'var(--at-ink2)' }} onClick={() => void intents.showAll('near', e.id)}>Show all{strips.near.total > strips.near.items.length ? ` ${strips.near.total}` : ''}</button>}
          </div>
          <span className="at-sub">Within {strips.near.km} km of {e.place.name} · any date · by date</span>
          {strips.near.items.length === 0 && <span className="at-muted" style={{ fontSize: 13 }}>Nothing else known here yet.</span>}
          {strips.near.items.map((x) => (
            <Row key={x.id} e={x} compact meta={[formatTime(x.time), x.distanceKm !== undefined ? `${x.distanceKm} km` : ''].filter(Boolean).join(' · ')} onClick={() => void intents.openAnywhere(x.id)} onHover={() => prefetch.start(x.id)} onLeave={prefetch.cancel} />
          ))}
        </section>
      )}

      {connState !== 'success' && <StripPending title="Connections" failed={connState === 'error'} />}
      {conn.length > 0 && (
        <section className="at-section" aria-label="Connections" style={{ gap: 4 }}>
          <h3 className="at-h3" style={{ padding: '10px 0 4px' }}>Connections</h3>
          {groups.map((g) => (
            <div key={g.label} style={{ display: 'flex', flexDirection: 'column' }}>
              <span className="at-row-meta" style={{ padding: '6px 0 2px' }}>{g.label}</span>
              {g.rows.map((r) => (
                <Row
                  key={r.link + r.target.id} e={r.target} compact
                  meta={formatTime(r.target.time)}
                  onClick={() => void intents.follow(r.link, r.target.id, r.out)}
                  onHover={() => prefetch.start(r.target.id)} onLeave={prefetch.cancel}
                  right={<>{r.out && <span className="at-out">↗</span>}<SourceMark ids={r.sources} sources={sources} /></>}
                />
              ))}
            </div>
          ))}
          {conn.length > SHOWN_GROUPS && (
            <button className="at-link" style={{ alignSelf: 'flex-start', padding: '8px 0 0', fontSize: 13, color: 'var(--at-ink2)' }} onClick={() => setAllConn(!allConn)}>
              {allConn ? 'Fewer connections' : `All connections (${connCount})`}
            </button>
          )}
        </section>
      )}

      {e.time && !strips.sameTime && <StripPending title="Elsewhere, at the same time" failed={strips.sameState === 'error'} />}
      {e.time && strips.sameTime && (
        <section className="at-section" aria-label="Elsewhere, at the same time">
          <div className="at-section-head">
            <h3 className="at-h3">Elsewhere, at the same time</h3>
            {strips.sameTime.total > 0 && <button className="at-link" style={{ fontSize: 13, color: 'var(--at-ink2)' }} onClick={() => void intents.showAll('sameTime', e.id)}>Show all{strips.sameTime.total > strips.sameTime.items.length ? ` ${strips.sameTime.total}` : ''}</button>}
          </div>
          <span className="at-sub">{strips.sameTime.window ? formatRange(strips.sameTime.window) : ''} · anywhere · most important first</span>
          {strips.sameTime.items.length === 0 && <span className="at-muted" style={{ fontSize: 13 }}>Nothing else known from then yet.</span>}
          {strips.sameTime.items.map((x) => (
            <Row key={x.id} e={x} compact meta={[formatTime(x.time), x.place?.name].filter(Boolean).join(' · ')} onClick={() => void intents.openAnywhere(x.id)} onHover={() => prefetch.start(x.id)} onLeave={prefetch.cancel} />
          ))}
        </section>
      )}

      <section className="at-section" style={{ gap: 10, paddingTop: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <button className="at-ghost" aria-expanded={sourcesOpen} onClick={() => setSourcesOpen(!sourcesOpen)} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 40, padding: '0 10px', marginLeft: -10, fontSize: 13, color: 'var(--at-ink2)' }}>
            {Icon.list}{sourcesLine(recordIds, sources)}
          </button>
          <button className="at-btn" aria-pressed={saved} onClick={() => void intents.toggleSave(e.id)}>{Icon.bookmark}{saved ? 'Saved' : 'Save'}</button>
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

/** A strip still loading (it can take a few seconds the first time), or one the server could not build. */
function StripPending({ title, failed }: { title: string; failed: boolean }) {
  return (
    <section className="at-section" aria-label={title} aria-busy={!failed}>
      <h3 className="at-h3">{title}</h3>
      {failed ? <span className="at-muted" style={{ fontSize: 13 }}>Couldn’t load this just now. Wikipedia may be busy; try again in a moment.</span> : <Skeleton lines={3} />}
    </section>
  );
}
