'use client';
// The lineage: what the timeline shows when it is expanded (ui-spec.md §4,
// "Lineage"). The topic's ideas sit at their start year on the timeline's own
// scale, linked by sourced "led to" and "drew on" links. Ideas from other
// topics sit under a hairline and open anywhere. With a person open, their
// path through the ideas is drawn in clay. Dragging across either view zooms
// into that bracket of years, as on the timeline.
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { lineageSpan } from '../domain/datafit';
import type { Lineage as LineageData } from '../data/contract';
import { intents, useApp, useConnections, useEntry, useSources, type ViewState } from '../hooks';
import { layoutLineage, lineageT, lineageX, threadPath, NODE_H, type RoutedLink } from '../domain/lineage';
import { formatRange, formatYear, timeAnchor, timeEnd, ticks } from '../domain/time';
import { DragHandle, Icon, SourceMark } from '../ui/primitives';
import type { Works as WorksData } from '../data/contract';
import { WorksGraph } from './Works';

/** The expanded timeline's tabs: the topic's lineage and the open person's works, whichever are there. */
export type DeepTabs = { tab: 'lineage' | 'works'; lineage: boolean; works: WorksData | null; who: string | null };

/**
 * Drag across the graph's background to pick a bracket of years; release zooms
 * into it, as the timeline does. Nodes, works and links keep their own clicks.
 */
function useBracketDrag(range: [number, number], width: number) {
  const [sel, setSel] = useState<{ x0: number; x1: number } | null>(null);
  const left = useRef(0);
  const x = (e: ReactPointerEvent) => Math.max(0, Math.min(width, e.clientX - left.current));
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !width || (e.target as Element).closest('button, a, .at-lineage-hit, .at-pop')) return;
    left.current = e.currentTarget.getBoundingClientRect().left;
    e.currentTarget.setPointerCapture(e.pointerId);
    const at = x(e);
    setSel({ x0: at, x1: at });
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => { if (sel) setSel({ ...sel, x1: x(e) }); };
  const end = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!sel) return;
    setSel(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (e.type !== 'pointerup' || Math.abs(sel.x1 - sel.x0) <= 6) return;
    const T = lineageT(range, width);
    intents.bracket([T(Math.min(sel.x0, sel.x1)), T(Math.max(sel.x0, sel.x1))]);
  };
  const shown = sel && Math.abs(sel.x1 - sel.x0) > 2 ? { a: Math.min(sel.x0, sel.x1), b: Math.max(sel.x0, sel.x1) } : null;
  const years = shown ? [lineageT(range, width)(shown.a), lineageT(range, width)(shown.b)] as [number, number] : null;
  return { handlers: { onPointerDown, onPointerMove, onPointerUp: end, onPointerCancel: end }, shown, years };
}

const EMPTY: LineageData = { nodes: [], links: [] };

export function Lineage({ v, lineage: data, status, range, tabs }: { v: ViewState; lineage: LineageData | undefined; status: 'pending' | 'error' | 'success'; range: [number, number]; tabs: DeepTabs }) {
  const showWorks = tabs.tab === 'works' && !!tabs.works;
  const lineage = data ?? EMPTY;
  const height = useApp((s) => s.prefs.lineageHeight);
  const h0 = useRef(height);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [hover, setHover] = useState<string | null>(null);
  const sources = useSources();
  const drag = useBracketDrag(range, size.w);
  const entry = useEntry(v.focus, v.topic).data;
  const { groups } = useConnections(entry?.type === 'person' ? v.focus : undefined, v.topic);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The timeline zooms to the topic's own ideas, so a few far-off dates (a 6th-century origin) don't crush the rest.
  const zoomed = useRef<string | null>(null);
  useEffect(() => {
    if (showWorks || !data || !v.topic || zoomed.current === v.topic) return;
    zoomed.current = v.topic;
    if (v.timelineRange) return;
    const span = lineageSpan(data.nodes.filter((n) => !n.out && n.time).map((n) => timeAnchor(n.time!)), range);
    if (span) intents.zoomTimeline(span);
  }, [data, v.topic, v.timelineRange, range, showWorks]);

  const byId = useMemo(() => new Map(lineage.nodes.map((n) => [n.id, n])), [lineage]);
  const layout = useMemo(() => {
    if (!size.w || !size.h) return null;
    const nodes = lineage.nodes.filter((n) => n.time).map((n) => ({ id: n.id, title: n.title, t: timeAnchor(n.time!), out: n.out }));
    return layoutLineage({ nodes, links: lineage.links }, range, size.w, size.h);
  }, [lineage, range, size]);

  const open = v.focus && byId.has(v.focus) ? v.focus : null;
  const near = new Set<string>();
  if (open) for (const l of lineage.links) if (l.from === open || l.to === open) near.add(l.from === open ? l.to : l.from);

  // A person's path: the lineage ideas their connections point at.
  const threadIds = new Set(groups.flatMap((g) => g.rows.map((r) => r.target.id)).filter((id) => byId.has(id)));
  const thread = entry?.type === 'person' && threadIds.size >= 2 && layout ? layout.nodes.filter((n) => threadIds.has(n.id)) : [];
  const threading = thread.length >= 2;

  const state = (id: string): string => {
    if (threading) return threadIds.has(id) ? 'thread' : 'faded';
    if (!open) return '';
    return id === open ? 'open' : near.has(id) ? 'lit' : 'faded';
  };
  const linkState = (l: RoutedLink): string => {
    if (threading) return 'faded';
    if (!open) return '';
    return l.from === open || l.to === open ? 'lit' : 'faded';
  };

  const X = size.w ? lineageX(range, size.w) : null;
  const grid = X ? ticks(range, Math.max(3, Math.floor(size.w / 90))) : [];
  const openNode = open ? byId.get(open) : undefined;
  const span = X && openNode?.time && timeEnd(openNode.time) > timeAnchor(openNode.time) ? [X(timeAnchor(openNode.time)), X(Math.min(range[1], timeEnd(openNode.time)))] : null;
  const placedOpen = open && layout ? layout.nodes.find((n) => n.id === open) : undefined;
  const hovered = hover && layout ? layout.links.find((l) => l.id === hover) : undefined;
  const hoveredData = hovered ? lineage.links.find((l) => l.id === hovered.id) : undefined;

  return (
    <section className="at-lineage" aria-label={showWorks ? 'Works' : 'Lineage'} data-testid="lineage" style={{ height }}>
      <DragHandle className="at-lineage-drag" axis="y" label={showWorks ? 'Resize works' : 'Resize lineage'} onStart={() => { h0.current = height; }} onMove={(_, dy) => intents.setLineageHeight(h0.current - dy)} />
      <div className="at-lineage-head">
        {tabs.lineage && tabs.works ? (
          <div className="at-deeptabs" role="group" aria-label="Expanded timeline">
            <button className="at-deeptab" aria-pressed={!showWorks} onClick={() => intents.setDeepTab('lineage')}>Lineage</button>
            <button className="at-deeptab" aria-pressed={showWorks} onClick={() => intents.setDeepTab('works')}>Works<span className="n">{tabs.works.total}</span></button>
          </div>
        ) : <strong style={{ fontWeight: 600 }}>{showWorks ? 'Works' : 'Lineage'}</strong>}
      </div>
      <button className="at-tab at-tab-down" onClick={intents.toggleLineage} aria-label="Collapse the timeline" title="Collapse">{Icon.down}</button>
      <div className="at-lineage-graph" ref={box} style={showWorks ? { overflowY: 'hidden' } : undefined} {...drag.handlers}>
        {drag.shown && drag.years && (
          <div className="at-lsel" style={{ left: drag.shown.a, width: drag.shown.b - drag.shown.a, top: box.current?.scrollTop ?? 0 }} aria-hidden="true">
            <div className="at-tl-sel" style={{ left: '50%' }}><b>{formatRange(drag.years)}</b><span>Release to zoom in</span></div>
          </div>
        )}
        {showWorks && tabs.works && <WorksGraph v={v} works={tabs.works} range={range} size={size} />}
        {!showWorks && <>
        {status === 'pending' && <div className="at-lineage-note">Reading how these ideas link, from Wikipedia and Wikidata…</div>}
        {status === 'error' && <div className="at-lineage-note">The lineage couldn't be read just now.</div>}
        {status === 'success' && !lineage.links.length && <div className="at-lineage-note">No sourced links between this topic's ideas yet, so there is no lineage to draw.</div>}
        {layout && X && lineage.links.length > 0 && (
          <div style={{ position: 'relative', height: layout.height }}>
            <svg className="at-lineage-svg" width={size.w} height={layout.height} aria-hidden="true">
              {grid.map((t) => (
                <g key={t}>
                  <line x1={X(t)} x2={X(t)} y1={18} y2={layout.height} className="at-lineage-grid" />
                  <text x={X(t) + 4} y={14} className="at-lineage-tick">{formatYear(t)}</text>
                </g>
              ))}
              {layout.bandY !== null && <line x1={0} x2={size.w} y1={layout.bandY} y2={layout.bandY} className="at-lineage-band" />}
              {span && placedOpen && <rect x={span[0]} y={placedOpen.y + NODE_H / 2 + 4} width={Math.max(2, span[1] - span[0])} height={3} rx={1.5} className="at-lineage-span" />}
              {layout.links.map((l) => (
                <path key={l.id} d={l.d} className={`at-lineage-link ${l.kind} ${linkState(l)} ${hover === l.id ? 'hover' : ''}`} />
              ))}
              {threading && <path d={threadPath(thread)} className="at-lineage-thread" />}
            </svg>
            <svg className="at-lineage-hits" width={size.w} height={layout.height}>
              {layout.links.map((l) => (
                <path key={l.id} d={l.d} className="at-lineage-hit" onPointerEnter={() => setHover(l.id)} onPointerLeave={() => setHover((h) => (h === l.id ? null : h))} />
              ))}
            </svg>
            {layout.nodes.map((n) => (
              <button
                key={n.id}
                className={`at-lnode ${n.out ? 'out' : ''} ${state(n.id)}`}
                style={{ left: n.x0, top: n.y - NODE_H / 2, width: n.x1 - n.x0 }}
                onClick={() => void (n.out ? intents.openAnywhere(n.id) : intents.open(n.id))}
                aria-current={n.id === open ? 'true' : undefined}
                title={`${n.title}, ${formatYear(n.t)}${n.out ? ', in another topic' : ''}`}
              >
                <span className="at-lnode-ring" />
                <span className="at-ellipsis">{n.title}</span>
                {n.out && <span className="at-out">↗</span>}
              </button>
            ))}
            {hovered && hoveredData && (
              <div className="at-pop at-lineage-pop" style={{ left: Math.min(size.w - 280, Math.max(8, hovered.mid[0] - 130)), top: hovered.mid[1] + 10 }} role="tooltip">
                <div style={{ fontSize: 13 }}>
                  <strong style={{ fontWeight: 600 }}>{byId.get(hoveredData.from)?.title}</strong> {hoveredData.label} <strong style={{ fontWeight: 600 }}>{byId.get(hoveredData.to)?.title}</strong>
                  <SourceMark ids={hoveredData.sources} sources={sources} />
                </div>
                {hoveredData.sentence && <div className="at-serif" style={{ fontSize: 14, lineHeight: 1.4, color: 'var(--at-ink2)' }}>{hoveredData.sentence}</div>}
              </div>
            )}
          </div>
        )}
        </>}
      </div>
    </section>
  );
}
