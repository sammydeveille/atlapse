'use client';
import { useEffect, useRef } from 'react';
import { TimelineEngine, type TimelineEvents, type TimelineScene } from './TimelineEngine';

type Props = {
  scene: TimelineScene;
  onBrush: (p: TimelineEvents['brush']) => void;
  onClick: (p: TimelineEvents['click']) => void;
  onRegionClick: (p: TimelineEvents['regionClick']) => void;
  onHover?: (p: TimelineEvents['hover']) => void;
};

export function TimelineHost(props: Props) {
  const el = useRef<HTMLDivElement>(null);
  const engine = useRef<TimelineEngine | null>(null);
  const h = useRef(props);
  h.current = props;

  useEffect(() => {
    const e = new TimelineEngine();
    engine.current = e;
    e.mount(el.current!);
    const offs = [
      e.on('brush', (p) => h.current.onBrush(p)),
      e.on('click', (p) => h.current.onClick(p)),
      e.on('regionClick', (p) => h.current.onRegionClick(p)),
      e.on('hover', (p) => h.current.onHover?.(p)),
    ];
    const ro = new ResizeObserver(() => e.resize());
    ro.observe(el.current!);
    return () => {
      offs.forEach((o) => o());
      ro.disconnect();
      e.destroy();
    };
  }, []);

  useEffect(() => {
    engine.current?.setScene(props.scene);
  }, [props.scene]);

  return <div ref={el} data-testid="timeline" style={{ position: 'absolute', inset: 0 }} />;
}
