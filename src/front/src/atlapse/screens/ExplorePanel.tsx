'use client';
// "What happened here" (map click) and "Show all" on a strip: the
// neighbourhood becomes the scope, with true totals by type.
import { intents, useApp, usePrefetch, useExplore } from '../hooks';
import type { ViewState } from '../hooks';
import { formatRange, formatTime } from '../domain/time';
import { Row, Skeleton } from '../ui/primitives';
import { TypeFilter } from '../ui/TypeFilter';

export function ExplorePanel({ v }: { v: ViewState }) {
  const { data: x } = useExplore(v);
  const prefetch = usePrefetch();
  const sections = useApp((s) => s.prefs.sections) ?? 'tags';
  if (!x) return <Skeleton lines={5} />;
  const near = v.filter.near;
  const chip = v.filter.types?.length === 1 ? v.filter.types[0] : null;
  const title = near?.name ? `${near.name}, all dates` : x.title;
  const total = Object.values(x.byType).reduce((a, b) => a + (b ?? 0), 0);
  const meta = near
    ? `${total} entries within ${near.km} km${x.span ? ` · ${formatRange(x.span)}` : ''} · most important first`
    : `${total} entries${v.filter.time ? ` in ${formatRange(v.filter.time)}` : ''} · anywhere · most important first`;

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingRight: 36 }}>
        <span className="at-muted" style={{ fontSize: 13 }}>{near ? (near.name ? 'Here, at other times · show all' : 'What happened here') : 'Elsewhere, at the same time · show all'}</span>
        <h2 className="at-h2" style={{ fontSize: 32 }}>{title}</h2>
        <div style={{ fontSize: 13, color: 'var(--at-ink2)' }}>{meta}</div>
      </div>
      <TypeFilter style={sections} chip={chip} total={total} counts={x.byType} onPick={(t) => intents.setTypes(t ? [t] : [])} />
      {x.items.length === 0 && <p className="at-muted">Nothing known within 50 km of this point yet.</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {x.items.map((e) => (
          <Row key={e.id} e={e}
            meta={[formatTime(e.time), near && e.distanceKm !== undefined ? `${e.distanceKm} km from the point` : e.place?.name].filter(Boolean).join(' · ')}
            onClick={() => void intents.openAnywhere(e.id)} onHover={() => prefetch.start(e.id)} onLeave={prefetch.cancel} />
        ))}
      </div>
      <span className="at-row-meta">{near ? 'Click elsewhere on the map to move the point.' : 'Brush the timeline to narrow the range.'}</span>
    </>
  );
}
