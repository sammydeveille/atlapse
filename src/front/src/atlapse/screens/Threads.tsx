'use client';
// Threads (compare-design.md §5): the comparison's own chart, in the drawer
// above where the timeline sits. X is always shared time, in calendar years or
// on each side's own clock. Y is place: A's thread solid, B's hollow, moving
// between place rows. Where they share a row at the same time is a hinge, in
// clay. Under the rows, the two lanes of the timeline. For figures the Y axis
// is a value instead, and the chart takes the map's place.
import { useEffect, useMemo, useRef, useState } from 'react';
import { intents, useApp } from '../hooks';
import { axisT, crossings, orderRows, overlapOf, threadsRange, type Align, type Compare, type Side } from '../domain/compare';
import { formatYear, ticks } from '../domain/time';
import { DragHandle } from '../ui/primitives';

const GUTTER = 208;
const PAD_R = 28;
const ROW = 26;
const TOP = 30;
const GROUP_GAP = 18;

function useSize() {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { box, size };
}

function tickLabel(c: Compare, align: Align, t: number): string {
  if (align === 'calendar') return formatYear(t);
  if (c.alignUnit === 'month') return t === 0 ? 'first record' : `month ${t}`;
  return t === 0 ? 'born' : `age ${t}`;
}

type Seg = { row: number; s: number; e: number };

/** A side's path between rows: out to each new stay, and back when a trip ends inside a longer stay. */
function threadPath(segs: Seg[], X: (t: number) => number, Y: (row: number) => number): string {
  const sorted = [...segs].sort((p, q) => p.s - q.s || q.e - p.e);
  if (!sorted.length) return '';
  let d = '';
  const open: Seg[] = [sorted[0]];
  let cur = sorted[0];
  for (const n of sorted.slice(1)) {
    // Close trips that ended before this one started, going back to the stay still running.
    while (open.length > 1 && open[open.length - 1].e <= n.s) {
      const done = open.pop()!;
      const back = open[open.length - 1];
      if (back.row !== done.row) d += `M${X(done.e)},${Y(done.row)}V${Y(back.row)}`;
      cur = back;
    }
    if (n.row !== cur.row) d += `M${X(n.s)},${Y(cur.row)}V${Y(n.row)}`;
    if (n.e < cur.e) open.push(n); else { open.length = 0; open.push(n); }
    cur = n;
  }
  while (open.length > 1) {
    const done = open.pop()!;
    const back = open[open.length - 1];
    if (back.row !== done.row && done.e < back.e) d += `M${X(done.e)},${Y(done.row)}V${Y(back.row)}`;
  }
  return d;
}

/** A spread's front: its arrivals joined in the order they happened. */
function frontPath(segs: Seg[], X: (t: number) => number, Y: (row: number) => number): string {
  return [...segs].sort((p, q) => p.s - q.s).map((p, i) => `${i ? 'L' : 'M'}${X(p.s)},${Y(p.row)}`).join('');
}

export function ThreadsDrawer({ c, align }: { c: Compare; align: Align }) {
  const height = useApp((s) => s.prefs.lineageHeight);
  const h0 = useRef(height);
  const { box, size } = useSize();
  const [hover, setHover] = useState<string | null>(null);

  const rows = useMemo(() => orderRows(c, align), [c, align]);
  const range = useMemo(() => threadsRange(c, align), [c, align]);
  const spread = c.mode === 'spread';

  // Row positions, with a small gap and label where the group changes (only A, both, only B).
  const layout = useMemo(() => {
    let y = TOP;
    let prev: string | null = null;
    const ys: number[] = [];
    const groups: { y: number; label: string }[] = [];
    for (const r of rows) {
      if (r.group !== prev) {
        y += GROUP_GAP;
        groups.push({ y: y - 6, label: r.group === 'both' ? 'Both' : `Only ${r.group === 'a' ? c.a.short : c.b.short}` });
        prev = r.group;
      }
      ys.push(y + ROW / 2);
      y += ROW;
    }
    return { ys, groups, rowsEnd: y };
  }, [rows, c]);

  const w = size.w;
  const X = (t: number) => GUTTER + ((t - range[0]) / (range[1] - range[0])) * Math.max(10, w - GUTTER - PAD_R);
  const Y = (i: number) => layout.ys[i];
  const T = (side: Side, t: number) => axisT(c, side, t, align);
  const grid = w ? ticks(range, Math.max(3, Math.floor((w - GUTTER) / 90))) : [];

  const segs = (side: Side): Seg[] => rows.flatMap((r, i) => r[side].map(([s, e]) => ({ row: i, s: T(side, s), e: T(side, e) })));
  const aSegs = segs('a'), bSegs = segs('b');

  // Hinges on a row: the same place at the same time (calendar), or at the same point of each story (aligned).
  const overlaps = rows.flatMap((r, i) => r.a.flatMap(([as, ae]) => r.b.map(([bs, be]) => {
    const pad = spread ? (c.alignUnit === 'month' && align === 'aligned' ? 1.5 : 0.25) : 0;
    const o = overlapOf([T('a', as) - pad, T('a', ae) + pad], [T('b', bs) - pad, T('b', be) + pad]);
    return o ? { row: i, s: o[0], e: o[1] } : null;
  })).filter((x): x is Seg => !!x));

  const lanesY = layout.rowsEnd + 22;
  const laneA = lanesY + 10, laneB = lanesY + 30;
  const spanA: [number, number] = [T('a', c.a.span[0]), T('a', Math.min(c.a.span[1], 2025))];
  const spanB: [number, number] = [T('b', c.b.span[0]), T('b', Math.min(c.b.span[1], 2025))];
  const both = overlapOf(spanA, spanB);
  const contentH = laneB + 34;
  const apart = align === 'calendar' && !overlapOf(c.a.span, c.b.span);

  return (
    // Tall enough for every row and the two lanes, unless the reader dragged it taller.
    <section className="at-lineage at-threads" aria-label="Threads" data-testid="threads" style={{ height: Math.max(height, contentH + 58) }}>
      <DragHandle className="at-lineage-drag" axis="y" label="Resize threads" onStart={() => { h0.current = height; }} onMove={(_, dy) => intents.setLineageHeight(h0.current - dy)} />
      <div className="at-lineage-head">
        <strong style={{ fontWeight: 600 }}>Threads</strong>
        <span className="at-works-sub">{spread ? 'Where each reached, and when' : 'Where each was, and when'}</span>
        <span className="at-threads-key"><i className="a" />{c.a.short}</span>
        <span className="at-threads-key"><i className="b" />{c.b.short}</span>
        <span className="at-threads-key"><i className="h" />{align === 'aligned' ? 'Echo' : 'Hinge'}</span>
        {c.alignLabel && (
          <div className="at-cmp-align small" role="group" aria-label="Time axis" style={{ marginLeft: 'auto' }}>
            <button aria-pressed={align === 'calendar'} onClick={() => intents.setAlign('calendar')}>Calendar</button>
            <button aria-pressed={align === 'aligned'} onClick={() => intents.setAlign('aligned')}>{c.alignLabel}</button>
          </div>
        )}
      </div>
      <div className="at-lineage-graph" ref={box}>
        {w > 0 && (
          <svg className="at-threads-svg" width={w} height={contentH} role="img" aria-label={`${c.a.title} and ${c.b.title}, by place and time`}>
            {grid.map((t) => (
              <g key={t}>
                <line x1={X(t)} x2={X(t)} y1={TOP - 6} y2={contentH - 18} className="at-lineage-grid" />
                <text x={X(t) + 4} y={TOP - 10} className="at-lineage-tick">{tickLabel(c, align, t)}</text>
              </g>
            ))}
            {align === 'calendar' && c.hinges.filter((h) => h.t2).map((h) => (
              <g key={h.label}>
                <rect x={X(h.t)} width={Math.max(2, X(h.t2!) - X(h.t))} y={TOP - 4} height={contentH - TOP - 14} className="at-threads-hband" />
                <text x={X(h.t) + 4} y={contentH - 6} className="at-threads-hlabel">{h.label}</text>
              </g>
            ))}
            {layout.groups.map((g) => (
              <text key={g.label} x={16} y={g.y} className="at-threads-group">{g.label.toUpperCase()}</text>
            ))}
            {rows.map((r, i) => (
              <g key={r.place} onPointerEnter={() => setHover(r.place)} onPointerLeave={() => setHover((h) => (h === r.place ? null : h))}>
                <rect x={0} width={w} y={Y(i) - ROW / 2} height={ROW} className={`at-threads-row ${hover === r.place ? 'hover' : ''}`} />
                <text x={16} y={Y(i) + 4} className="at-threads-place">{r.place.length > 28 ? r.place.slice(0, 27) + '…' : r.place}</text>
                <title>{r.place}: {[r.a.length ? `${c.a.short} ${r.a.map(([s, e]) => (Math.floor(s) === Math.floor(e) ? formatYear(Math.floor(s)) : `${Math.floor(s)}–${Math.floor(e)}`)).join(', ')}` : '', r.b.length ? `${c.b.short} ${r.b.map(([s, e]) => (Math.floor(s) === Math.floor(e) ? formatYear(Math.floor(s)) : `${Math.floor(s)}–${Math.floor(e)}`)).join(', ')}` : ''].filter(Boolean).join(' · ')}</title>
              </g>
            ))}
            {overlaps.map((o, k) => (
              <rect key={k} x={X(o.s) - 3} width={Math.max(6, X(o.e) - X(o.s) + 6)} y={Y(o.row) - 10} height={20} rx={10}
                className={`at-threads-overlap ${align === 'aligned' ? 'echo' : ''}`} />
            ))}
            <path d={spread ? frontPath(aSegs, X, Y) : threadPath(aSegs, X, (i) => Y(i) - 3)} className="at-threads-link a" />
            <path d={spread ? frontPath(bSegs, X, Y) : threadPath(bSegs, X, (i) => Y(i) + 3)} className="at-threads-link b" />
            {aSegs.map((s, k) => spread || s.e - s.s < 0.2
              ? <circle key={`a${k}`} cx={X(s.s)} cy={Y(s.row) - (spread ? 0 : 3)} r={4.5} className="at-threads-a" />
              : <rect key={`a${k}`} x={X(s.s)} width={Math.max(3, X(s.e) - X(s.s))} y={Y(s.row) - 6} height={6} rx={3} className="at-threads-a" />)}
            {bSegs.map((s, k) => spread || s.e - s.s < 0.2
              ? <circle key={`b${k}`} cx={X(s.s)} cy={Y(s.row) + (spread ? 0 : 3)} r={4.5} className="at-threads-b" />
              : <rect key={`b${k}`} x={X(s.s)} width={Math.max(3, X(s.e) - X(s.s))} y={Y(s.row)} height={6} rx={3} className="at-threads-b" />)}

            {/* The timeline, in two lanes on one axis. */}
            <line x1={GUTTER} x2={w - PAD_R} y1={lanesY} y2={lanesY} className="at-threads-axis" />
            {both && <rect x={X(both[0])} width={Math.max(2, X(both[1]) - X(both[0]))} y={laneA - 7} height={laneB - laneA + 14} rx={4} className={`at-threads-both ${align === 'aligned' ? 'echo' : ''}`} />}
            <text x={16} y={laneA + 4} className="at-threads-lane">{c.a.short}</text>
            <rect x={X(spanA[0])} width={Math.max(3, X(spanA[1]) - X(spanA[0]))} y={laneA - 3} height={6} rx={3} className="at-threads-a" />
            <text x={16} y={laneB + 4} className="at-threads-lane">{c.b.short}</text>
            <rect x={X(spanB[0])} width={Math.max(3, X(spanB[1]) - X(spanB[0]))} y={laneB - 3} height={6} rx={3} className="at-threads-b" />
            {apart && (
              <text x={(X(spanA[0]) + X(spanB[1])) / 2} y={laneA + 14} textAnchor="middle" className="at-threads-note">
                {Math.round(Math.min(Math.abs(c.a.span[0] - c.b.span[1]), Math.abs(c.b.span[0] - c.a.span[1])))} years apart · switch to {c.alignLabel?.toLowerCase()}
              </text>
            )}
            {align === 'aligned' && (
              <text x={w - PAD_R} y={contentH - 6} textAnchor="end" className="at-threads-hlabel">Aligned, not the same time</text>
            )}
          </svg>
        )}
      </div>
    </section>
  );
}

/** Figures (compare-design.md §6.4): two series on one time axis, each side's events in its own lane, crossings as hinges. */
export function FiguresView({ c }: { c: Compare }) {
  const { box, size } = useSize();
  const [at, setAt] = useState<number | null>(null);
  const s = c.series!;
  const ts = [...s.a, ...s.b].map((p) => p[0]);
  const range: [number, number] = [Math.min(...ts) - 0.5, Math.max(...ts) + 0.5];
  const maxV = Math.max(...[...s.a, ...s.b].map((p) => p[1]));
  const t0 = ticks([0, maxV], 5);
  const step = t0[1] - t0[0];
  const vTicks = [...t0, ...(t0[t0.length - 1] < maxV ? [t0[t0.length - 1] + step] : [])];
  const top = 172, left = 72, right = 40;
  const w = size.w, h = size.h;
  const chartB = Math.max(top + 120, h - 150);
  const X = (t: number) => left + ((t - range[0]) / (range[1] - range[0])) * Math.max(10, w - left - right);
  const V = (v: number) => chartB - (v / (vTicks[vTicks.length - 1] || maxV)) * (chartB - top);
  const line = (pts: [number, number][]) => pts.map(([t, v], i) => `${i ? 'L' : 'M'}${X(t)},${V(v)}`).join('');
  const cross = crossings(s);
  const am = new Map(s.a), bm = new Map(s.b);
  const laneA = chartB + 52, laneB = chartB + 100;
  // Event labels in each lane: a second line when they would run into the one before.
  const ev = [...(c.events ?? [])].sort((p, q) => p.t - q.t);
  const lastEnd: Record<string, number> = { a: -1e9, b: -1e9 };
  const placed = ev.map((e) => {
    const x = X(e.t);
    const len = e.title.length * 6.2 + 14;
    const flip = x + len > w - 8;
    const start = flip ? x - len : x;
    const second = start < lastEnd[e.side];
    if (!second) lastEnd[e.side] = start + len;
    return { ...e, x, flip, dy: second ? 16 : 0 };
  });

  return (
    <div className="at-figures" ref={box} data-testid="figures">
      <div className="at-figures-head">
        <span className="at-figures-title">{s.measure}</span>
        <span className="at-works-sub">{s.unit} · {s.note}</span>
        <span style={{ flexBasis: '100%', height: 0 }} />
        <span className="at-threads-key"><i className="a" />{c.a.short}</span>
        <span className="at-threads-key"><i className="b" />{c.b.short}</span>
        <span className="at-threads-key"><i className="h" />Lead changes</span>
      </div>
      {w > 0 && h > 0 && (
        <svg width={w} height={h} className="at-figures-svg"
          onPointerMove={(e) => {
            const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
            const t = range[0] + ((e.clientX - r.left - left) / (w - left - right)) * (range[1] - range[0]);
            setAt(Math.round(t));
          }}
          onPointerLeave={() => setAt(null)}>
          {vTicks.map((v) => (
            <g key={v}>
              <line x1={left} x2={w - right} y1={V(v)} y2={V(v)} className="at-lineage-grid" />
              <text x={left - 10} y={V(v) + 4} textAnchor="end" className="at-lineage-tick">{v}</text>
            </g>
          ))}
          {ticks(range, 10).map((t) => (
            <text key={t} x={X(t)} y={chartB + 20} textAnchor="middle" className="at-lineage-tick">{t}</text>
          ))}
          {cross.map((t) => (
            <g key={t}>
              <line x1={X(t - 0.5)} x2={X(t - 0.5)} y1={top - 8} y2={laneB + 12} className="at-figures-cross" />
              <text x={X(t - 0.5) + 5} y={top - 12} className="at-threads-hlabel">{t}</text>
            </g>
          ))}
          <path d={line(s.a)} className="at-figures-line a" />
          <path d={line(s.b)} className="at-figures-line b" />
          {s.a.map(([t, v]) => <circle key={`a${t}`} cx={X(t)} cy={V(v)} r={2.5} className="at-threads-a" />)}
          {s.b.map(([t, v]) => <circle key={`b${t}`} cx={X(t)} cy={V(v)} r={2.5} className="at-threads-b" />)}

          <line x1={left} x2={w - right} y1={chartB + 32} y2={chartB + 32} className="at-threads-axis" />
          <text x={16} y={laneA + 4} className="at-threads-lane">{c.a.short}</text>
          <text x={16} y={laneB + 4} className="at-threads-lane">{c.b.short}</text>
          {placed.map((e) => {
            const y = e.side === 'a' ? laneA : laneB;
            return (
              <g key={`${e.side}${e.title}`}>
                <path d={`M${e.x},${y - 5}l5,5l-5,5l-5,-5z`} className={e.side === 'a' ? 'at-threads-a' : 'at-threads-b'} />
                <text x={e.flip ? e.x - 8 : e.x + 8} y={y + 4 + e.dy} textAnchor={e.flip ? 'end' : 'start'} className="at-figures-ev">{e.title}</text>
              </g>
            );
          })}

          {at !== null && am.has(at) && (
            <g pointerEvents="none">
              <line x1={X(at)} x2={X(at)} y1={top - 8} y2={chartB} className="at-figures-at" />
              <g transform={`translate(${Math.min(w - right - 170, X(at) + 10)},${top})`}>
                <rect width={160} height={58} rx={10} className="at-figures-tip" />
                <text x={12} y={20} className="at-figures-tip-y">{at}</text>
                <text x={12} y={36} className="at-figures-ev">{c.a.short}: {am.get(at)}</text>
                <text x={12} y={50} className="at-figures-ev">{c.b.short}: {bm.get(at) ?? '–'}</text>
              </g>
            </g>
          )}
        </svg>
      )}
    </div>
  );
}
