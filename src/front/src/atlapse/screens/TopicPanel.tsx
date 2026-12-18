'use client';
// S2: the topic's name, one line, "N entries · span · from …", the lead
// paragraph with live links, type chips, then the entries by type.
import { useState } from 'react';
import { ENTRY_TYPES, type EntryType } from '../data/contract';
import { intents, useApp, usePrefetch, useSources, useTopic, useTopicAll } from '../hooks';
import type { ViewState } from '../hooks';
import { sourcesList } from '../domain/sources';
import { formatRange } from '../domain/time';
import { TYPE_LABEL } from '../domain/types';
import { Prose } from '../ui/Prose';
import { ReadMore } from '../ui/ReadMore';
import { TypeFilter } from '../ui/TypeFilter';
import { useHeldHeight } from '../ui/useHeldHeight';
import { EntryImage, Row, Skeleton } from '../ui/primitives';

const PER_TYPE = 3;

export function TopicPanel({ v }: { v: ViewState }) {
  const { data: t, isError } = useTopic(v);
  const all = useTopicAll(v.topic).data;
  const sources = useSources();
  const prefetch = usePrefetch();
  const [expanded, setExpanded] = useState<EntryType | null>(null);
  const sections = useApp((s) => s.prefs.sections) ?? 'tags';
  const held = useHeldHeight<HTMLDivElement>(v.topic);
  if (isError) return <p className="at-muted">This topic isn’t available from the sources you have switched on.</p>;
  if (!t || !all) return <Skeleton lines={5} />;

  const chip = v.filter.types?.length === 1 ? v.filter.types[0] : null;
  const span = all.stats.span;
  const filtered = !!(v.filter.time || chip);
  const meta = filtered
    ? `${t.stats.total} of ${t.unfilteredTotal} entries${v.filter.time ? ` in ${formatRange(v.filter.time)}` : ''} · from ${sourcesList(all.stats.sources, sources)}`
    : `${t.unfilteredTotal} entries${span ? ` · ${formatRange(span)}` : ''} · from ${sourcesList(all.stats.sources, sources)}`;
  // First visit to a topic: the server sends what it has so far and the rest follows.
  const gathering = t.pending || all.pending;
  const counts = t.stats.byType;
  const seed = all.members.find((m) => m.id === t.seed);
  const allCount = Object.values(counts).reduce((a, b) => a + (b ?? 0), 0);

  return (
    <>
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start', paddingRight: 36 }}>
        {seed?.thumb && (
          <button className="at-ghost" onClick={() => intents.open(seed.id)} title={`Open ${seed.title} (image from Wikimedia Commons; credit and licence on the entry)`} style={{ padding: 0, border: 'none', background: 'none', cursor: 'pointer', flexShrink: 0 }}>
            <EntryImage src={seed.thumb} type={seed.type} alt={seed.title} width={seed.type === 'person' ? 84 : 112} height={84} fallback={null} mode="adapt" />
          </button>
        )}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <h2 className="at-h2">{t.title}</h2>
          <div style={{ fontSize: 15, color: 'var(--at-ink2)' }}>{t.line}</div>
          <div className="at-muted" style={{ fontSize: 13 }}>{meta}</div>
          {gathering && <div className="at-muted at-gathering" role="status" style={{ fontSize: 13 }}>Gathering more entries from Wikipedia and Wikidata…</div>}
        </div>
      </div>
      <ReadMore resetKey={t.seed}>
        <Prose segs={t.lead} topic={t.seed} onFollow={(link, to, out) => void intents.follow(link, to, out)} />
      </ReadMore>
      <TypeFilter style={sections} chip={chip} total={allCount} counts={counts} onPick={(ty) => { held.hold(); intents.setTypes(ty ? [ty] : []); }} />
      <div ref={held.ref} style={{ display: 'flex', flexDirection: 'column', gap: 18, ...held.style }}>
      {t.members.length === 0 && <p className="at-muted">Nothing in this topic matches.</p>}
      {ENTRY_TYPES.filter((ty) => t.members.some((m) => m.type === ty)).map((ty) => {
        const rows = t.members.filter((m) => m.type === ty);
        const limit = chip || expanded === ty ? rows.length : PER_TYPE;
        return (
          <div key={ty} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '6px 0', fontSize: 12, fontWeight: 600, color: 'var(--at-ink2)' }}>
              {TYPE_LABEL[ty]}<span style={{ fontWeight: 400, color: 'var(--at-muted)' }}>{rows.length}</span>
            </div>
            {rows.slice(0, limit).map((e) => (
              <Row key={e.id} e={e} onClick={() => intents.open(e.id)} onHover={() => prefetch.start(e.id, t.seed)} onLeave={prefetch.cancel} />
            ))}
            {rows.length > limit && (
              <button className="at-link" style={{ alignSelf: 'flex-start', fontSize: 13, padding: '6px 0', color: 'var(--at-ink2)' }} onClick={() => setExpanded(ty)}>
                Show all {rows.length} {TYPE_LABEL[ty].toLowerCase()}
              </button>
            )}
          </div>
        );
      })}
      </div>
    </>
  );
}
