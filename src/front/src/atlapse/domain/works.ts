// The Works view: a person's works stacked in columns on the timeline's own
// scale, like a histogram of what they made each year. Each column shows its
// best known works as tiles from the baseline up; when a column is too full,
// its top tile becomes "+N", which zooms the timeline into that column so the
// works spread over more columns. Pure: no React, no DOM.
import type { Time } from '../data/contract';
import { lineageX, LINEAGE_PAD } from './lineage';

export const WORK_TILE = 46;
/** Few works get bigger tiles: the size shrinks from this to WORK_TILE until every column fits. */
export const WORK_TILE_MAX = 96;
export const WORK_GAP = 4;
const TOP = 26; // room for the year labels
const BOTTOM = 10;

export type WorkIn = { id: string; time: Time; importance: number };
export type PlacedWork = { id: string; x: number; y: number; t: number };
export type MoreTile = { x: number; y: number; n: number; zoom: [number, number] };
export type WorksLayout = { tiles: PlacedWork[]; more: MoreTile[]; rows: number; baseline: number; before: number; after: number; tile: number };

/**
 * Where a work sits in time. Most works are dated to the year only, and a
 * prolific year (Van Gogh's 1888) would pile every one of them on one point,
 * which no zoom could separate. So works dated to the same year (or span)
 * spread evenly across it, in a stable order.
 */
export function spreadTimes(items: WorkIn[]): Map<string, number> {
  const out = new Map<string, number>();
  const groups = new Map<string, WorkIn[]>();
  for (const w of items) {
    if (w.time.m) {
      out.set(w.id, w.time.y + (w.time.m - 0.5) / 12);
      continue;
    }
    const k = `${w.time.y}:${w.time.y2 ?? w.time.y}`;
    groups.set(k, [...(groups.get(k) ?? []), w]);
  }
  for (const g of groups.values()) {
    const y0 = g[0].time.y;
    const span = (g[0].time.y2 ?? y0) + 1 - y0;
    [...g].sort((a, b) => a.id.localeCompare(b.id)).forEach((w, k) => out.set(w.id, y0 + ((k + 0.5) / g.length) * span));
  }
  return out;
}

export function layoutWorks(items: WorkIn[], range: [number, number], width: number, height: number): WorksLayout {
  let l = layoutAt(items, range, width, height, WORK_TILE);
  for (let size = WORK_TILE_MAX; size > WORK_TILE; size -= 6) {
    const big = layoutAt(items, range, width, height, size);
    if (!big.more.length && big.rows >= 1) { l = big; break; }
  }
  return l;
}

function layoutAt(items: WorkIn[], range: [number, number], width: number, height: number, TILE: number): WorksLayout {
  const X = lineageX(range, width);
  const step = TILE + WORK_GAP;
  const baseline = height - BOTTOM;
  const rows = Math.max(1, Math.floor((baseline - TOP + WORK_GAP) / step));
  const at = spreadTimes(items);
  const inner = Math.max(100, width - 2 * LINEAGE_PAD);
  const perPx = (range[1] - range[0]) / inner;
  const maxCol = Math.max(0, Math.floor((inner - TILE) / step));
  const cols = new Map<number, { w: WorkIn; t: number }[]>();
  let before = 0;
  let after = 0;
  for (const w of items) {
    const t = at.get(w.id)!;
    if (t < range[0]) { before++; continue; }
    if (t > range[1]) { after++; continue; }
    const c = Math.min(maxCol, Math.max(0, Math.floor((X(t) - LINEAGE_PAD) / step)));
    cols.set(c, [...(cols.get(c) ?? []), { w, t }]);
  }
  const tiles: PlacedWork[] = [];
  const more: MoreTile[] = [];
  for (const [c, list] of cols) {
    const x = LINEAGE_PAD + c * step;
    // Best known nearest the baseline.
    const sorted = [...list].sort((a, b) => b.w.importance - a.w.importance);
    const full = sorted.length > rows;
    const shown = full ? sorted.slice(0, rows - 1) : sorted;
    shown.forEach((s, k) => tiles.push({ id: s.w.id, x, y: baseline - (k + 1) * TILE - k * WORK_GAP, t: s.t }));
    if (full) {
      // Zoom so this column's works get about as many columns as they need, centred on it.
      const t0 = Math.min(...list.map((s) => s.t));
      const t1 = Math.max(...list.map((s) => s.t));
      // Zoom so this column's works spread over about as many columns as they need, centred on it.
      const need = Math.ceil(list.length / rows) + 1;
      const width1 = (Math.max(t1 - t0, step * perPx) / (need * step)) * inner;
      const mid = (t0 + t1) / 2;
      const k = rows - 1;
      more.push({ x, y: baseline - (k + 1) * TILE - k * WORK_GAP, n: sorted.length - shown.length, zoom: [mid - width1 / 2, mid + width1 / 2] });
    }
  }
  return { tiles, more, rows, baseline, before, after, tile: TILE };
}

/** The years to zoom the timeline to for a person's works, or null when they already fill most of it. */
export function worksSpan(items: WorkIn[], range: [number, number]): [number, number] | null {
  if (items.length < 2) return null;
  const at = [...spreadTimes(items).values()];
  const lo = Math.min(...at), hi = Math.max(...at);
  const pad = Math.max(1, (hi - lo) * 0.06);
  const span: [number, number] = [Math.floor(lo - pad), Math.ceil(hi + pad)];
  return span[1] - span[0] < (range[1] - range[0]) * 0.9 ? span : null;
}

/** Every work in view, padded: where the edge hints zoom back out to. */
export function allWorksSpan(items: WorkIn[]): [number, number] | null {
  if (!items.length) return null;
  const at = [...spreadTimes(items).values()];
  const lo = Math.min(...at), hi = Math.max(...at);
  const pad = Math.max(1, (hi - lo) * 0.06);
  return [Math.floor(lo - pad), Math.ceil(hi + pad)];
}
