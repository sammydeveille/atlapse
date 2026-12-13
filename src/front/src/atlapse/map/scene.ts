// The map engine's declarative input and events (frontend-architecture.md §6).
import type { EntryType } from '../data/contract';
import type { BBox } from '../domain/geo';
import type { PaletteName, ThemeName } from '../tokens';

export type MapMark = { id: string; type: EntryType; title: string; lon: number; lat: number; importance: number; label?: boolean };

export type MapCamera =
  | { kind: 'fit'; bbox: BBox; maxZoom?: number }
  | { kind: 'center'; lonLat: [number, number]; zoom: number }
  | { kind: 'idleSpin' };

export type MapScene = {
  marks: MapMark[];
  /** "Elsewhere, at the same time" marks, drawn light. */
  light: MapMark[];
  emphasis: {
    open?: string;
    fadeOthers?: boolean;
    hinge?: { lonLat: [number, number]; label: string };
    circle?: { lon: number; lat: number; km: number };
  };
  camera: MapCamera;
  /** The camera only moves when this changes (so a re-render never steals a user's drag). */
  cameraKey: string;
  /** Crossing: animate like a turn of the globe rather than a jump. */
  crossing?: boolean;
  theme: ThemeName;
  palette: PaletteName;
  interactive: boolean;
};

export type MapEvents = {
  hover: { id: string | null; x: number; y: number };
  click: { id: string };
  clickEmpty: { lonLat: [number, number] };
};

export interface MapEngine {
  mount(el: HTMLElement): void;
  setScene(scene: MapScene): void;
  on<E extends keyof MapEvents>(e: E, cb: (p: MapEvents[E]) => void): () => void;
  resize(): void;
  destroy(): void;
}

export class Emitter<T extends Record<string, unknown>> {
  private subs: { [K in keyof T]?: Set<(p: T[K]) => void> } = {};
  on<K extends keyof T>(e: K, cb: (p: T[K]) => void) {
    (this.subs[e] ??= new Set()).add(cb);
    return () => this.subs[e]!.delete(cb);
  }
  emit<K extends keyof T>(e: K, p: T[K]) {
    this.subs[e]?.forEach((cb) => cb(p));
  }
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
