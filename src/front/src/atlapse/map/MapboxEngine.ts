// The map: one Mapbox GL JS v3 globe for the whole session, driven
// imperatively. Stable sources, swapped data; shapes by type from one set of
// images; Mapbox's own clustering for small sets.
import type mapboxgl from 'mapbox-gl';
import type { GeoJSONSource } from 'mapbox-gl';
import { ENTRY_TYPES } from '../data/contract';
import { circleRing } from '../domain/geo';
import { DEFAULT_PALETTE, MAP_STYLE, MAP_STYLE_FALLBACK, tokensFor, type PaletteName, type ThemeName, type Tokens } from '../tokens';
import { MARK_STATES, PIXEL_RATIO, makeIcon } from './icons';

/** The whole-globe view of the start screen. */
const START_LAT = 20;
// The idle globe fills about this share of the map's shorter side, so it scales with the screen.
const START_FILL = 0.72;

/** Globe zoom whose diameter is about START_FILL of the element's shorter side (world size is 512·2^z, diameter ≈ that / π). */
function startZoom(el: HTMLElement | undefined): number {
  const side = el ? Math.min(el.clientWidth, el.clientHeight) : 0;
  if (!side) return 1.4;
  return Math.min(3, Math.max(0.8, Math.log2((side * START_FILL * Math.PI) / 512)));
}
import { Emitter, prefersReducedMotion, type MapEngine, type MapEvents, type MapMark, type MapScene } from './scene';

type FC = GeoJSON.FeatureCollection;
const EMPTY: FC = { type: 'FeatureCollection', features: [] };

function points(marks: MapMark[], state: (m: MapMark) => string): FC {
  return {
    type: 'FeatureCollection',
    features: marks.map((m) => ({
      type: 'Feature',
      id: m.id,
      geometry: { type: 'Point', coordinates: [m.lon, m.lat] },
      properties: { id: m.id, type: m.type, title: m.title, importance: m.importance, label: !!m.label, state: state(m) },
    })),
  };
}

export class MapboxEngine implements MapEngine {
  private map: mapboxgl.Map | null = null;
  private scene: MapScene | null = null;
  private lastCameraKey = '';
  private theme: ThemeName = 'light';
  private palette: PaletteName = DEFAULT_PALETTE;
  private ready = false;
  private usedFallbackStyle = false;
  private spinning = false;
  private userBusy = false;
  private ev = new Emitter<MapEvents>();
  private destroyed = false;
  private userMoved = false;

  constructor(private token: string) {}

  on<E extends keyof MapEvents>(e: E, cb: (p: MapEvents[E]) => void) {
    return this.ev.on(e, cb);
  }

  mount(el: HTMLElement) {
    void import('mapbox-gl').then(({ default: mb }) => {
      if (this.destroyed) return; // unmounted before the library loaded (React strict mode)
      mb.accessToken = this.token;
      const map = new mb.Map({
        container: el,
        style: MAP_STYLE[this.theme],
        projection: 'globe',
        center: [-20, START_LAT],
        zoom: startZoom(el),
        attributionControl: true,
        logoPosition: 'bottom-left',
      });
      this.map = map;
      map.on('style.load', () => this.install());
      map.on('error', (e) => {
        // The prototype's Studio styles may not be reachable with every token.
        if (!this.ready && !this.usedFallbackStyle) {
          this.usedFallbackStyle = true;
          map.setStyle(MAP_STYLE_FALLBACK[this.theme]);
        } else console.warn('[map]', e.error?.message ?? e);
      });
      for (const t of ['mousedown', 'touchstart', 'wheel', 'dragstart']) map.on(t as 'mousedown', () => { this.userBusy = true; });
      map.on('moveend', () => { this.userBusy = false; });
      map.on('dragstart', () => { this.userMoved = true; });
      map.on('wheel', () => { this.userMoved = true; });
      map.on('click', (e) => this.onClick(e));
      map.on('mousemove', (e) => this.onMove(e));
    });
  }

  private install() {
    const map = this.map!;
    this.ready = true;
    map.setProjection('globe');
    const t = tokensFor(this.palette, this.theme);
    if (this.palette !== 'classic') tintBase(map, t);
    map.setFog({ color: t.paper, 'high-color': t.map, 'space-color': t.map, 'horizon-blend': 0.06, 'star-intensity': 0 });
    for (const type of ENTRY_TYPES) for (const st of MARK_STATES) {
      const name = `${type}-${st}`;
      if (map.hasImage(name)) map.removeImage(name);
      map.addImage(name, makeIcon(type, st, t), { pixelRatio: PIXEL_RATIO });
    }
    const add = (id: string, src: mapboxgl.SourceSpecification) => { if (!map.getSource(id)) map.addSource(id, src); };
    add('at-circle', { type: 'geojson', data: EMPTY });
    add('at-light', { type: 'geojson', data: EMPTY });
    add('at-marks', { type: 'geojson', data: EMPTY, cluster: true, clusterRadius: 30, clusterMaxZoom: 6, promoteId: 'id' });
    add('at-open', { type: 'geojson', data: EMPTY });
    add('at-hinge', { type: 'geojson', data: EMPTY });
    const text = { 'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'], 'text-size': 12, 'text-offset': [0, 1.3] as [number, number], 'text-anchor': 'top' as const, 'text-optional': true, 'text-max-width': 12 };
    const halo = { 'text-color': t.ink, 'text-halo-color': t.paper, 'text-halo-width': 1.4 };
    const layers: mapboxgl.LayerSpecification[] = [
      { id: 'at-circle-fill', type: 'fill', source: 'at-circle', paint: { 'fill-color': t.ink, 'fill-opacity': 0.06 } },
      { id: 'at-circle-line', type: 'line', source: 'at-circle', paint: { 'line-color': t.ink, 'line-width': 1.5, 'line-dasharray': [2, 2] } },
      { id: 'at-light', type: 'symbol', source: 'at-light', layout: { 'icon-image': ['concat', ['get', 'type'], '-light'], 'icon-allow-overlap': true, 'text-field': ['get', 'title'], ...text, 'text-size': 11 }, paint: { ...halo, 'text-color': t.muted } },
      { id: 'at-clusters', type: 'circle', source: 'at-marks', filter: ['has', 'point_count'], paint: { 'circle-color': t.card, 'circle-stroke-color': t.ink, 'circle-stroke-width': 1.5, 'circle-radius': ['step', ['get', 'point_count'], 14, 10, 18, 50, 24] } },
      { id: 'at-cluster-count', type: 'symbol', source: 'at-marks', filter: ['has', 'point_count'], layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': text['text-font'], 'text-size': 12, 'text-allow-overlap': true }, paint: { 'text-color': t.ink } },
      { id: 'at-marks', type: 'symbol', source: 'at-marks', filter: ['!', ['has', 'point_count']], layout: { 'icon-image': ['concat', ['get', 'type'], '-', ['get', 'state']], 'icon-allow-overlap': true, 'symbol-sort-key': ['-', 1, ['get', 'importance']], 'text-field': ['case', ['get', 'label'], ['get', 'title'], ''], ...text }, paint: { ...halo, 'text-opacity': ['case', ['==', ['get', 'state'], 'faded'], 0.45, 1] } },
      { id: 'at-open', type: 'symbol', source: 'at-open', layout: { 'icon-image': ['concat', ['get', 'type'], '-open'], 'icon-allow-overlap': true, 'text-allow-overlap': true, 'text-field': ['get', 'title'], ...text, 'text-size': 13, 'text-offset': [0, 1.7] }, paint: halo },
      { id: 'at-hinge', type: 'circle', source: 'at-hinge', paint: { 'circle-radius': 16, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': t.accent, 'circle-stroke-width': 3 } },
      { id: 'at-hinge-label', type: 'symbol', source: 'at-hinge', layout: { 'text-field': ['get', 'label'], ...text, 'text-size': 12, 'text-offset': [0, 1.8], 'text-allow-overlap': true }, paint: { ...halo, 'text-color': t.accentText } },
    ];
    for (const l of layers) if (!map.getLayer(l.id)) map.addLayer(l);
    this.lastCameraKey = '';
    if (this.scene) this.apply(this.scene);
  }

  setScene(scene: MapScene) {
    const themeChanged = scene.theme !== this.theme;
    const paletteChanged = (scene.palette ?? DEFAULT_PALETTE) !== this.palette;
    this.scene = scene;
    this.palette = scene.palette ?? DEFAULT_PALETTE;
    if (themeChanged) {
      this.theme = scene.theme;
      if (this.map) {
        this.ready = false;
        this.map.setStyle(this.usedFallbackStyle ? MAP_STYLE_FALLBACK[this.theme] : MAP_STYLE[this.theme]);
      }
      return;
    }
    if (paletteChanged && this.ready && this.map) {
      // Same base style: drop our layers and install again in the new palette.
      for (const l of this.map.getStyle()?.layers ?? []) if (l.id.startsWith('at-')) this.map.removeLayer(l.id);
      this.install();
      return;
    }
    if (this.ready) this.apply(scene);
  }

  private apply(s: MapScene) {
    const map = this.map!;
    const set = (id: string, data: FC) => (map.getSource(id) as GeoJSONSource | undefined)?.setData(data);
    const open = s.emphasis.open;
    set('at-marks', points(s.marks.filter((m) => m.id !== open), () => (s.emphasis.fadeOthers ? 'faded' : 'normal')));
    set('at-open', points(s.marks.filter((m) => m.id === open), () => 'open'));
    set('at-light', points(s.light, () => 'light'));
    const h = s.emphasis.hinge;
    set('at-hinge', h ? { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: h.lonLat }, properties: { label: h.label } }] } : EMPTY);
    const c = s.emphasis.circle;
    set('at-circle', c ? { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [circleRing(c.lon, c.lat, c.km)] }, properties: {} }] } : EMPTY);
    if (s.cameraKey !== this.lastCameraKey) {
      this.lastCameraKey = s.cameraKey;
      this.moveCamera(s);
    }
  }

  private moveCamera(s: MapScene, instant = false) {
    const map = this.map!;
    this.userMoved = false;
    const cam = s.camera;
    const reduced = prefersReducedMotion();
    this.spinning = cam.kind === 'idleSpin';
    const duration = reduced || instant ? 0 : s.crossing ? 1400 : 900;
    if (cam.kind === 'idleSpin') {
      // Back to the whole globe first (New search after a zoomed-in topic), then spin.
      const c = map.getCenter();
      const zoom = startZoom(map.getContainer());
      if (Math.abs(map.getZoom() - zoom) > 0.05 || Math.abs(c.lat - START_LAT) > 1 || map.getPitch() || map.getBearing()) {
        const key = this.lastCameraKey;
        map.once('moveend', () => { if (this.spinning && this.lastCameraKey === key) this.spin(); });
        map.flyTo({ center: [c.lng, START_LAT], zoom, pitch: 0, bearing: 0, duration: reduced || instant ? 0 : 1200, essential: !reduced });
        return;
      }
      return this.spin();
    }
    const padding = { top: 70, bottom: 50, left: 60, right: 60 };
    if (cam.kind === 'center') map.flyTo({ center: cam.lonLat, zoom: cam.zoom, duration, essential: !reduced, padding });
    else {
      const [w, so, e, n] = cam.bbox;
      const pad = Math.max(0.02, (e - w) * 0.02);
      map.fitBounds([[w - pad, so - pad], [e + pad, n + pad]], { padding, maxZoom: cam.maxZoom ?? 7.5, duration, linear: false, curve: s.crossing ? 1.6 : 1.2 });
    }
  }

  private spin() {
    const map = this.map;
    if (!map || !this.spinning) return;
    if (!this.userBusy && !prefersReducedMotion()) {
      const c = map.getCenter();
      map.easeTo({ center: [c.lng - 6, c.lat], duration: 1000, easing: (t) => t });
    }
    setTimeout(() => this.spin(), 1000);
  }

  private onClick(e: mapboxgl.MapMouseEvent) {
    const map = this.map!;
    if (!this.scene?.interactive) return;
    const hits = map.queryRenderedFeatures(e.point, { layers: ['at-open', 'at-marks', 'at-light', 'at-clusters'] });
    const f = hits[0];
    if (!f) return this.ev.emit('clickEmpty', { lonLat: [e.lngLat.lng, e.lngLat.lat] });
    if (f.layer?.id === 'at-clusters') {
      const src = map.getSource('at-marks') as GeoJSONSource;
      const cid = f.properties?.cluster_id as number;
      src.getClusterExpansionZoom(cid, (err, zoom) => {
        if (!err && zoom != null) map.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom });
      });
      return;
    }
    const id = f.properties?.id as string | undefined;
    if (id) this.ev.emit('click', { id });
  }

  private onMove(e: mapboxgl.MapMouseEvent) {
    const map = this.map!;
    if (!this.ready) return;
    const hits = map.queryRenderedFeatures(e.point, { layers: ['at-open', 'at-marks', 'at-light', 'at-clusters'] });
    const id = (hits[0]?.properties?.id as string | undefined) ?? null;
    map.getCanvas().style.cursor = hits.length ? 'pointer' : this.scene?.interactive ? 'crosshair' : '';
    this.ev.emit('hover', { id, x: e.point.x, y: e.point.y });
  }

  resize() {
    if (!this.map) return;
    this.map.resize();
    // The layout changed under the camera (panel, header, timeline): frame again unless the reader moved the map.
    if (this.ready && this.scene && !this.userMoved) {
      if (this.scene.camera.kind !== 'idleSpin') this.moveCamera(this.scene, true);
      else this.map.setZoom(startZoom(this.map.getContainer())); // keep the idle globe sized to the screen
    }
  }

  destroy() {
    this.destroyed = true;
    this.spinning = false;
    this.map?.remove();
    this.map = null;
  }
}

/** Repaints the base style's land and water in the palette's plate tones.
 *  Best effort: Studio and stock styles name their layers differently, so this
 *  matches the background layer and fill layers whose id says land or water. */
function tintBase(map: mapboxgl.Map, t: Tokens) {
  for (const l of map.getStyle()?.layers ?? []) {
    try {
      if (l.type === 'background') map.setPaintProperty(l.id, 'background-color', t.land);
      else if (l.type === 'fill' && /water/i.test(l.id)) map.setPaintProperty(l.id, 'fill-color', t.water);
      else if (l.type === 'fill' && /^(land|landcover|national-park|landuse)/i.test(l.id)) map.setPaintProperty(l.id, 'fill-color', t.land);
    } catch {
      // A layer whose paint is locked by the style: leave it.
    }
  }
}
