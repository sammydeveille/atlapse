// The timeline: always on, every entry in view as a mark in its type's shape.
// Drag to brush a range; past about 40 marks, close marks merge into counted
// regions that zoom in on click (frontend-architecture.md §6.2).
import type { EntryType } from '../data/contract';
import { formatRange, formatYear, ticks } from '../domain/time';
import { CLAY, CLAY_TEXT, TYPE_COLOR, accentA } from '../tokens';

export type TimelineMark = { id: string; type: EntryType; t: number; title: string; faded?: boolean };

export type TimelineScene = {
  range: [number, number];
  marks: TimelineMark[];
  light: TimelineMark[];
  brush?: [number, number] | null;
  ring?: number;
  span?: [number, number];
  hinge?: { year: number; label: string };
  dark: boolean;
};

export type TimelineEvents = {
  brush: { range: [number, number] | null };
  click: { id: string };
  regionClick: { range: [number, number] };
  /** `x`, `y`: the mark's centre in the viewport, for a hover card. */
  hover: { id: string | null; x?: number; y?: number };
};

const PAD = 24;
const AXIS_Y = 50;
const MERGE_OVER = 40;
const LANES = [14, 27, 40];

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function markHtml(m: TimelineMark, x: number, y: number, light: boolean): string {
  const c = TYPE_COLOR[m.type];
  const op = light ? 0.4 : m.faded ? 0.3 : 1;
  const b = `position:absolute;left:${x}px;top:${y}px;opacity:${op};cursor:pointer;`;
  let s: string;
  if (m.type === 'person') s = `${b}width:12px;height:12px;border-radius:999px;background:${c};border:1.5px solid var(--at-halo);transform:translate(-50%,-50%)`;
  else if (m.type === 'event') s = `${b}width:9px;height:9px;background:${c};border:1.5px solid var(--at-halo);transform:translate(-50%,-50%) rotate(45deg)`;
  else if (m.type === 'work') s = `${b}width:10px;height:10px;box-sizing:border-box;background:${c};border:2px solid var(--at-halo);outline:1px solid ${c};transform:translate(-50%,-50%)`;
  else if (m.type === 'place') s = `${b}width:10px;height:10px;background:${c};border-radius:50% 50% 50% 0;transform:translate(-50%,-50%) rotate(-45deg)`;
  else s = `${b}width:11px;height:11px;box-sizing:border-box;border-radius:999px;border:2px dashed ${c};background:var(--at-paper);transform:translate(-50%,-50%)`;
  return `<span data-id="${esc(m.id)}" title="${esc(m.title)}" style="${s}"></span>`;
}

export class TimelineEngine {
  private el: HTMLElement | null = null;
  private layer: HTMLDivElement | null = null;
  private scene: TimelineScene | null = null;
  private drag: { x0: number; x1: number } | null = null;
  private subs = new Map<keyof TimelineEvents, Set<(p: unknown) => void>>();

  on<K extends keyof TimelineEvents>(e: K, cb: (p: TimelineEvents[K]) => void) {
    const set = this.subs.get(e) ?? new Set();
    this.subs.set(e, set);
    set.add(cb as (p: unknown) => void);
    return () => set.delete(cb as (p: unknown) => void);
  }
  private emit<K extends keyof TimelineEvents>(e: K, p: TimelineEvents[K]) {
    this.subs.get(e)?.forEach((cb) => cb(p));
  }

  mount(el: HTMLElement) {
    this.el = el;
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.style.userSelect = 'none';
    el.style.cursor = 'col-resize';
    el.setAttribute('role', 'slider');
    el.setAttribute('aria-label', 'Timeline: drag across it to filter by date');
    const layer = document.createElement('div');
    layer.style.cssText = 'position:absolute;inset:0';
    el.appendChild(layer);
    this.layer = layer;
    el.addEventListener('pointerdown', this.onDown);
    el.addEventListener('pointermove', this.onHover);
    el.addEventListener('pointerleave', () => this.emit('hover', { id: null }));
    el.addEventListener('click', this.onClick);
    this.render();
  }

  private width() {
    return Math.max(100, (this.el?.clientWidth ?? 800) - 2 * PAD);
  }
  private X = (t: number) => {
    const r = this.scene!.range;
    return PAD + ((t - r[0]) / (r[1] - r[0] || 1)) * this.width();
  };
  private T = (x: number) => {
    const r = this.scene!.range;
    return r[0] + ((x - PAD) / this.width()) * (r[1] - r[0]);
  };

  private onDown = (e: PointerEvent) => {
    if (!this.scene || (e.target as Element).closest('[data-id],[data-region],button')) return;
    const r = this.el!.getBoundingClientRect();
    const x = e.clientX - r.left;
    this.drag = { x0: x, x1: x };
    this.el!.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      if (!this.drag) return;
      this.drag.x1 = Math.max(PAD, Math.min(PAD + this.width(), ev.clientX - r.left));
      this.render();
    };
    const up = () => {
      this.el!.removeEventListener('pointermove', move);
      this.el!.removeEventListener('pointerup', up);
      const d = this.drag;
      this.drag = null;
      if (d && Math.abs(d.x1 - d.x0) > 6) {
        const a = this.T(Math.min(d.x0, d.x1)), b = this.T(Math.max(d.x0, d.x1));
        this.emit('brush', { range: [Math.floor(a), Math.ceil(b)] });
      }
      this.render();
    };
    this.el!.addEventListener('pointermove', move);
    this.el!.addEventListener('pointerup', up);
  };

  private onHover = (e: PointerEvent) => {
    const t = (e.target as Element).closest('[data-id]');
    const r = t?.getBoundingClientRect();
    this.emit('hover', r ? { id: t!.getAttribute('data-id'), x: r.left + r.width / 2, y: r.top } : { id: null });
  };

  private onClick = (e: MouseEvent) => {
    const t = e.target as Element;
    const mark = t.closest('[data-id]');
    if (mark) return this.emit('click', { id: mark.getAttribute('data-id')! });
    const reg = t.closest('[data-region]');
    if (reg) {
      const [a, b] = reg.getAttribute('data-region')!.split(',').map(Number);
      return this.emit('regionClick', { range: [a, b] });
    }
    if (t.closest('[data-clear]')) this.emit('brush', { range: null });
  };

  setScene(s: TimelineScene) {
    this.scene = s;
    this.render();
  }

  resize() {
    this.render();
  }

  private render() {
    const s = this.scene, layer = this.layer;
    if (!s || !layer) return;
    const out: string[] = [];
    const muted = 'var(--at-muted)';
    out.push(`<div style="position:absolute;left:${PAD}px;right:${PAD}px;top:${AXIS_Y}px;height:1px;background:var(--at-line)"></div>`);
    for (const t of ticks(s.range, Math.max(3, Math.floor(this.width() / 90)))) {
      const x = this.X(t);
      out.push(`<span style="position:absolute;left:${x}px;top:${AXIS_Y - 3}px;width:1px;height:7px;background:var(--at-line)"></span><span style="position:absolute;left:${x}px;top:${AXIS_Y + 5}px;transform:translateX(-50%);font-size:11px;color:${muted};white-space:nowrap;pointer-events:none">${formatYear(t)}</span>`);
    }
    if (s.span) {
      const a = this.X(s.span[0]), b = this.X(s.span[1]);
      out.push(`<span style="position:absolute;left:${a}px;width:${Math.max(2, b - a)}px;top:${AXIS_Y - 5}px;height:4px;border-radius:2px;background:${CLAY}"></span>`);
    }
    const inView = s.marks.filter((m) => m.t >= s.range[0] && m.t <= s.range[1]);
    if (inView.length > MERGE_OVER) {
      // Merge close marks into counted regions.
      const bucketPx = 34;
      const buckets = new Map<number, TimelineMark[]>();
      for (const m of inView) {
        const k = Math.floor((this.X(m.t) - PAD) / bucketPx);
        buckets.set(k, [...(buckets.get(k) ?? []), m]);
      }
      for (const [k, list] of buckets) {
        const x0 = PAD + k * bucketPx;
        if (list.length < 3) list.forEach((m, i) => out.push(markHtml(m, this.X(m.t), LANES[i % 3], false)));
        else {
          const a = this.T(x0), b = this.T(x0 + bucketPx);
          out.push(`<span data-region="${a},${b}" title="${list.length} entries · ${formatRange([a, b])}. Click to zoom into this range" style="position:absolute;left:${x0 + 1}px;width:${bucketPx - 2}px;top:9px;height:34px;box-sizing:border-box;border-radius:9px;background:rgba(var(--at-ink-rgb),0.08);border:1px solid rgba(var(--at-ink-rgb),0.2);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;color:var(--at-ink2);cursor:zoom-in">${list.length}</span>`);
        }
      }
    } else {
      let lastX = -99, lane = 0;
      for (const m of [...inView].sort((a, b) => a.t - b.t)) {
        const x = this.X(m.t);
        lane = x - lastX < 10 ? (lane + 1) % 3 : 0;
        lastX = x;
        out.push(markHtml(m, x, LANES[lane], false));
      }
    }
    let lastLight = -99, lightLane = 0;
    for (const m of s.light.filter((m) => m.t >= s.range[0] && m.t <= s.range[1]).sort((a, b) => a.t - b.t)) {
      const x = this.X(m.t);
      lightLane = x - lastLight < 10 ? (lightLane + 1) % 3 : 0;
      lastLight = x;
      out.push(markHtml(m, x, LANES[lightLane], true));
    }
    if (s.ring !== undefined && s.ring >= s.range[0] && s.ring <= s.range[1]) {
      out.push(`<span style="position:absolute;left:${this.X(s.ring)}px;top:27px;width:24px;height:24px;transform:translate(-50%,-50%);border-radius:999px;border:3px solid ${CLAY};box-sizing:border-box;background:${accentA(0.12)};pointer-events:none"></span>`);
    }
    if (s.hinge) {
      const x = this.X(s.hinge.year);
      out.push(`<span style="position:absolute;left:${x}px;top:27px;width:30px;height:30px;transform:translate(-50%,-50%);border-radius:999px;border:3px solid ${CLAY};box-sizing:border-box;box-shadow:0 0 0 5px ${accentA(0.16)};pointer-events:none"></span><span style="position:absolute;left:${x - 22}px;top:17px;height:20px;padding:0 8px;border-radius:999px;background:var(--at-card);color:${CLAY_TEXT};font-size:11px;font-weight:600;line-height:20px;white-space:nowrap;transform:translateX(-100%);pointer-events:none">${esc(s.hinge.label)}</span>`);
    }
    const br = this.drag ? [this.T(Math.min(this.drag.x0, this.drag.x1)), this.T(Math.max(this.drag.x0, this.drag.x1))] : s.brush;
    if (br) {
      const a = this.X(br[0]), b = this.X(br[1]);
      out.push(`<div style="position:absolute;left:${a}px;width:${Math.max(2, b - a)}px;top:0;height:${AXIS_Y}px;background:rgba(var(--at-ink-rgb),0.07);border-left:2px solid var(--at-ink);border-right:2px solid var(--at-ink);box-sizing:border-box;pointer-events:none"></div>`);
      if (!this.drag && s.brush) {
        out.push(`<button data-clear="1" aria-label="Clear the date range" style="position:absolute;left:${Math.min(b + 6, PAD + this.width() - 90)}px;top:4px;display:flex;align-items:center;gap:6px;height:24px;padding:0 8px 0 10px;border:none;border-radius:999px;background:var(--at-ink);color:var(--at-paper);font:600 11px Inter,system-ui,sans-serif;cursor:pointer">${formatRange(s.brush)}<svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`);
      }
    }
    layer.innerHTML = out.join('');
    this.el!.setAttribute('aria-valuetext', s.brush ? formatRange(s.brush) : formatRange(s.range));
  }

  destroy() {
    this.el?.removeEventListener('pointerdown', this.onDown);
    this.el?.removeEventListener('pointermove', this.onHover);
    this.el?.removeEventListener('click', this.onClick);
    this.layer?.remove();
  }
}
