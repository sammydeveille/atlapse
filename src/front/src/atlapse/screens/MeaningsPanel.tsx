'use client';
// Ambiguous with no dominant meaning: the meanings as cards over the empty map.
import { useEffect, useState } from 'react';
import type { Meaning } from '../data/contract';
import { intents } from '../hooks';
import { useResolvedMeanings } from '../hooks/meanings';
import { TypeShape } from '../ui/primitives';

export function MeaningsPanel({ term }: { term: string }) {
  const meanings = useResolvedMeanings(term);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => setNote(null), [term]);
  const pick = (m: Meaning) => (m.topic ? void intents.pickMeaning(m) : setNote(`“${m.title}” isn’t in the demo data yet.`));
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingRight: 36 }}>
        <h2 className="at-h2">“{term}”</h2>
        <div style={{ fontSize: 14, color: 'var(--at-ink2)' }}>Several meanings, none clearly the main one. Pick one to open its topic.</div>
      </div>
      {note && <div className="at-note" role="status">{note}</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {meanings.map((m) => (
          <button key={m.title} className="at-row at-card" style={{ margin: 0, width: '100%', padding: 14, gap: 14 }} onClick={() => pick(m)}>
            <TypeShape type={m.type} title={m.title} size={40} />
            <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span style={{ fontSize: 15, fontWeight: 500 }}>{m.title}</span>
              <span className="at-row-meta">{m.meta}</span>
            </span>
            {m.count !== undefined && <span className="at-row-meta" style={{ whiteSpace: 'nowrap' }}>{m.count} entries</span>}
          </button>
        ))}
      </div>
    </>
  );
}
