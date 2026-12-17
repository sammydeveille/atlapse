'use client';
// The right panel on a collection's page: what its searches hold together.
// Totals, the mix of types, each search's years on one scale, the entries
// found in more than one search, and the places they share. The reader can
// close it; the header's Overview button brings it back.
import { useRef, useState } from 'react';
import { ENTRY_TYPES, type EntryType } from '../data/contract';
import type { CollectionSummary } from '../domain/collection';
import { formatYear } from '../domain/time';
import { TYPE_LABEL, initials } from '../domain/types';
import { intents, useApp, useOpenCollection, type Collection, type Search } from '../hooks';
import { useCollectionOverview } from '../hooks/collection';
import { TYPE_COLOR } from '../tokens';
import { DragHandle, Icon, TypeShape } from '../ui/primitives';
import { NameField, StyleButton } from './Collections';

const years = (r: [number, number]) => (Math.round(r[0]) === Math.round(r[1]) ? formatYear(r[0]) : `${formatYear(r[0])}–${formatYear(r[1])}`);
const plural = (n: number, one: string, many: string) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

/** One line that says what the collection is, from its numbers. */
function lineOf(s: CollectionSummary): string {
  const parts = [`${plural(s.counted, 'search', 'searches')}, ${plural(s.total, 'entry', 'entries')}`];
  if (s.span) parts.push(`from ${years(s.span)}`);
  const head = parts.join(' ');
  if (s.counted < 2) return `${head}.`;
  return s.shared.length ? `${head}. ${plural(s.shared.length, 'entry turns', 'entries turn')} up in more than one search.` : `${head}. No entry turns up in more than one search yet.`;
}

function TypeMix({ byType, total }: { byType: Partial<Record<EntryType, number>>; total: number }) {
  const types = ENTRY_TYPES.filter((t) => byType[t]);
  return (
    <section className="at-cov-section" aria-label="What they hold">
      <h3 className="at-h3">What they hold</h3>
      <div className="at-cov-mix" role="img" aria-label={types.map((t) => `${TYPE_LABEL[t]} ${byType[t]}`).join(', ')}>
        {types.map((t) => <span key={t} style={{ flex: `${byType[t]} 1 0`, background: TYPE_COLOR[t] }} title={`${TYPE_LABEL[t]}: ${byType[t]} of ${total}`} />)}
      </div>
      <div className="at-cov-legend">
        {types.map((t) => (
          <span key={t}><span className="at-cov-dot" style={{ background: TYPE_COLOR[t] }} />{TYPE_LABEL[t]} <span className="at-muted">{byType[t]}</span></span>
        ))}
      </div>
    </section>
  );
}

function Spans({ s }: { s: CollectionSummary }) {
  const rows = s.spans.filter((x) => x.span);
  if (!rows.length || !s.span) return null;
  const [a, b] = s.span;
  const w = Math.max(1, b - a);
  const pct = (y: number) => `${((y - a) / w) * 100}%`;
  return (
    <section className="at-cov-section" aria-label="Each search in time">
      <h3 className="at-h3">Each search in time</h3>
      <div className="at-cov-spans">
        {s.overlap && rows.length > 1 && (
          <span className="at-cov-overlay" aria-hidden="true"><span style={{ left: pct(s.overlap[0]), width: `max(2px, ${((s.overlap[1] - s.overlap[0]) / w) * 100}%)` }} /></span>
        )}
        {rows.map((x) => (
          <button key={x.search} className="at-cov-span" onClick={() => intents.openRecent(x.search)} title={`${x.title}: ${years(x.span!)}`}>
            <span className="at-ellipsis">{x.title}</span>
            <span className="at-cov-track"><span style={{ left: pct(x.span![0]), width: `max(6px, ${((x.span![1] - x.span![0]) / w) * 100}%)` }} /></span>
          </button>
        ))}
        <div className="at-cov-axis"><span />{[a, (a + b) / 2, b].map((y, i) => <span key={i}>{formatYear(y)}</span>)}</div>
      </div>
      {s.overlap && rows.length > 1 && <p className="at-cov-note">All {rows.length} meet in {years(s.overlap)}.</p>}
    </section>
  );
}

function Shared({ s, searches }: { s: CollectionSummary; searches: Search[] }) {
  if (!s.shared.length) return null;
  const titleOf = (id: string) => searches.find((x) => x.id === id)?.title ?? '';
  const order = searches.map((x) => x.id);
  return (
    <section className="at-cov-section" aria-label="In more than one search">
      <h3 className="at-h3">In more than one search</h3>
      <div className="at-cov-list">
        {s.shared.slice(0, 8).map((x) => (
          <button key={x.entry.id} className="at-cov-row" onClick={() => intents.openInSearch(x.in[0], x.entry.id)} title={`Open ${x.entry.title} in ${titleOf(x.in[0])}`}>
            <TypeShape type={x.entry.type} title={x.entry.title} year={x.entry.time?.y} size={26} />
            <span className="at-ellipsis" style={{ flex: 1, minWidth: 0 }}>{x.entry.title}</span>
            <span className="at-cov-in" aria-label={`In ${x.in.map(titleOf).join(', ')}`}>
              {[...x.in].sort((p, q) => order.indexOf(p) - order.indexOf(q)).map((id) => <span key={id} title={titleOf(id)}>{initials(titleOf(id)) || titleOf(id).slice(0, 1).toUpperCase() || '?'}</span>)}
            </span>
          </button>
        ))}
      </div>
      {s.shared.length > 8 && <p className="at-cov-note">and {s.shared.length - 8} more.</p>}
    </section>
  );
}

function Places({ s }: { s: CollectionSummary }) {
  const top = s.places.slice(0, 5);
  if (!top.length) return null;
  const max = top[0].n;
  return (
    <section className="at-cov-section" aria-label="Where">
      <h3 className="at-h3">Where</h3>
      <div className="at-cov-places">
        {top.map((p) => (
          <div key={p.name} className="at-cov-place">
            <span className="at-ellipsis">{p.name}</span>
            <span className="at-cov-bar"><span style={{ width: `${(p.n / max) * 100}%` }} /></span>
            <span className="at-muted">{p.n}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

const TRASH = (
  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />
  </svg>
);

/** The panel's foot: a quiet Delete, which asks once inline before it goes. Searches stay in Recents. */
function DeleteCollection({ collection, count }: { collection: Collection; count: number }) {
  const [asking, setAsking] = useState(false);
  return (
    <footer className="at-cov-foot">
      {asking ? (
        <div className="at-cov-confirm" role="group" aria-label={`Delete ${collection.name}?`}>
          <p>
            Delete <strong>{collection.name}</strong>?{' '}
            {count ? `Its ${plural(count, 'search stays', 'searches stay')} in Recents.` : 'It has no searches.'}
          </p>
          <div>
            <button className="at-ghost" onClick={() => setAsking(false)} autoFocus>Cancel</button>
            <button className="at-cov-delete-go" onClick={() => intents.deleteCollection(collection.id)}>Delete collection</button>
          </div>
        </div>
      ) : (
        <button className="at-cov-delete" onClick={() => setAsking(true)}>{TRASH}Delete collection</button>
      )}
    </footer>
  );
}

export function CollectionOverview({ collection, searches, summary, pending, uncounted }: {
  collection: Collection; searches: Search[]; summary: CollectionSummary | null; pending: boolean; uncounted: number;
}) {
  const width = useApp((s) => s.prefs.panelWidth);
  const w0 = useRef(width);
  const [renaming, setRenaming] = useState(false);
  return (
    <aside aria-label="Collection overview" className="at-panel at-cov" style={{ width }}>
      <DragHandle className="at-panel-drag" axis="x" label="Resize panel" onStart={() => { w0.current = width; }} onMove={(dx) => intents.setPanelWidth(w0.current - dx)} />
      <button className="at-cb at-cov-close" onClick={intents.toggleCollectionPanel} aria-label="Close overview" data-tip="Close">{Icon.close}</button>
      <div className="at-panel-scroll">
        <div className="at-panel-body" style={{ paddingTop: 28, gap: 24 }}>
          <header style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingRight: 36 }}>
            <div className="at-cov-id">
              <StyleButton collection={collection} size={44} />
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span className="at-cov-kicker">Collection overview</span>
                {renaming ? (
                  <NameField initial={collection.name} placeholder="Name the collection" label="Collection name" style={{ fontFamily: "'Newsreader', Georgia, serif", fontSize: 26, height: 38, padding: '0 8px', margin: '0 -8px' }}
                    onDone={(name) => { setRenaming(false); if (name) intents.renameCollection(collection.id, name); }} />
                ) : (
                  <h2 style={{ margin: 0 }}>
                    <button className="at-cov-name at-serif" onClick={() => setRenaming(true)} title="Rename">{collection.name}</button>
                  </h2>
                )}
              </div>
            </div>
            {summary && <p className="at-serif" style={{ margin: 0, fontSize: 16, lineHeight: 1.45, color: 'var(--at-ink2)' }}>{lineOf(summary)}</p>}
          </header>
          {searches.length === 0 ? (
            <p className="at-muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>Add searches to this collection to see what they hold together: their years, their places, and the entries they share.</p>
          ) : !summary ? (
            pending ? <p className="at-muted" role="status" style={{ margin: 0, fontSize: 14 }}>Reading the searches…</p>
              : <p className="at-muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>These searches have no topic to count yet: comparisons and lists of meanings aren’t summed up here.</p>
          ) : (
            <>
              <div className="at-cov-stats">
                <div><span className="at-serif">{summary.total.toLocaleString()}</span><span>{summary.total === 1 ? 'entry' : 'entries'}</span></div>
                <div><span className="at-serif">{summary.span ? years(summary.span) : 'None'}</span><span>years covered</span></div>
                <div><span className="at-serif">{summary.placeCount.toLocaleString()}</span><span>{summary.placeCount === 1 ? 'place' : 'places'}</span></div>
              </div>
              <TypeMix byType={summary.byType} total={summary.total} />
              <Spans s={summary} />
              <Shared s={summary} searches={searches} />
              <Places s={summary} />
              {(pending || uncounted > 0) && (
                <p className="at-cov-note">
                  {pending ? 'Still reading some searches. ' : ''}
                  {uncounted > 0 ? `${plural(uncounted, 'search', 'searches')} without a topic (a comparison or a list of meanings) ${uncounted === 1 ? 'isn’t' : 'aren’t'} counted.` : ''}
                </p>
              )}
            </>
          )}
          <DeleteCollection collection={collection} count={searches.length} />
        </div>
      </div>
    </aside>
  );
}

/** The panel for the open collection, when the reader keeps it open. */
export function CollectionAside() {
  const open = useOpenCollection();
  const shown = useApp((s) => s.prefs.collectionPanelOpen ?? true);
  const { summary, pending, uncounted } = useCollectionOverview(open?.searches ?? []);
  if (!open || !shown) return null;
  return <CollectionOverview collection={open.collection} searches={open.searches} summary={summary} pending={pending} uncounted={uncounted} />;
}
