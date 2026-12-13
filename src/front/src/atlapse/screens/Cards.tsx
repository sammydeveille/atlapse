'use client';
// When few entries have a place on Earth, they show here instead of the map:
// the topic itself as a lead plate, then the rest as plates in one tab per
// type, so a topic with many entries stays short.
import { useEffect, useState } from 'react';
import { ENTRY_TYPES, type EntryLite, type EntryType } from '../data/contract';
import { TYPE_LABEL, TYPE_ONE } from '../domain/types';
import { TYPE_COLOR } from '../tokens';
import { EntryImage, TypeShape, entryMeta } from '../ui/primitives';

function Picture({ e, lead }: { e: EntryLite; lead?: boolean }) {
  const blank = <span className="at-plate-blank"><TypeShape type={e.type} title={e.title} year={e.time?.y} size={lead ? 64 : 44} /></span>;
  return (
    <span className={lead ? 'at-plate-pic lead' : 'at-plate-pic'}>
      <EntryImage src={e.thumb} type={e.type === 'person' ? 'work' : e.type} alt="" width={lead ? 280 : 200} height={lead ? 200 : 150} mode="fit" fallback={blank}
        style={{ width: '100%', height: '100%', borderRadius: 0, boxShadow: 'none' }} />
    </span>
  );
}

export function Cards({ cards, topic, onOpen }: { cards: EntryLite[]; topic: string; onOpen: (id: string) => void }) {
  const [tab, setTab] = useState<EntryType | null>(null);
  useEffect(() => setTab(null), [topic]);
  const lead = cards.find((e) => e.id === topic);
  const rest = cards.filter((e) => e !== lead);
  const groups = ENTRY_TYPES.map((t) => ({ t, items: rest.filter((e) => e.type === t) })).filter((g) => g.items.length);
  // One type at a time, as tabs, so a topic with many entries stays short: the first type until another is picked.
  const current = groups.find((g) => g.t === tab) ?? groups[0];

  return (
    <>
      {lead && (
        <button className="at-plate-lead" onClick={() => onOpen(lead.id)}>
          <Picture e={lead} lead />
          <span className="at-plate-lead-text">
            <span className="at-typeline" style={{ fontSize: 13, fontWeight: 500, color: TYPE_COLOR[lead.type] }}>{TYPE_ONE[lead.type]}{lead.kind ? ` · ${lead.kind}` : ''}</span>
            <span className="at-h2" style={{ fontSize: 30 }}>{lead.title}</span>
            {lead.summary && <span className="at-plate-summary">{lead.summary}</span>}
            <span className="at-row-meta">{rest.length} related {rest.length === 1 ? 'entry' : 'entries'}, few with a place on Earth, so they show here instead of on the map.</span>
          </span>
        </button>
      )}
      {current && (
        <section className="at-plates-group" aria-label={TYPE_LABEL[current.t]}>
          <div className="at-tabs at-typetabs at-plates-tabs" role="tablist" aria-label="Entry types">
            {groups.map(({ t, items }) => (
              <button key={t} role="tab" className="at-typetab" aria-selected={t === current.t} aria-pressed={t === current.t} onClick={() => setTab(t)}>
                <span className="dot" style={{ background: TYPE_COLOR[t] }} />{TYPE_LABEL[t]}<span className="n">{items.length}</span>
              </button>
            ))}
          </div>
          <div className="at-plates" role="tabpanel">
            {current.items.map((e) => (
              <button key={e.id} className="at-plate" onClick={() => onOpen(e.id)} title={e.title}>
                <Picture e={e} />
                <span className="at-plate-title">{e.title}</span>
                <span className="at-plate-meta">{entryMeta(e)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
