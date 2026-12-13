// The map without a Mapbox token: a flat SVG map with the same scene and
// events, so the app and its tests run anywhere. Mapbox is used whenever a
// token is configured.
import type { EntryType } from '../data/contract';
import { CLAY, CLAY_TEXT, HALO, TYPE_COLOR, tokensFor } from '../tokens';
import { LAND } from './land';
import { Emitter, prefersReducedMotion, type MapEngine, type MapEvents, type MapMark, type MapScene } from './scene';

type View = { lon: number; lat: number; span: number };
const NS = 'http://www.w3.org/2000/svg';

function shape(type: EntryType, state: 'normal' | 'faded' | 'light' | 'open', x: number, y: number): string {
  const c = state === 'open' ? 'var(--at-ink)' : TYPE_COLOR[type];
  const op = state === 'faded' ? 0.35 : state === 'light' ? 0.45 : 1;
  const r = state === 'open' ? 9 : state === 'light' ? 6 : 8;
  const ring = state === 'open' ? `<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="${CLAY}" stroke-width="3"/>` : '';
  let s = '';
  if (type === 'person') s = `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${HALO}" stroke-width="2"/>`;
  else if (type === 'event') s = `<path d="M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z" fill="${c}" stroke="${HALO}" stroke-width="2"/>`;
  else if (type === 'work') s = `<rect x="${x - r + 1}" y="${y - r + 1}" width="${2 * r - 2}" height="${2 * r - 2}" fill="${c}" stroke="${HALO}" stroke-width="2.5" style="outline:1.5px solid ${c}"/>`;
  else if (type === 'place') s = `<path d="M${x} ${y + r}C${x - r} ${y}, ${x - r} ${y - r}, ${x} ${y - r}C${x + r} ${y - r}, ${x + r} ${y}, ${x} ${y + r}Z" fill="${c}" stroke="${HALO}" stroke-width="1.5"/>`;
  else s = `<circle cx="${x}" cy="${y}" r="${r - 1}" fill="var(--at-paper)" stroke="${c}" stroke-width="2.5" stroke-dasharray="3 2"/>`;
  return `<g opacity="${op}">${ring}${s}</g>`;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export class SvgEngine implements MapEngine {
  private el: HTMLElement | null = null;
  private svg: SVGSVGElement | null = null;
  private scene: MapScene | null = null;
  private view: View = { lon: -20, lat: 20, span: 300 };
  private lastCameraKey = '';
  private anim = 0;
  private spinTimer: ReturnType<typeof setInterval> | null = null;
  private ev = new Emitter<MapEvents>();

  on<E extends keyof MapEvents>(e: E, cb: (p: MapEvents[E]) => void) {
    return this.ev.on(e, cb);
  }

  mount(el: HTMLElement) {
    this.el = el;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Map');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;cursor:crosshair';
    svg.innerHTML = `<rect class="at-water"/><g class="at-land">${[0, 1, 2].map(() => `<path d="${LAND}" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join('')}</g><g class="at-over"></g>`;
    el.appendChild(svg);
    this.svg = svg;
    svg.addEventListener('click', (e) => {
      if (!this.scene?.interactive) return;
      const t = (e.target as Element).closest('[data-id]');
      if (t) return this.ev.emit('click', { id: t.getAttribute('data-id')! });
      const r = svg.getBoundingClientRect();
      this.ev.emit('clickEmpty', { lonLat: this.inv(e.clientX - r.left, e.clientY - r.top) });
    });
    svg.addEventListener('mousemove', (e) => {
      const t = (e.target as Element).closest('[data-id]');
      const r = svg.getBoundingClientRect();
      svg.style.cursor = t ? 'pointer' : this.scene?.interactive ? 'crosshair' : 'default';
      this.ev.emit('hover', { id: t?.getAttribute('data-id') ?? null, x: e.clientX - r.left, y: e.clientY - r.top });
    });
    this.render();
  }

  private size() {
    return { w: this.el?.clientWidth || 800, h: this.el?.clientHeight || 600 };
  }

  private proj(v: View) {
    const { w, h } = this.size();
    const k = w / v.span;
    return {
      k,
      f: (lon: number, lat: number): [number, number] => [w / 2 + (lon - v.lon) * k, h / 2 - (lat - v.lat) * k],
    };
  }

  private inv(x: number, y: number): [number, number] {
    const { w, h } = this.size();
    const k = w / this.view.span;
    return [this.view.lon + (x - w / 2) / k, this.view.lat - (y - h / 2) / k];
  }

  setScene(scene: MapScene) {
    this.scene = scene;
    if (scene.cameraKey !== this.lastCameraKey) {
      this.lastCameraKey = scene.cameraKey;
      this.moveCamera(scene);
    } else this.render();
  }

  private targetView(s: MapScene): View | null {
    const { w, h } = this.size();
    const cam = s.camera;
    if (cam.kind === 'center') return { lon: cam.lonLat[0], lat: cam.lonLat[1], span: 360 / 2 ** cam.zoom };
    if (cam.kind === 'fit') {
      const [we, so, ea, no] = cam.bbox;
      const span = Math.max((ea - we) * 1.35, ((no - so) * 1.45 * w) / h, 360 / 2 ** (cam.maxZoom ?? 7.5));
      return { lon: (we + ea) / 2, lat: (so + no) / 2, span: Math.min(span, 400) };
    }
    return null;
  }

  private moveCamera(s: MapScene) {
    if (this.spinTimer) clearInterval(this.spinTimer);
    this.spinTimer = null;
    cancelAnimationFrame(this.anim);
    if (s.camera.kind === 'idleSpin') {
      this.view = { lon: this.view.lon, lat: 20, span: 300 };
      if (!prefersReducedMotion()) this.spinTimer = setInterval(() => { this.view = { ...this.view, lon: this.view.lon - 0.15 }; this.render(); }, 50);
      return this.render();
    }
    const to = this.targetView(s)!;
    const from = { ...this.view };
    const dur = prefersReducedMotion() ? 0 : s.crossing ? 900 : 600;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = dur ? Math.min(1, (now - t0) / dur) : 1;
      const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
      const ls = Math.log(from.span) + (Math.log(to.span) - Math.log(from.span)) * e;
      this.view = { lon: from.lon + (to.lon - from.lon) * e, lat: from.lat + (to.lat - from.lat) * e, span: Math.exp(ls) };
      this.render();
      if (t < 1) this.anim = requestAnimationFrame(step);
    };
    this.anim = requestAnimationFrame(step);
  }

  private render() {
    const svg = this.svg;
    if (!svg) return;
    const { w, h } = this.size();
    const s = this.scene;
    const theme = tokensFor(s?.palette, s?.theme ?? 'light');
    const P = this.proj(this.view);
    const k10 = P.k / 10;
    const out: string[] = [];
    const water = svg.querySelector('.at-water')!;
    water.setAttribute('width', String(w));
    water.setAttribute('height', String(h));
    water.setAttribute('fill', theme.water);
    const tx = w / 2 - this.view.lon * P.k, ty = h / 2 + this.view.lat * P.k;
    svg.querySelectorAll('.at-land path').forEach((path, i) => {
      const dx = (i - 1) * 360;
      path.setAttribute('transform', `translate(${(tx + dx * P.k).toFixed(2)} ${ty.toFixed(2)}) scale(${k10.toFixed(5)})`);
      path.setAttribute('fill', theme.land);
      path.setAttribute('stroke', theme.line);
    });
    if (s) {
      const c = s.emphasis.circle;
      if (c) {
        const [x, y] = P.f(c.lon, c.lat);
        out.push(`<circle cx="${x}" cy="${y}" r="${Math.max(14, (c.km / 111) * P.k)}" fill="${theme.ink}" fill-opacity="0.06" stroke="${theme.ink}" stroke-dasharray="4 4" stroke-width="1.5"/>`);
      }
      const label = (m: MapMark, x: number, y: number, muted = false) =>
        `<text x="${x}" y="${y + 22}" text-anchor="middle" font-size="${muted ? 11 : 12}" font-family="Inter, system-ui, sans-serif" fill="${muted ? theme.muted : theme.ink}" stroke="${theme.paper}" stroke-width="3" paint-order="stroke">${esc(m.title)}</text>`;
      for (const m of s.light) {
        const [x, y] = P.f(m.lon, m.lat);
        out.push(`<g data-id="${esc(m.id)}">${shape(m.type, 'light', x, y)}${label(m, x, y, true)}</g>`);
      }
      const open = s.emphasis.open;
      const sorted = [...s.marks].sort((a, b) => a.importance - b.importance);
      for (const m of sorted) {
        if (m.id === open) continue;
        const [x, y] = P.f(m.lon, m.lat);
        if (x < -40 || y < -40 || x > w + 40 || y > h + 40) continue;
        out.push(`<g data-id="${esc(m.id)}"><title>${esc(m.title)}</title>${shape(m.type, s.emphasis.fadeOthers ? 'faded' : 'normal', x, y)}${m.label ? label(m, x, y) : ''}</g>`);
      }
      const om = s.marks.find((m) => m.id === open);
      if (om) {
        const [x, y] = P.f(om.lon, om.lat);
        out.push(`<g data-id="${esc(om.id)}">${shape(om.type, 'open', x, y)}<text x="${x}" y="${y + 32}" text-anchor="middle" font-size="13" font-weight="600" font-family="Inter, system-ui, sans-serif" fill="${theme.ink}" stroke="${theme.paper}" stroke-width="3" paint-order="stroke">${esc(om.title)}</text></g>`);
      }
      const hg = s.emphasis.hinge;
      if (hg) {
        const [x, y] = P.f(hg.lonLat[0], hg.lonLat[1]);
        out.push(`<circle cx="${x}" cy="${y}" r="16" fill="none" stroke="${CLAY}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="22" fill="none" stroke="${CLAY}" stroke-opacity="0.18" stroke-width="6"/><text x="${x}" y="${y + 36}" text-anchor="middle" font-size="12" font-weight="600" font-family="Inter, system-ui, sans-serif" fill="${CLAY_TEXT}" stroke="${theme.paper}" stroke-width="3" paint-order="stroke">${esc(hg.label)}</text>`);
      }
    }
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.querySelector('.at-over')!.innerHTML = out.join('');
  }

  resize() {
    this.render();
  }

  destroy() {
    if (this.spinTimer) clearInterval(this.spinTimer);
    cancelAnimationFrame(this.anim);
    this.svg?.remove();
  }
}
