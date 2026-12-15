'use client';
// S1: "What are you curious about?" over a slowly turning globe.
import { useEffect, useRef, useState } from 'react';
import type { Resolution, Suggestion } from '../data/contract';
import { intents, useSuggest } from '../hooks';
import { TYPE_LABEL } from '../domain/types';
import { Icon, TypeShape } from '../ui/primitives';

const DEMOS = ['Vincent van Gogh', 'Age of Revolutions', 'Mercury'];
/** Comparison demos (compare-design.md): typed as two things. */
const COMPARE_DEMOS = ['Miles Davis and Coltrane', 'Marx and Engels', 'covid vs plague', 'Boeing vs Airbus'];

export function Start() {
  const [term, setTerm] = useState('');
  const [debounced, setDebounced] = useState('');
  const [active, setActive] = useState(-1);
  const [miss, setMiss] = useState<Extract<Resolution, { kind: 'none' }> | null>(null);
  /** What is being looked up, from Enter, the button, a suggestion or a demo pill. */
  const [busy, setBusy] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const suggestions = useSuggest(debounced);

  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(term), 50);
    return () => clearTimeout(t);
  }, [term]);

  const groups = (['person', 'event', 'work', 'place', 'idea'] as const)
    .map((t) => ({ type: t, rows: suggestions.filter((s) => s.type === t) }))
    .filter((g) => g.rows.length);
  const flat: Suggestion[] = groups.flatMap((g) => g.rows);

  const run = async (label: string, job: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(label);
    try { await job(); } finally { setBusy(null); }
  };
  const submit = (q: string) => {
    if (!q.trim()) return;
    setMiss(null);
    return run(q, async () => {
      const r = await intents.search(q);
      if (r.kind === 'none') setMiss(r);
    });
  };
  const pick = (sg: Suggestion) => run(sg.title, () => intents.openSuggestion(sg, term));

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(flat.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      if (active >= 0 && flat[active]) void pick(flat[active]);
      else void submit(term);
    } else if (e.key === 'Escape') setTerm('');
  };

  const open = !busy && term.trim().length > 0 && flat.length > 0;

  return (
    <div className="at-start">
      <h1>What are you curious about?</h1>
      <div style={{ position: 'relative', width: 600, pointerEvents: 'auto' }}>
        <label htmlFor="at-q" style={{ position: 'absolute', left: -9999 }}>Search</label>
        <div className={busy ? 'at-searchbox busy' : 'at-searchbox'} aria-busy={!!busy}>
          <span className="at-muted">{Icon.search}</span>
          <input
            id="at-q" ref={input} value={term} autoComplete="off" role="combobox" aria-expanded={open} aria-controls="at-suggest"
            aria-activedescendant={active >= 0 ? `at-s-${active}` : undefined}
            onChange={(e) => { setTerm(e.target.value); setActive(-1); setMiss(null); }} onKeyDown={onKey}
            placeholder="A person, a place, an event, a work, an idea"
          />
          <button className="at-go" aria-label={busy ? 'Searching' : 'Search'} disabled={!!busy} onClick={() => void submit(term)}>{busy ? <span className="at-spinner" aria-hidden="true" /> : Icon.arrow}</button>
        </div>
        {open && (
          <div className="at-suggest" id="at-suggest" role="listbox">
            {groups.map((g) => (
              <div key={g.type} role="group" aria-label={TYPE_LABEL[g.type]}>
                <div style={{ padding: '8px 12px 4px', fontSize: 12, fontWeight: 500, color: 'var(--at-muted)' }}>{TYPE_LABEL[g.type]}</div>
                {g.rows.map((s) => {
                  const i = flat.indexOf(s);
                  return (
                    <button key={s.id} id={`at-s-${i}`} role="option" aria-selected={i === active} className="at-row" onMouseEnter={() => setActive(i)} onClick={() => void pick(s)}>
                      <TypeShape type={s.type} title={s.title} year={Number(s.meta.match(/\d{3,4}/)?.[0])} size={32} />
                      <span style={{ flex: 1, minWidth: 0, fontSize: 15 }}>{s.title}</span>
                      <span className="at-row-meta" style={{ fontSize: 13 }}>{s.meta}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        )}
        {busy && (
          <div className="at-searching" role="status">Looking up “{busy}” in Wikipedia and Wikidata…</div>
        )}
        {miss && !open && !busy && (
          <div className="at-suggest" role="status" style={{ padding: '14px 18px', gap: 8 }}>
            <span>No results for “{miss.term}”.</span>
            <span className="at-muted" style={{ fontSize: 13 }}>Try one of: {miss.suggestions.join(', ')}.</span>
          </div>
        )}
        {!open && !miss && !busy && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 18 }}>
            {DEMOS.map((d) => (
              <button key={d} className="at-pill" onClick={() => void submit(d)}>{d}</button>
            ))}
          </div>
        )}
        {!open && !miss && !busy && (
          <div className="at-cmp-demos">
            <span className="at-muted">Compare</span>
            {COMPARE_DEMOS.map((d) => (
              <button key={d} className="at-pill small" onClick={() => void submit(d)}>{d}</button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
