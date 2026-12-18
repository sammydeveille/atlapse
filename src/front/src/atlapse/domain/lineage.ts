// Layout of the lineage drawn when the timeline is expanded: ideas placed at
// their start year on the timeline's own scale, packed into lanes, with the
// links between them routed as straight lines, elbows or S-curves. Pure, so
// it is tested without a browser.

export type LineageInputNode = { id: string; title: string; t: number; out: boolean };
export type LineageInputLink = { id: string; from: string; to: string; kind: 'grew' | 'drew' };

export type PlacedNode = LineageInputNode & { x0: number; x1: number; cx: number; y: number; lane: number };
export type RoutedLink = LineageInputLink & { d: string; mid: [number, number] };

export type LineageLayout = {
  nodes: PlacedNode[];
  links: RoutedLink[];
  /** The line between the topic's ideas and the ideas from other topics, if any. */
  bandY: number | null;
  /** The height drawn: the height asked for, or more when the lanes need it (the graph then scrolls). */
  height: number;
};

/** Same inset as the timeline engine, so the columns line up with its axis. */
export const LINEAGE_PAD = 24;
export const NODE_H = 28;
const HALF = NODE_H / 2;
const TOP = 30; // room for the decade labels
const GAP = 12;
const MIN_STEP = NODE_H + 6; // lanes never overlap

/** The timeline's scale: a year to an x position inside the padded width. */
export function lineageX(range: [number, number], width: number): (t: number) => number {
  const inner = Math.max(100, width - 2 * LINEAGE_PAD);
  return (t) => LINEAGE_PAD + ((t - range[0]) / (range[1] - range[0] || 1)) * inner;
}

/** The inverse of lineageX: the year under `x` pixels. */
export function lineageT(range: [number, number], width: number): (x: number) => number {
  const inner = Math.max(100, width - 2 * LINEAGE_PAD);
  return (x) => range[0] + ((x - LINEAGE_PAD) / inner) * (range[1] - range[0]);
}

/** Width of a node's pill: the type ring, the label and, for another topic, the ↗. */
export function nodeWidth(title: string, out: boolean): number {
  return Math.round(title.length * 7.4 + 42 + (out ? 22 : 0));
}

/** Lane 0 in the middle of the band, then one above, one below, and so on. */
function laneOrder(n: number): number[] {
  const order: number[] = [];
  for (let i = 0; i < n; i++) order.push(i);
  const pos = new Array<number>(n);
  const mid = Math.floor((n - 1) / 2);
  order.forEach((lane, i) => {
    const step = Math.ceil(i / 2);
    pos[lane] = i === 0 ? mid : i % 2 === 1 ? mid - step : mid + step;
  });
  const min = Math.min(...pos);
  return pos.map((p) => p - min);
}

function pack(nodes: (LineageInputNode & { x0: number; x1: number })[]): number[] {
  const ends: number[] = [];
  return nodes.map((n) => {
    let lane = ends.findIndex((end) => n.x0 >= end + GAP);
    if (lane === -1) { lane = ends.length; ends.push(n.x1); }
    else ends[lane] = n.x1;
    return lane;
  });
}

const r1 = (n: number) => Math.round(n * 10) / 10;

function route(a: PlacedNode, b: PlacedNode): { d: string; mid: [number, number] } {
  if (Math.abs(a.y - b.y) < 1 && b.x0 > a.x1) {
    return { d: `M${r1(a.x1)} ${r1(a.y)}L${r1(b.x0)} ${r1(b.y)}`, mid: [(a.x1 + b.x0) / 2, a.y] };
  }
  const down = b.y > a.y;
  const sy = a.y + (down ? HALF : -HALF);
  if (b.x0 > a.cx + 16) {
    const r = Math.min(10, Math.abs(b.y - sy) / 2, (b.x0 - a.cx) / 2);
    const cornerY = b.y + (down ? -r : r);
    return {
      d: `M${r1(a.cx)} ${r1(sy)}L${r1(a.cx)} ${r1(cornerY)}Q${r1(a.cx)} ${r1(b.y)} ${r1(a.cx + r)} ${r1(b.y)}L${r1(b.x0)} ${r1(b.y)}`,
      mid: [a.cx, (sy + b.y) / 2],
    };
  }
  const ty = b.y + (down ? -HALF : HALF);
  const my = (sy + ty) / 2;
  return { d: `M${r1(a.cx)} ${r1(sy)}C${r1(a.cx)} ${r1(my)} ${r1(b.cx)} ${r1(my)} ${r1(b.cx)} ${r1(ty)}`, mid: [(a.cx + b.cx) / 2, my] };
}

export function layoutLineage(
  input: { nodes: LineageInputNode[]; links: LineageInputLink[] },
  range: [number, number],
  width: number,
  height: number,
): LineageLayout {
  const X = lineageX(range, width);
  const sized = input.nodes
    .filter((n) => n.t >= range[0] && n.t <= range[1])
    .map((n) => {
      const w = nodeWidth(n.title, n.out);
      const x0 = Math.min(X(n.t), width - LINEAGE_PAD / 2 - w);
      return { ...n, x0, x1: x0 + w };
    })
    .sort((a, b) => a.x0 - b.x0);

  const inside = sized.filter((n) => !n.out);
  const outside = sized.filter((n) => n.out);
  const inLanes = pack(inside);
  const outLanes = pack(outside);
  const nIn = Math.max(1, ...inLanes.map((l) => l + 1));
  const nOut = outside.length ? Math.max(...outLanes.map((l) => l + 1)) : 0;

  // Each band gets room for its lanes; spare height goes 78 % to the topic's ideas.
  const inNeed = (nIn - 1) * MIN_STEP + (nOut ? NODE_H + 8 : HALF);
  const outNeed = nOut ? (nOut - 1) * MIN_STEP + HALF + 6 : 0;
  height = Math.max(height, Math.ceil(TOP + inNeed + outNeed + HALF + 6));
  const bottom = height - HALF - 6;
  const spare = bottom - TOP - inNeed - outNeed;
  const bandY = nOut ? TOP + inNeed + spare * 0.78 : null;
  const inRegion: [number, number] = [TOP + HALF, bandY !== null ? bandY - HALF - 8 : bottom];
  const outRegion: [number, number] = bandY !== null ? [bandY + HALF + 6, bottom] : [0, 0];
  const laneY = (region: [number, number], n: number, lane: number, order: number[]) => {
    const span = region[1] - region[0];
    const step = n > 1 ? Math.min(78, span / (n - 1)) : 0;
    const used = step * (n - 1);
    return region[0] + (span - used) / 2 + order[lane] * step;
  };
  const inOrder = laneOrder(nIn);
  const outOrder = laneOrder(nOut || 1);

  const placed = new Map<string, PlacedNode>();
  inside.forEach((n, i) => placed.set(n.id, { ...n, cx: (n.x0 + n.x1) / 2, lane: inLanes[i], y: laneY(inRegion, nIn, inLanes[i], inOrder) }));
  outside.forEach((n, i) => placed.set(n.id, { ...n, cx: (n.x0 + n.x1) / 2, lane: outLanes[i], y: laneY(outRegion, nOut, outLanes[i], outOrder) }));

  const links: RoutedLink[] = [];
  for (const l of input.links) {
    const a = placed.get(l.from), b = placed.get(l.to);
    if (!a || !b) continue;
    links.push({ ...l, ...route(a, b) });
  }
  return { nodes: [...placed.values()], links, bandY, height };
}

/** A person's path through the ideas they took part in, in time order, through the nodes' centres. */
export function threadPath(nodes: PlacedNode[]): string {
  const pts = [...nodes].sort((a, b) => a.t - b.t);
  return pts.map((n, i) => {
    if (i === 0) return `M${r1(n.cx)} ${r1(n.y)}`;
    const p = pts[i - 1], mx = (p.cx + n.cx) / 2;
    return `C${r1(mx)} ${r1(p.y)} ${r1(mx)} ${r1(n.y)} ${r1(n.cx)} ${r1(n.y)}`;
  }).join('');
}
