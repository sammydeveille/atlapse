'use client';
// Mounts the one map engine for the session and feeds it scenes.
import { useEffect, useRef } from 'react';
import { MapboxEngine } from './MapboxEngine';
import { SvgEngine } from './SvgEngine';
import type { MapEngine, MapEvents, MapScene } from './scene';

type Props = {
  token: string;
  scene: MapScene;
  onClick?: (p: MapEvents['click']) => void;
  onClickEmpty?: (p: MapEvents['clickEmpty']) => void;
  onHover?: (p: MapEvents['hover']) => void;
};

export function MapHost({ token, scene, onClick, onClickEmpty, onHover }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const engine = useRef<MapEngine | null>(null);
  const handlers = useRef({ onClick, onClickEmpty, onHover });
  handlers.current = { onClick, onClickEmpty, onHover };

  useEffect(() => {
    const e: MapEngine = token ? new MapboxEngine(token) : new SvgEngine();
    engine.current = e;
    e.mount(el.current!);
    const offs = [
      e.on('click', (p) => handlers.current.onClick?.(p)),
      e.on('clickEmpty', (p) => handlers.current.onClickEmpty?.(p)),
      e.on('hover', (p) => handlers.current.onHover?.(p)),
    ];
    const ro = new ResizeObserver(() => e.resize());
    ro.observe(el.current!);
    return () => {
      offs.forEach((off) => off());
      ro.disconnect();
      e.destroy();
      engine.current = null;
    };
  }, [token]);

  useEffect(() => {
    engine.current?.setScene(scene);
  }, [scene]);

  return <div ref={el} data-testid="map" style={{ position: 'absolute', inset: 0 }} />;
}
