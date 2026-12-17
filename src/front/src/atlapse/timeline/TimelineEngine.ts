// The timeline: always on, every entry in view as a mark in its type's shape.
// The years it shows are the bracket (ui-spec.md, "Timeline"): drag across it
// to zoom into a bracket, zoom with − / + or the wheel, move through time with
// ‹ ›, the overview strip, a sideways swipe or the arrow keys, and Reset to
// go back to the whole topic. Past about 40 marks, close marks merge into
// counted regions that zoom in on click (frontend-architecture.md §6.2).
import type { EntryType } from '../data/contract';
import { formatRange, formatYear, ticks } from '../domain/time';
import { CLAY, CLAY_TEXT, TYPE_COLOR, accentA } from '../tokens';

export type TimelineMark = { id: string; type: EntryType; t: number; title: string; faded?: boolean };

export type TimelineScene = {
  /** The years shown: the bracket, or the whole topic. */
  range: [number, number];
  /** The whole topic's years: what Reset goes back to, and what the overview strip draws. Defaults to `range`. */
  full?: [number, number];
  /** What the view shows with no bracket: where Reset goes, and when it is hidden. Defaults to `full`. */
  home?: [number, number];
  /** A time filter is set: Reset clears it, so it stays offered even when the years shown match `home`. */
  filtered?: boolean;
  marks: TimelineMark[];
  light: TimelineMark[];
  ring?: number;
  span?: [number, number];
  hinge?: { year: number; label: string };
  dark: boolean;
};

export type TimelineEvents = {
  /** A new bracket (continuous years), or null for all years. */
  bracket: { range: [number, number] | null };
  click: { id: string };
  /** `x`, `y`: the mark's centre in the viewport, for a hover card. */
  hover: { id: string | null; x?: number; y?: number };
};

const PAD = 24;
/** Room on the right for the zoom controls. */
const RIGHT = 112;
const AXIS_Y = 50;
const OVERVIEW_Y = 74;
const MERGE_OVER = 40;
const LANES = [14, 27, 40];
/** The smallest bracket, in years. */
const MIN_SPAN = 1;
/** How long a wheel or swipe waits before the map and panel follow. */
const SETTLE_MS = 280;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const ICON = {
  minus: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  plus: '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  all: '<svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  left: '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  right: '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
};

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

/** Keeps a bracket inside `full` and at least MIN_SPAN wide; null when it covers it all. */
export function clampBracket(r: [number, number], full: [number, number]): [number, number] | null {
  const fullSpan = full[1] - full[0];
  const span = Math.max(Math.min(MIN_SPAN, fullSpan), Math.min(fullSpan, r[1] - r[0]));
  if (span >= fullSpan - 1e-6) return null;
  const a = Math.min(Math.max(r[0], full[0]), full[1] - span);
  return [a, a + span];
}

/** The bracket after zooming by `f` (under 1 zooms in) around year `at`. */
export function zoomBracket(r: [number, number], f: number, at: number, full: [number, number]): [number, number] | null {
  return clampBracket([at - (at - r[0]) * f, at + (r[1] - at) * f], full);
}

type Gesture =
  | { kind: 'select'; x0: number; x1: number }
  | { kind: 'overview'; mode: 'move' | 'l' | 'r'; t0: number; from: [number, number] };

export class TimelineEngine {
  private el: HTMLElement | null = null;
  private layer: HTMLDivElement | null = null;
  private scene: TimelineScene | null = null;
  /** The bracket while the reader is moving it, before the map and panel follow. */
  private live: [number, number] | null = null;
  private settle: ReturnType<typeof setTimeout> | null = null;
  private gesture: Gesture | null = null;
  private suppressClick = false;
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
    el.style.touchAction = 'none';
    el.tabIndex = 0;
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'Timeline. Drag across it to zoom in. Arrow keys move through time, plus and minus zoom, Escape resets to all years.');
    const layer = document.createElement('div');
    layer.style.cssText = 'position:absolute;inset:0';
    el.appendChild(layer);
    this.layer = layer;
    el.addEventListener('pointerdown', this.onDown);
    el.addEventListener('pointermove', this.onHover);
    el.addEventListener('pointerleave', this.onLeave);
    el.addEventListener('click', this.onClick);
    el.addEventListener('wheel', this.onWheel, { passive: false });
    el.addEventListener('keydown', this.onKey);
    this.render();
  }

  // ---- geometry

  private width() {
    return Math.max(100, (this.el?.clientWidth ?? 800) - PAD - RIGHT);
  }
  private full(): [number, number] {
    return this.scene!.full ?? this.scene!.range;
  }
  private home(): [number, number] {
    return this.scene!.home ?? this.full();
  }
  /** True when the timeline already shows every year with no time filter, so Reset has nothing to do. */
  private atHome() {
    const h = this.home(), r = this.range();
    if (this.scene!.filtered && !this.live) return false;
    return Math.abs(r[0] - h[0]) < 1e-6 && Math.abs(r[1] - h[1]) < 1e-6;
  }
  private range(): [number, number] {
    return this.live ?? this.scene!.range;
  }
  private zoomed() {
    const f = this.full(), r = this.range();
    return r[1] - r[0] < f[1] - f[0] - 1e-6;
  }
  private X = (t: number) => {
    const r = this.range();
    return PAD + ((t - r[0]) / (r[1] - r[0] || 1)) * this.width();
  };
  private T = (x: number) => {
    const r = this.range();
    return r[0] + ((x - PAD) / this.width()) * (r[1] - r[0]);
  };
  private OX = (t: number) => {
    const f = this.full();
    return PAD + ((t - f[0]) / (f[1] - f[0] || 1)) * this.width();
  };
  private OT = (x: number) => {
    const f = this.full();
    return f[0] + ((x - PAD) / this.width()) * (f[1] - f[0]);
  };
  private localX(e: { clientX: number }) {
    return e.clientX - this.el!.getBoundingClientRect().left;
  }

  // ---- moving the bracket

  /** Shows `r` at once, and lets the map and panel follow after `delay` ms. */
  private moveTo(r: [number, number] | null, delay = 0) {
    if (!this.scene) return;
    const full = this.full(), home = this.home();
    // Zoomed all the way out is the whole span, which is only "no bracket" when that is also the default.
    const homeIsFull = Math.abs(home[0] - full[0]) < 1e-6 && Math.abs(home[1] - full[1]) < 1e-6;
    const next = r ? clampBracket(r, full) ?? (homeIsFull ? null : full) : null;
    this.live = next ?? home;
    this.render();
    if (this.settle) clearTimeout(this.settle);
    const send = () => {
      this.settle = null;
      this.emit('bracket', { range: next });
    };
    if (delay) this.settle = setTimeout(send, delay);
    else send();
  }
  private zoomBy(f: number, at?: number, delay = 0) {
    const r = this.range();
    this.moveTo(zoomBracket(r, f, at ?? (r[0] + r[1]) / 2, this.full()), delay);
  }
  private panBy(dt: number, delay = 0) {
    if (!this.zoomed()) return;
    const r = this.range();
    this.moveTo([r[0] + dt, r[1] + dt], delay);
  }

  // ---- input

  private onDown = (e: PointerEvent) => {
    if (!this.scene || e.button !== 0) return;
    const t = e.target as Element;
    if (t.closest('[data-id],[data-region],button')) return;
    const x = this.localX(e);
    if (t.closest('[data-overview]')) {
      const ot = this.OT(x), r = this.range();
      const px = (this.full()[1] - this.full()[0]) / this.width();
      let mode: 'move' | 'l' | 'r' = 'move';
      let from = r;
      if (Math.abs(ot - r[0]) < 6 * px) mode = 'l';
      else if (Math.abs(ot - r[1]) < 6 * px) mode = 'r';
      else if (ot < r[0] || ot > r[1]) {
        // A click beside the window moves the window there.
        const half = (r[1] - r[0]) / 2;
        from = clampBracket([ot - half, ot + half], this.full()) ?? r;
        this.live = from;
      }
      this.gesture = { kind: 'overview', mode, t0: ot, from };
    } else {
      if (e.clientY - this.el!.getBoundingClientRect().top > AXIS_Y + 20) return;
      this.gesture = { kind: 'select', x0: x, x1: x };
    }
    this.el!.setPointerCapture(e.pointerId);
    this.el!.addEventListener('pointermove', this.onMove);
    this.el!.addEventListener('pointerup', this.onUp);
    this.el!.addEventListener('pointercancel', this.onUp);
    this.render();
  };

  private onMove = (e: PointerEvent) => {
    const g = this.gesture;
    if (!g) return;
    const x = this.localX(e);
    if (g.kind === 'select') {
      g.x1 = Math.max(PAD, Math.min(PAD + this.width(), x));
      this.render();
      return;
    }
    const d = this.OT(x) - g.t0;
    const [a, b] = g.from;
    let r: [number, number];
    if (g.mode === 'move') r = [a + d, b + d];
    else if (g.mode === 'l') r = [Math.min(a + d, b - MIN_SPAN), b];
    else r = [a, Math.max(b + d, a + MIN_SPAN)];
    this.live = clampBracket(r, this.full()) ?? this.full();
    this.render();
  };

  /** A drag ends in a click on whatever is under the pointer: ignore that one click, and only that one. */
  private swallowClick() {
    this.suppressClick = true;
    setTimeout(() => { this.suppressClick = false; }, 0);
  }

  private onUp = () => {
    this.el!.removeEventListener('pointermove', this.onMove);
    this.el!.removeEventListener('pointerup', this.onUp);
    this.el!.removeEventListener('pointercancel', this.onUp);
    const g = this.gesture;
    this.gesture = null;
    if (!g) return;
    if (g.kind === 'select') {
      if (Math.abs(g.x1 - g.x0) > 6) {
        // Released: zoom straight into the bracket.
        this.swallowClick();
        this.moveTo([this.T(Math.min(g.x0, g.x1)), this.T(Math.max(g.x0, g.x1))]);
      } else this.render();
      return;
    }
    this.swallowClick();
    this.moveTo(this.range());
  };

  private onWheel = (e: WheelEvent) => {
    if (!this.scene) return;
    e.preventDefault();
    const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
    const r = this.range();
    if (sideways && !e.ctrlKey) {
      const d = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      this.panBy((d / this.width()) * (r[1] - r[0]), SETTLE_MS);
    } else {
      const x = Math.max(PAD, Math.min(PAD + this.width(), this.localX(e)));
      this.zoomBy(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0025)), this.T(x), SETTLE_MS);
    }
  };

  private onKey = (e: KeyboardEvent) => {
    if (!this.scene || e.altKey || e.metaKey || e.ctrlKey) return;
    const r = this.range(), span = r[1] - r[0];
    if (e.key === 'ArrowLeft') this.panBy(-span / 4, SETTLE_MS);
    else if (e.key === 'ArrowRight') this.panBy(span / 4, SETTLE_MS);
    else if (e.key === '+' || e.key === '=') this.zoomBy(0.5);
    else if (e.key === '-' || e.key === '_') this.zoomBy(2);
    else if (e.key === 'Escape' || e.key === '0') {
      if (this.atHome()) return;
      this.moveTo(null);
    } else return;
    e.preventDefault();
  };

  private onHover = (e: PointerEvent) => {
    if (this.gesture) return;
    const t = (e.target as Element).closest('[data-id]');
    const r = t?.getBoundingClientRect();
    this.emit('hover', r ? { id: t!.getAttribute('data-id'), x: r.left + r.width / 2, y: r.top } : { id: null });
  };
  private onLeave = () => this.emit('hover', { id: null });

  private onClick = (e: MouseEvent) => {
    if (this.suppressClick) {
      this.suppressClick = false;
      return;
    }
    const t = e.target as Element;
    const mark = t.closest('[data-id]');
    if (mark) return this.emit('click', { id: mark.getAttribute('data-id')! });
    const reg = t.closest('[data-region]');
    if (reg) {
      const [a, b] = reg.getAttribute('data-region')!.split(',').map(Number);
      return this.moveTo([a, b]);
    }
    const act = t.closest('[data-act]')?.getAttribute('data-act');
    if (!act || !this.scene) return;
    const span = this.range()[1] - this.range()[0];
    if (act === 'in') this.zoomBy(0.5);
    else if (act === 'out') this.zoomBy(2);
    else if (act === 'all') this.moveTo(null);
    else if (act === 'left') this.panBy(-span / 2);
    else if (act === 'right') this.panBy(span / 2);
  };

  setScene(s: TimelineScene) {
    this.scene = s;
    // The map and panel have caught up: draw what they show, unless the reader is still moving.
    if (!this.settle && !this.gesture) this.live = null;
    this.render();
  }

  resize() {
    this.render();
  }

  // ---- drawing

  private render() {
    const s = this.scene, layer = this.layer;
    if (!s || !layer) return;
    const [a, b] = this.range();
    const full = this.full();
    const zoomed = this.zoomed();
    const out: string[] = [];
    const muted = 'var(--at-muted)';
    const right = PAD + this.width();
    out.push(`<div style="position:absolute;left:${PAD}px;width:${this.width()}px;top:${AXIS_Y}px;height:1px;background:var(--at-line)"></div>`);
    for (const t of ticks([a, b], Math.max(3, Math.floor(this.width() / 90)))) {
      const x = this.X(t);
      out.push(`<span style="position:absolute;left:${x}px;top:${AXIS_Y - 3}px;width:1px;height:7px;background:var(--at-line)"></span><span style="position:absolute;left:${x}px;top:${AXIS_Y + 5}px;transform:translateX(-50%);font-size:11px;color:${muted};white-space:nowrap;pointer-events:none">${formatYear(t)}</span>`);
    }
    if (s.span && s.span[1] >= a && s.span[0] <= b) {
      const x0 = Math.max(PAD, this.X(s.span[0])), x1 = Math.min(right, this.X(s.span[1]));
      out.push(`<span style="position:absolute;left:${x0}px;width:${Math.max(2, x1 - x0)}px;top:${AXIS_Y - 5}px;height:4px;border-radius:2px;background:${CLAY}"></span>`);
    }
    const inView = s.marks.filter((m) => m.t >= a && m.t <= b);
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
          const ra = this.T(x0), rb = this.T(x0 + bucketPx);
          out.push(`<span data-region="${ra},${rb}" title="${list.length} entries · ${formatRange([ra, rb])}. Click to zoom into this range" style="position:absolute;left:${x0 + 1}px;width:${bucketPx - 2}px;top:9px;height:34px;box-sizing:border-box;border-radius:9px;background:rgba(var(--at-ink-rgb),0.08);border:1px solid rgba(var(--at-ink-rgb),0.2);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:600;color:var(--at-ink2);cursor:zoom-in">${list.length}</span>`);
        }
      }
    } else {
      let lastX = -99, lane = 0;
      for (const m of [...inView].sort((p, q) => p.t - q.t)) {
        const x = this.X(m.t);
        lane = x - lastX < 10 ? (lane + 1) % 3 : 0;
        lastX = x;
        out.push(markHtml(m, x, LANES[lane], false));
      }
    }
    let lastLight = -99, lightLane = 0;
    for (const m of s.light.filter((m) => m.t >= a && m.t <= b).sort((p, q) => p.t - q.t)) {
      const x = this.X(m.t);
      lightLane = x - lastLight < 10 ? (lightLane + 1) % 3 : 0;
      lastLight = x;
      out.push(markHtml(m, x, LANES[lightLane], true));
    }
    if (s.ring !== undefined && s.ring >= a && s.ring <= b) {
      out.push(`<span style="position:absolute;left:${this.X(s.ring)}px;top:27px;width:24px;height:24px;transform:translate(-50%,-50%);border-radius:999px;border:3px solid ${CLAY};box-sizing:border-box;background:${accentA(0.12)};pointer-events:none"></span>`);
    }
    if (s.hinge && s.hinge.year >= a && s.hinge.year <= b) {
      const x = this.X(s.hinge.year);
      out.push(`<span style="position:absolute;left:${x}px;top:27px;width:30px;height:30px;transform:translate(-50%,-50%);border-radius:999px;border:3px solid ${CLAY};box-sizing:border-box;box-shadow:0 0 0 5px ${accentA(0.16)};pointer-events:none"></span><span style="position:absolute;left:${x - 22}px;top:17px;height:20px;padding:0 8px;border-radius:999px;background:var(--at-card);color:${CLAY_TEXT};font-size:11px;font-weight:600;line-height:20px;white-space:nowrap;transform:translateX(-100%);pointer-events:none">${esc(s.hinge.label)}</span>`);
    }

    // The bracket being drawn, with its years and count, before release.
    const g = this.gesture;
    if (g?.kind === 'select' && Math.abs(g.x1 - g.x0) > 2) {
      const x0 = Math.min(g.x0, g.x1), x1 = Math.max(g.x0, g.x1);
      const ta = this.T(x0), tb = this.T(x1);
      const n = s.marks.filter((m) => m.t >= ta && m.t <= tb).length;
      out.push(`<div style="position:absolute;left:${x0}px;width:${x1 - x0}px;top:0;height:${AXIS_Y}px;background:rgba(var(--at-ink-rgb),0.08);border-left:2px solid var(--at-ink);border-right:2px solid var(--at-ink);box-sizing:border-box;pointer-events:none"></div>`);
      out.push(`<div class="at-tl-sel" style="left:${(x0 + x1) / 2}px"><b>${formatRange([ta, tb])}</b><span>${n} ${n === 1 ? 'entry' : 'entries'}</span><span>Release to zoom in</span></div>`);
    }

    // Ends: ‹ › move half a bracket, with how many entries lie beyond.
    if (zoomed) {
      const before = s.marks.filter((m) => m.t < a).length, after = s.marks.filter((m) => m.t > b).length;
      if (a > full[0] + 1e-6) out.push(`<button type="button" class="at-tl-edge" data-act="left" style="left:2px" aria-label="Earlier${before ? `: ${before} more before ${formatYear(a)}` : ''}" title="Earlier${before ? `: ${before} more` : ''}">${ICON.left}<span>${before || ''}</span></button>`);
      if (b < full[1] - 1e-6) out.push(`<button type="button" class="at-tl-edge" data-act="right" style="left:${right + 2}px" aria-label="Later${after ? `: ${after} more after ${formatYear(b)}` : ''}" title="Later${after ? `: ${after} more` : ''}">${ICON.right}<span>${after || ''}</span></button>`);
    }

    // Zoom controls, and the way back to all years.
    const minSpan = Math.min(MIN_SPAN, full[1] - full[0]);
    const canIn = b - a > minSpan + 1e-6;
    out.push(`<div class="at-tl-ctl"><div class="at-tl-zoom" role="group" aria-label="Zoom"><button type="button" data-act="out" aria-label="Zoom out" title="Zoom out (−)"${zoomed ? '' : ' disabled'}>${ICON.minus}</button><span aria-hidden="true"></span><button type="button" data-act="in" aria-label="Zoom in" title="Zoom in (+)"${canIn ? '' : ' disabled'}>${ICON.plus}</button></div>${!this.atHome() ? `<button type="button" class="at-tl-all" data-act="all" aria-label="Reset to all years" title="Reset to all years (Esc)">${ICON.all}Reset</button>` : zoomed ? '' : '<span class="at-tl-hint">Drag to zoom</span>'}</div>`);

    // Overview: the whole topic, with the bracket as a window to drag.
    if (zoomed) {
      const step = Math.max(1, Math.ceil(s.marks.length / 600));
      const ticksHtml = s.marks.filter((_, i) => i % step === 0).map((m) => `<i style="left:${this.OX(m.t) - PAD}px;background:${TYPE_COLOR[m.type]}"></i>`).join('');
      const wa = this.OX(a) - PAD, wb = this.OX(b) - PAD;
      out.push(`<div class="at-tl-ov" data-overview="1" style="left:${PAD}px;width:${this.width()}px;top:${OVERVIEW_Y}px">${ticksHtml}<b style="left:0;width:${wa}px"></b><b style="left:${wb}px;right:0"></b><u style="left:${wa}px;width:${Math.max(4, wb - wa)}px"></u></div>`);
    }

    layer.innerHTML = out.join('');
    this.el!.setAttribute('aria-valuetext', formatRange([a, b]));
    this.el!.dataset.zoomed = zoomed ? '1' : '';
  }

  destroy() {
    if (this.settle) clearTimeout(this.settle);
    this.el?.removeEventListener('pointerdown', this.onDown);
    this.el?.removeEventListener('pointermove', this.onHover);
    this.el?.removeEventListener('pointerleave', this.onLeave);
    this.el?.removeEventListener('click', this.onClick);
    this.el?.removeEventListener('wheel', this.onWheel);
    this.el?.removeEventListener('keydown', this.onKey);
    this.layer?.remove();
  }
}
