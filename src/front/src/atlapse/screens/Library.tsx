'use client';
// S4: saved entries as a gallery of cards with a mini timeline, and a search field.
import { useQueries } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { intents, useApp, useEnabledSources } from '../hooks';
import { libraryQuery } from '../hooks/library';
import { formatYear, ticks, timeAnchor } from '../domain/time';
import { TYPE_COLOR } from '../tokens';
import { EntryShape, Icon, entryMeta } from '../ui/primitives';

export function Library() {
  const saved = useApp((s) => s.saved);
  const sources = useEnabledSources();
  const [filter, setFilter] = useState('');
  const lites = useQueries({ queries: saved.map((x) => libraryQuery(x.id, sources)) });
  const items = saved
    .map((x, i) => ({ saved: x, e: lites[i]?.data ?? null }))
    .filter((x) => !filter.trim() || x.saved.title.toLowerCase().includes(filter.trim().toLowerCase()));
  const dated = items.filter((x) => x.e?.time).map((x) => ({ id: x.saved.id, t: timeAnchor(x.e!.time!), type: x.e!.type, title: x.e!.title }));
  const range = useMemo<[number, number]>(() => {
    if (!dated.length) return [1700, 2000];
    const ts = dated.map((d) => d.t);
    const a = Math.min(...ts), b = Math.max(...ts);
    const pad = Math.max(10, (b - a) * 0.08);
    return [a - pad, b + pad];
  }, [dated]);
  const X = (t: number) => ((t - range[0]) / (range[1] - range[0])) * 100;

  return (
    <div className="at-library">
      <header className="at-header" style={{ gap: 16, padding: '0 28px' }}>
        <span style={{ fontSize: 15, fontWeight: 600 }}>Library</span>
        <span className="at-muted" style={{ fontSize: 13 }}>{saved.length} saved {saved.length === 1 ? 'entry' : 'entries'} · private to you</span>
      </header>
      <div style={{ flex: 1, overflowY: 'auto', padding: '28px 40px', display: 'flex', flexDirection: 'column', gap: 24 }}>
        <label className="at-searchbox" style={{ height: 44, width: 420, padding: '0 16px', flexShrink: 0 }}>
          <span className="at-muted">{Icon.search}</span>
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search saved entries" aria-label="Search saved entries" style={{ fontSize: 14 }} />
        </label>
        {saved.length === 0 ? (
          <p className="at-muted">Nothing saved yet. Open an entry and press Save: it appears here, private to you.</p>
        ) : (
          <>
            <div className="at-card" style={{ position: 'relative', flexShrink: 0, height: 64 }} aria-label="Saved entries on a timeline">
              <div style={{ position: 'absolute', left: 24, right: 24, top: 34, height: 1, background: 'var(--at-line)' }} />
              <div style={{ position: 'absolute', left: 24, right: 24, top: 0, bottom: 0 }}>
                {dated.map((d) => (
                  <span key={d.id} title={d.title} style={{ position: 'absolute', left: `${X(d.t)}%`, top: 34, width: 10, height: 10, transform: 'translate(-50%,-50%) rotate(45deg)', background: TYPE_COLOR[d.type], border: '1.5px solid var(--at-halo)' }} />
                ))}
                {ticks(range, 6).map((t) => (
                  <span key={t} className="at-row-meta" style={{ position: 'absolute', left: `${X(t)}%`, top: 42, transform: 'translateX(-50%)', fontSize: 11 }}>{formatYear(t)}</span>
                ))}
              </div>
            </div>
            <div className="at-grid" style={{ gap: 16 }}>
              {items.map(({ saved: s, e }) => (
                <button key={s.id} className="at-tile" onClick={() => intents.openSaved(s)} style={{ padding: 18, gap: 10 }}>
                  {e ? <EntryShape e={e} size={40} /> : null}
                  <span className="at-serif" style={{ fontSize: 21, lineHeight: 1.15 }}>{s.title}</span>
                  <span className="at-row-meta" style={{ fontSize: 13 }}>{e ? entryMeta(e) : 'Not available from the sources you have switched on'}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
